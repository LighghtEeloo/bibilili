use bibilili_cache::config::default_data_dir;
use bibilili_cache::downloader::YtDlpBackend;
use bibilili_cache::http::HttpServer;
use bibilili_cache::model::{DEFAULT_PORT, SERVICE_VERSION};
use bibilili_cache::AppState;
use std::path::PathBuf;
use std::sync::Arc;

struct CliOptions {
    port: u16,
    data_dir: PathBuf,
}

fn parse_cli_options() -> Result<CliOptions, String> {
    let mut port = match std::env::var("BIBILILI_CACHE_PORT") {
        Ok(raw) if !raw.trim().is_empty() => parse_port(&raw)?,
        _ => DEFAULT_PORT,
    };

    let mut data_dir = match std::env::var("BIBILILI_CACHE_DATA_DIR") {
        Ok(raw) if !raw.trim().is_empty() => PathBuf::from(raw.trim()),
        _ => default_data_dir(),
    };

    let mut args = std::env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--port" => {
                let raw = args
                    .next()
                    .ok_or_else(|| "--port requires a port number".to_string())?;
                port = parse_port(&raw)?;
            }
            "--data-dir" => {
                let raw = args
                    .next()
                    .ok_or_else(|| "--data-dir requires a directory path".to_string())?;
                if raw.trim().is_empty() {
                    return Err("--data-dir must not be empty".to_string());
                }
                data_dir = PathBuf::from(raw);
            }
            "--help" | "-h" => {
                println!(
                    "bibilili-cache {SERVICE_VERSION}\n\n\
                     Usage: bibilili-cache [--port <1024-65535>] [--data-dir <path>]\n\n\
                     Environment variables:\n  \
                     BIBILILI_CACHE_PORT      Listen port on 127.0.0.1 (default: {DEFAULT_PORT})\n  \
                     BIBILILI_CACHE_DATA_DIR  Service data directory for token, config, and queue"
                );
                std::process::exit(0);
            }
            other => return Err(format!("unknown argument: {other}")),
        }
    }

    Ok(CliOptions { port, data_dir })
}

fn parse_port(raw: &str) -> Result<u16, String> {
    let port = raw
        .trim()
        .parse::<u16>()
        .map_err(|_| format!("invalid port: {raw}"))?;
    if port < 1024 {
        return Err("port must be in 1024..=65535".to_string());
    }
    Ok(port)
}

fn main() {
    let opts = match parse_cli_options() {
        Ok(o) => o,
        Err(msg) => {
            eprintln!("error: {msg}");
            std::process::exit(2);
        }
    };

    let backend = Arc::new(YtDlpBackend::default());
    let state = match AppState::initialize(opts.data_dir, backend) {
        Ok(s) => s,
        Err(err) => {
            eprintln!(
                "failed to initialize bibilili-cache: {:?}",
                err.payload.code
            );
            std::process::exit(1);
        }
    };

    let server = match HttpServer::bind(opts.port, Arc::clone(&state)) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("failed to bind 127.0.0.1:{}: {e}", opts.port);
            std::process::exit(1);
        }
    };

    let addr = server
        .local_addr()
        .map(|a| a.to_string())
        .unwrap_or_else(|_| format!("127.0.0.1:{}", opts.port));
    println!("bibilili-cache v{SERVICE_VERSION} listening on http://{addr}");
    println!("pairing token: {}", state.token());

    if let Err(e) = server.serve() {
        eprintln!("server stopped with error: {e}");
        std::process::exit(1);
    }
}
