use crate::model::{
    constant_time_eq, is_valid_id, ApiError, ConfigPatch, CreateJobsRequest, ErrorCode,
};
use crate::AppState;
use serde::Serialize;
use std::io::{BufRead, BufReader, Cursor, Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::sync::Arc;
use std::thread;
use std::time::Duration;

const MAX_HEADER_BYTES: usize = 16 * 1024;
const MAX_BODY_BYTES: usize = 1024 * 1024;
const IO_TIMEOUT: Duration = Duration::from_secs(15);

pub struct HttpServer {
    listener: TcpListener,
    state: Arc<AppState>,
}

impl HttpServer {
    /// Binds strictly to `127.0.0.1:<port>`.
    pub fn bind(port: u16, state: Arc<AppState>) -> std::io::Result<Self> {
        let addr = SocketAddr::from(([127, 0, 0, 1], port));
        let listener = TcpListener::bind(addr)?;
        Ok(Self { listener, state })
    }

    pub fn local_addr(&self) -> std::io::Result<SocketAddr> {
        self.listener.local_addr()
    }

    /// Runs the blocking accept loop, spawning one thread per connection.
    pub fn serve(self) -> std::io::Result<()> {
        for incoming in self.listener.incoming() {
            let stream = incoming?;
            let state = Arc::clone(&self.state);
            thread::spawn(move || {
                let _ = handle_connection(stream, &state);
            });
        }
        Ok(())
    }
}

struct ParsedRequest {
    method: String,
    path: String,
    authorization: Option<String>,
    body: Vec<u8>,
}

fn handle_connection(stream: TcpStream, state: &AppState) -> std::io::Result<()> {
    let _ = stream.set_read_timeout(Some(IO_TIMEOUT));
    let _ = stream.set_write_timeout(Some(IO_TIMEOUT));
    handle_http_io(&stream, &mut &stream, state, Some(&stream))
}

/// Processes a single raw HTTP/1.1 request in memory and returns the raw HTTP response bytes.
pub fn handle_http_bytes(request: &[u8], state: &AppState) -> Vec<u8> {
    let mut out = Vec::new();
    let _ = handle_http_io(Cursor::new(request), &mut out, state, None);
    out
}

fn handle_http_io<R: Read, W: Write>(
    reader: R,
    writer: &mut W,
    state: &AppState,
    connection: Option<&TcpStream>,
) -> std::io::Result<()> {
    let req = match read_http_request(reader) {
        Ok(Some(req)) => req,
        Ok(None) => return Ok(()),
        Err(api_err) => {
            return write_json_response(writer, api_err.status, &api_err.envelope());
        }
    };

    // Enforce Bearer token auth on every request before dispatching any endpoint.
    if !is_authorized(req.authorization.as_deref(), state.token()) {
        let err = ApiError::unauthorized();
        return write_json_response(writer, err.status, &err.envelope());
    }

    match dispatch(&req, state, connection) {
        Ok(json_body) => write_raw_json_response(writer, 200, &json_body),
        Err(api_err) => write_json_response(writer, api_err.status, &api_err.envelope()),
    }
}

fn is_authorized(header_val: Option<&str>, expected_token: &str) -> bool {
    let Some(val) = header_val else {
        return false;
    };
    let Some(token) = val.strip_prefix("Bearer ") else {
        return false;
    };
    constant_time_eq(token.as_bytes(), expected_token.as_bytes())
}

fn read_http_request<R: Read>(stream: R) -> Result<Option<ParsedRequest>, ApiError> {
    let mut reader = BufReader::new(stream);
    let mut request_line = String::new();
    let n = reader
        .read_line(&mut request_line)
        .map_err(|_| ApiError::invalid_request("failed to read request line"))?;
    if n == 0 {
        return Ok(None);
    }

    let mut total_header_bytes = n;
    let mut parts = request_line.trim_end_matches(&['\r', '\n'][..]).split(' ');
    let method = parts
        .next()
        .filter(|s| !s.is_empty())
        .ok_or_else(|| ApiError::invalid_request("malformed request line"))?
        .to_string();
    let raw_target = parts
        .next()
        .filter(|s| !s.is_empty())
        .ok_or_else(|| ApiError::invalid_request("malformed request target"))?;
    let path = raw_target.split('?').next().unwrap_or(raw_target).to_string();

    if !path.starts_with('/') || path.contains('\0') || path.contains("..") {
        return Err(ApiError::invalid_request("invalid request path"));
    }

    let mut authorization: Option<String> = None;
    let mut content_length: usize = 0;

    loop {
        let mut line = String::new();
        let read_n = reader
            .read_line(&mut line)
            .map_err(|_| ApiError::invalid_request("failed to read headers"))?;
        if read_n == 0 {
            break;
        }
        total_header_bytes += read_n;
        if total_header_bytes > MAX_HEADER_BYTES {
            return Err(ApiError::invalid_request("request headers too large"));
        }

        let trimmed = line.trim_end_matches(&['\r', '\n'][..]);
        if trimmed.is_empty() {
            break;
        }

        if let Some((name, val)) = trimmed.split_once(':') {
            let name_trim = name.trim();
            let val_trim = val.trim();
            if name_trim.eq_ignore_ascii_case("authorization") {
                authorization = Some(val_trim.to_string());
            } else if name_trim.eq_ignore_ascii_case("content-length") {
                content_length = val_trim
                    .parse::<usize>()
                    .map_err(|_| ApiError::invalid_request("invalid Content-Length"))?;
                if content_length > MAX_BODY_BYTES {
                    return Err(ApiError::invalid_request("request body too large"));
                }
            }
        }
    }

    let mut body = vec![0u8; content_length];
    if content_length > 0 {
        reader
            .read_exact(&mut body)
            .map_err(|_| ApiError::invalid_request("truncated request body"))?;
    }

    Ok(Some(ParsedRequest {
        method,
        path,
        authorization,
        body,
    }))
}

fn dispatch(
    req: &ParsedRequest,
    state: &AppState,
    connection: Option<&TcpStream>,
) -> Result<Vec<u8>, ApiError> {
    let segments: Vec<&str> = req.path.split('/').filter(|s| !s.is_empty()).collect();

    match (req.method.as_str(), segments.as_slice()) {
        ("GET", ["api", "v1", "status"]) => to_json_bytes(&state.status()),
        ("GET", ["api", "v1", "browser-profiles"]) => to_json_bytes(&serde_json::json!({
            "currentBrowser": crate::client_browser::browser(connection),
            "profiles": crate::profiles::discover(),
        })),
        ("PATCH", ["api", "v1", "config"]) => {
            let patch: ConfigPatch = parse_json_body(&req.body)?;
            to_json_bytes(&state.update_config(patch)?)
        }
        ("GET", ["api", "v1", "jobs"]) => to_json_bytes(&serde_json::json!({
            "jobs": state.queue.list_jobs(),
        })),
        ("POST", ["api", "v1", "jobs"]) => {
            let create_req: CreateJobsRequest = parse_json_body(&req.body)?;
            to_json_bytes(&serde_json::json!({
                "jobs": state.create_jobs(create_req)?,
            }))
        }
        ("POST", ["api", "v1", "jobs", "clear-finished"]) => to_json_bytes(&serde_json::json!({
            "removedCount": state.queue.clear_finished()?,
        })),
        ("DELETE", ["api", "v1", "jobs", id]) => {
            validate_path_id(id, ErrorCode::JobNotFound)?;
            state.queue.remove(id)?;
            to_json_bytes(&serde_json::json!({ "removed": true }))
        }
        ("POST", ["api", "v1", "jobs", id, "cancel"]) => {
            validate_path_id(id, ErrorCode::JobNotFound)?;
            state.queue.cancel(id)?;
            to_json_bytes(&serde_json::json!({ "canceled": true }))
        }
        ("POST", ["api", "v1", "jobs", id, "retry"]) => {
            validate_path_id(id, ErrorCode::JobNotFound)?;
            let job = state.queue.retry(id)?;
            to_json_bytes(&serde_json::json!({ "job": job }))
        }
        ("GET", ["api", "v1", "entries"]) => to_json_bytes(&serde_json::json!({
            "entries": state.entries()?,
        })),
        ("POST", ["api", "v1", "entries", id, "open"]) => {
            validate_path_id(id, ErrorCode::EntryNotFound)?;
            state.open_entry(id)?;
            to_json_bytes(&serde_json::json!({ "ok": true }))
        }
        ("POST", ["api", "v1", "entries", id, "reveal"]) => {
            validate_path_id(id, ErrorCode::EntryNotFound)?;
            state.reveal_entry(id)?;
            to_json_bytes(&serde_json::json!({ "ok": true }))
        }
        ("DELETE", ["api", "v1", "entries", id]) => {
            validate_path_id(id, ErrorCode::EntryNotFound)?;
            state.delete_entry(id)?;
            to_json_bytes(&serde_json::json!({ "deleted": true }))
        }
        ("POST", ["api", "v1", "folder", "reveal"]) => {
            state.reveal_folder()?;
            to_json_bytes(&serde_json::json!({ "ok": true }))
        }
        ("POST", ["api", "v1", "temp", "clear"]) => to_json_bytes(&serde_json::json!({
            "removedCount": state.clear_temp()?,
        })),
        _ => Err(ApiError::new(
            404,
            ErrorCode::InvalidRequest,
            Some("unknown endpoint".into()),
        )),
    }
}

fn validate_path_id(id: &str, not_found: ErrorCode) -> Result<(), ApiError> {
    if !is_valid_id(id) {
        return Err(ApiError::new(404, not_found, None));
    }
    Ok(())
}

fn parse_json_body<T: serde::de::DeserializeOwned>(body: &[u8]) -> Result<T, ApiError> {
    if body.is_empty() {
        return Err(ApiError::invalid_request("request body is required"));
    }
    serde_json::from_slice(body)
        .map_err(|e| ApiError::invalid_request(format!("invalid JSON body: {e}")))
}

fn to_json_bytes<T: Serialize>(value: &T) -> Result<Vec<u8>, ApiError> {
    serde_json::to_vec(value)
        .map_err(|e| ApiError::internal(format!("failed to serialize response: {e}")))
}

fn write_json_response<W: Write, T: Serialize>(
    writer: &mut W,
    status: u16,
    value: &T,
) -> std::io::Result<()> {
    let body = serde_json::to_vec(value).unwrap_or_else(|_| {
        br#"{"error":{"code":"internal_error","detail":null}}"#.to_vec()
    });
    write_raw_json_response(writer, status, &body)
}

fn write_raw_json_response<W: Write>(
    writer: &mut W,
    status: u16,
    body: &[u8],
) -> std::io::Result<()> {
    let reason = match status {
        200 => "OK",
        400 => "Bad Request",
        401 => "Unauthorized",
        404 => "Not Found",
        422 => "Unprocessable Entity",
        500 => "Internal Server Error",
        503 => "Service Unavailable",
        _ => "Error",
    };

    // Intentionally omit CORS headers so web pages cannot call the local service.
    let header = format!(
        "HTTP/1.1 {status} {reason}\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
        body.len()
    );
    writer.write_all(header.as_bytes())?;
    writer.write_all(body)?;
    writer.flush()
}
