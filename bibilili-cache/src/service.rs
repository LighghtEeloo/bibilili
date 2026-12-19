use crate::config::{default_data_dir, home_dir, load_or_create_token};
use crate::model::{DEFAULT_PORT, SERVICE_VERSION};
use std::fs;
use std::io::Write;
use std::net::{SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::Duration;

const LAUNCHD_LABEL: &str = "com.bibilili.cache";
#[cfg(not(any(target_os = "macos", target_os = "windows")))]
const SYSTEMD_UNIT_NAME: &str = "bibilili-cache.service";
#[cfg(target_os = "windows")]
const WINDOWS_RUN_KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
#[cfg(target_os = "windows")]
const WINDOWS_RUN_VALUE: &str = "BibililiCache";
#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

/// Supported CLI subcommands for `bibilili-cache`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CliCommand {
    Serve,
    Token,
    Install,
    Uninstall,
    Status,
    Help,
}

/// Parsed CLI invocation options.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CliOptions {
    pub command: CliCommand,
    pub port: u16,
    pub data_dir: PathBuf,
}

/// Returns concise CLI usage documentation.
pub fn usage_text() -> String {
    format!(
        concat!(
            "bibilili-cache {version}\n\n",
            "Usage:\n",
            "  bibilili-cache [serve] [--port <1024-65535>] [--data-dir <path>]\n",
            "  bibilili-cache token [--data-dir <path>]\n",
            "  bibilili-cache install [--port <1024-65535>] [--data-dir <path>]\n",
            "  bibilili-cache uninstall [--data-dir <path>]\n",
            "  bibilili-cache status [--port <1024-65535>] [--data-dir <path>]\n\n",
            "Environment variables:\n",
            "  BIBILILI_CACHE_PORT      Listen port on 127.0.0.1 (default: {port})\n",
            "  BIBILILI_CACHE_DATA_DIR  Service data directory for token, config, and queue"
        ),
        version = SERVICE_VERSION,
        port = DEFAULT_PORT,
    )
}

/// Parses CLI arguments from the process environment.
pub fn parse_cli_options() -> Result<CliOptions, String> {
    let env_port = std::env::var("BIBILILI_CACHE_PORT").ok();
    let env_data_dir = std::env::var("BIBILILI_CACHE_DATA_DIR").ok();
    parse_cli_args(
        std::env::args().skip(1),
        env_port.as_deref(),
        env_data_dir.as_deref(),
    )
}

/// Parses an explicit argument sequence with optional environment defaults.
pub fn parse_cli_args<I, S>(
    args: I,
    env_port: Option<&str>,
    env_data_dir: Option<&str>,
) -> Result<CliOptions, String>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let raw_args: Vec<String> = args.into_iter().map(|s| s.as_ref().to_string()).collect();

    if raw_args.iter().any(|a| a == "--help" || a == "-h") {
        return Ok(CliOptions {
            command: CliCommand::Help,
            port: DEFAULT_PORT,
            data_dir: default_data_dir(),
        });
    }

    let mut port = match env_port {
        Some(raw) if !raw.trim().is_empty() => parse_port(raw)?,
        _ => DEFAULT_PORT,
    };

    let mut data_dir = match env_data_dir {
        Some(raw) if !raw.trim().is_empty() => validate_data_dir(raw.trim())?,
        _ => default_data_dir(),
    };

    let mut iter = raw_args.into_iter().peekable();
    let command = match iter.peek().map(String::as_str) {
        None => CliCommand::Serve,
        Some("serve") => {
            iter.next();
            CliCommand::Serve
        }
        Some("token") => {
            iter.next();
            CliCommand::Token
        }
        Some("install") => {
            iter.next();
            CliCommand::Install
        }
        Some("uninstall") => {
            iter.next();
            CliCommand::Uninstall
        }
        Some("status") => {
            iter.next();
            CliCommand::Status
        }
        Some(flag) if flag.starts_with('-') => CliCommand::Serve,
        Some(other) => return Err(format!("unknown command: {other}")),
    };

    let supports_port = matches!(
        command,
        CliCommand::Serve | CliCommand::Install | CliCommand::Status
    );

    while let Some(arg) = iter.next() {
        if arg == "--port" {
            if !supports_port {
                return Err("--port is not supported for this command".to_string());
            }
            let raw = iter
                .next()
                .ok_or_else(|| "--port requires a port number".to_string())?;
            port = parse_port(&raw)?;
        } else if let Some(raw) = arg.strip_prefix("--port=") {
            if !supports_port {
                return Err("--port is not supported for this command".to_string());
            }
            port = parse_port(raw)?;
        } else if arg == "--data-dir" {
            let raw = iter
                .next()
                .ok_or_else(|| "--data-dir requires a directory path".to_string())?;
            data_dir = validate_data_dir(&raw)?;
        } else if let Some(raw) = arg.strip_prefix("--data-dir=") {
            data_dir = validate_data_dir(raw)?;
        } else {
            return Err(format!("unknown argument: {arg}"));
        }
    }

    Ok(CliOptions {
        command,
        port,
        data_dir,
    })
}

/// Parses and validates a loopback TCP port inside `1024..=65535`.
pub fn parse_port(raw: &str) -> Result<u16, String> {
    let port = raw
        .trim()
        .parse::<u16>()
        .map_err(|_| format!("invalid port: {raw}"))?;
    if port < 1024 {
        return Err("port must be in 1024..=65535".to_string());
    }
    Ok(port)
}

fn validate_data_dir(raw: &str) -> Result<PathBuf, String> {
    if raw.trim().is_empty() {
        return Err("--data-dir must not be empty".to_string());
    }
    if raw.contains('\0') || raw.contains('\n') || raw.contains('\r') {
        return Err("--data-dir contains invalid control characters".to_string());
    }
    Ok(PathBuf::from(raw))
}

fn absolutize_path(path: &Path) -> PathBuf {
    if path.is_absolute() {
        return path.to_path_buf();
    }
    std::env::current_dir()
        .map(|cwd| cwd.join(path))
        .unwrap_or_else(|_| path.to_path_buf())
}

/// Returns the fixed per-user binary installation path for the current OS.
pub fn installed_binary_path() -> Result<PathBuf, String> {
    #[cfg(target_os = "macos")]
    {
        let home = home_dir().ok_or_else(|| "HOME is not set".to_string())?;
        Ok(home
            .join("Library")
            .join("Application Support")
            .join("BibililiCache")
            .join("bin")
            .join("bibilili-cache"))
    }

    #[cfg(target_os = "windows")]
    {
        let base = std::env::var("LOCALAPPDATA")
            .ok()
            .filter(|v| !v.trim().is_empty())
            .map(PathBuf::from)
            .or_else(|| home_dir().map(|h| h.join("AppData").join("Local")))
            .ok_or_else(|| "LOCALAPPDATA and USERPROFILE are not set".to_string())?;
        Ok(base
            .join("BibililiCache")
            .join("bin")
            .join("bibilili-cache.exe"))
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        let home = home_dir().ok_or_else(|| "HOME is not set".to_string())?;
        Ok(home.join(".local").join("bin").join("bibilili-cache"))
    }
}

/// Copies `src_exe` to `dest_exe` atomically, skipping when both already refer to the same file.
pub fn install_binary(src_exe: &Path, dest_exe: &Path) -> Result<bool, String> {
    let parent = dest_exe
        .parent()
        .ok_or_else(|| "install destination has no parent directory".to_string())?;
    fs::create_dir_all(parent)
        .map_err(|e| format!("failed to create install directory {}: {e}", parent.display()))?;

    let already_same = dest_exe.exists()
        && matches!(
            (fs::canonicalize(src_exe), fs::canonicalize(dest_exe)),
            (Ok(a), Ok(b)) if a == b
        );

    if !already_same {
        let tmp_name = format!(
            ".{}.tmp.{}",
            dest_exe
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("bibilili-cache"),
            std::process::id()
        );
        let tmp_path = parent.join(tmp_name);
        let copy_res = (|| -> std::io::Result<()> {
            fs::copy(src_exe, &tmp_path)?;
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                fs::set_permissions(&tmp_path, fs::Permissions::from_mode(0o755))?;
            }
            fs::rename(&tmp_path, dest_exe)?;
            Ok(())
        })();
        if let Err(e) = copy_res {
            let _ = fs::remove_file(&tmp_path);
            return Err(format!(
                "failed to install binary to {}: {e}",
                dest_exe.display()
            ));
        }
    }

    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(dest_exe, fs::Permissions::from_mode(0o755)).map_err(|e| {
            format!(
                "failed to set permissions on {}: {e}",
                dest_exe.display()
            )
        })?;
    }

    Ok(!already_same)
}

/// Escapes XML special characters for safe embedding inside plist `<string>` nodes.
pub fn xml_escape(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&apos;"),
            other => out.push(other),
        }
    }
    out
}

/// Renders the macOS LaunchAgent plist for `bibilili-cache`.
pub fn render_launchd_plist(bin_path: &Path, port: u16, data_dir: &Path) -> String {
    let bin = xml_escape(&bin_path.to_string_lossy());
    let data = xml_escape(&data_dir.to_string_lossy());
    let stdout_log = xml_escape(&data_dir.join("service.log").to_string_lossy());
    let stderr_log = xml_escape(&data_dir.join("service.err.log").to_string_lossy());

    format!(
        concat!(
            "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n",
            "<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" \"http://www.apple.com/DTDs/PropertyList-1.0.dtd\">\n",
            "<plist version=\"1.0\">\n",
            "<dict>\n",
            "  <key>Label</key>\n",
            "  <string>{label}</string>\n",
            "  <key>ProgramArguments</key>\n",
            "  <array>\n",
            "    <string>{bin}</string>\n",
            "    <string>serve</string>\n",
            "    <string>--port</string>\n",
            "    <string>{port}</string>\n",
            "    <string>--data-dir</string>\n",
            "    <string>{data}</string>\n",
            "  </array>\n",
            "  <key>EnvironmentVariables</key>\n",
            "  <dict>\n",
            "    <key>PATH</key>\n",
            "    <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>\n",
            "  </dict>\n",
            "  <key>RunAtLoad</key>\n",
            "  <true/>\n",
            "  <key>KeepAlive</key>\n",
            "  <true/>\n",
            "  <key>StandardOutPath</key>\n",
            "  <string>{stdout_log}</string>\n",
            "  <key>StandardErrorPath</key>\n",
            "  <string>{stderr_log}</string>\n",
            "</dict>\n",
            "</plist>\n"
        ),
        label = LAUNCHD_LABEL,
        bin = bin,
        port = port,
        data = data,
        stdout_log = stdout_log,
        stderr_log = stderr_log,
    )
}

/// Escapes one `ExecStart=` argument for a systemd unit file.
pub fn escape_systemd_arg(arg: &str) -> String {
    let needs_quotes = arg.is_empty()
        || arg.chars().any(|ch| {
            ch.is_whitespace() || ch.is_control() || matches!(ch, '"' | '\'' | '\\' | ';' | '$')
        });

    if !needs_quotes {
        return arg.replace('%', "%%");
    }

    let mut out = String::with_capacity(arg.len() + 2);
    out.push('"');
    for ch in arg.chars() {
        match ch {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            '%' => out.push_str("%%"),
            '$' => out.push_str("$$"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            other => out.push(other),
        }
    }
    out.push('"');
    out
}

/// Renders the Linux user systemd service unit for `bibilili-cache`.
pub fn render_systemd_unit(bin_path: &Path, port: u16, data_dir: &Path) -> String {
    let bin = escape_systemd_arg(&bin_path.to_string_lossy());
    let data = escape_systemd_arg(&data_dir.to_string_lossy());
    format!(
        "[Unit]\n\
         Description=Bibilili local cache service\n\
         After=network.target\n\
         \n\
         [Service]\n\
         Type=simple\n\
         ExecStart={bin} serve --port {port} --data-dir {data}\n\
         Restart=on-failure\n\
         RestartSec=3\n\
         \n\
         [Install]\n\
         WantedBy=default.target\n"
    )
}

/// Escapes one argument for Windows `CommandLineToArgvW` quoting rules.
pub fn escape_windows_arg(arg: &str) -> String {
    let mut out = String::with_capacity(arg.len() + 2);
    out.push('"');
    let mut backslashes = 0usize;
    for ch in arg.chars() {
        if ch == '\\' {
            backslashes += 1;
        } else if ch == '"' {
            for _ in 0..(backslashes * 2 + 1) {
                out.push('\\');
            }
            out.push('"');
            backslashes = 0;
        } else {
            for _ in 0..backslashes {
                out.push('\\');
            }
            out.push(ch);
            backslashes = 0;
        }
    }
    for _ in 0..(backslashes * 2) {
        out.push('\\');
    }
    out.push('"');
    out
}

/// Renders the Windows HKCU Run registry command line for `bibilili-cache`.
pub fn render_windows_run_command(bin_path: &Path, port: u16, data_dir: &Path) -> String {
    let bin = escape_windows_arg(&bin_path.to_string_lossy());
    let data = escape_windows_arg(&data_dir.to_string_lossy());
    format!("{bin} serve --port {port} --data-dir {data}")
}

/// Ensures/loads the pairing token and prints it to stdout.
pub fn run_token(data_dir: &Path) -> Result<(), String> {
    let token = load_or_create_token(data_dir)
        .map_err(|e| format!("failed to load pairing token: {:?}", e.payload.code))?;
    println!("{token}");
    Ok(())
}

/// Installs the binary into the fixed user bin directory, registers OS autostart, and starts it.
pub fn run_install(port: u16, data_dir: &Path) -> Result<(), String> {
    let current_exe = std::env::current_exe()
        .map_err(|e| format!("failed to locate current executable: {e}"))?;
    let dest_exe = installed_binary_path()?;
    #[cfg(target_os = "windows")]
    stop_other_windows_instances();
    install_binary(&current_exe, &dest_exe)?;

    let abs_data_dir = absolutize_path(data_dir);
    let token = load_or_create_token(&abs_data_dir)
        .map_err(|e| format!("failed to initialize pairing token: {:?}", e.payload.code))?;

    install_os_service(&dest_exe, port, &abs_data_dir)?;

    println!("installed: {}", dest_exe.display());
    println!("endpoint: http://127.0.0.1:{port}");
    println!("pairing token: {token}");
    if copy_to_clipboard(&token) {
        println!("copied pairing token to clipboard");
    }
    Ok(())
}

/// Stops and removes the OS service definition and installed binary while preserving user data.
pub fn run_uninstall(data_dir: &Path) -> Result<(), String> {
    uninstall_os_service()?;

    let dest_exe = installed_binary_path()?;
    if dest_exe.exists() {
        fs::remove_file(&dest_exe).map_err(|e| {
            format!(
                "failed to remove installed binary {}: {e}",
                dest_exe.display()
            )
        })?;
    }

    println!("uninstalled service and binary: {}", dest_exe.display());
    println!("preserved data dir: {}", data_dir.display());
    Ok(())
}

/// Reports installed binary presence, OS service registration, and live loopback reachability.
pub fn run_status(port: u16, data_dir: &Path) -> Result<(), String> {
    let dest_exe = installed_binary_path()?;
    let bin_installed = dest_exe.exists();
    let (service_desc, service_installed) = service_definition_status()?;
    let reachable = is_port_reachable(port);

    println!(
        "binary: {} ({})",
        dest_exe.display(),
        if bin_installed {
            "installed"
        } else {
            "not installed"
        }
    );
    println!(
        "service: {} ({})",
        service_desc,
        if service_installed {
            "installed"
        } else {
            "not installed"
        }
    );
    println!(
        "endpoint: http://127.0.0.1:{port} ({})",
        if reachable {
            "reachable"
        } else {
            "unreachable"
        }
    );
    println!("data dir: {}", data_dir.display());
    Ok(())
}

/// Tests whether `127.0.0.1:<port>` accepts a TCP connection within a short timeout.
pub fn is_port_reachable(port: u16) -> bool {
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    TcpStream::connect_timeout(&addr, Duration::from_millis(500)).is_ok()
}

#[cfg(target_os = "macos")]
fn launchd_plist_path() -> Result<PathBuf, String> {
    let home = home_dir().ok_or_else(|| "HOME is not set".to_string())?;
    Ok(home
        .join("Library")
        .join("LaunchAgents")
        .join(format!("{LAUNCHD_LABEL}.plist")))
}

#[cfg(target_os = "macos")]
fn current_uid() -> Option<String> {
    let output = Command::new("id").arg("-u").output().ok()?;
    if !output.status.success() {
        return None;
    }
    let uid = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if uid.is_empty() || !uid.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    Some(uid)
}

#[cfg(target_os = "macos")]
fn bootout_launchd_agent(plist_path: &Path) {
    if let Some(uid) = current_uid() {
        let target = format!("gui/{uid}/{LAUNCHD_LABEL}");
        let _ = Command::new("launchctl")
            .args(["bootout", &target])
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status();
    } else {
        let plist_str = plist_path.to_string_lossy().into_owned();
        let _ = Command::new("launchctl")
            .args(["unload", "-w", &plist_str])
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status();
    }
}

#[cfg(target_os = "macos")]
fn install_os_service(bin_path: &Path, port: u16, data_dir: &Path) -> Result<(), String> {
    let plist_path = launchd_plist_path()?;
    if let Some(parent) = plist_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("failed to create {}: {e}", parent.display()))?;
    }

    bootout_launchd_agent(&plist_path);

    let plist = render_launchd_plist(bin_path, port, data_dir);
    crate::storage::atomic_write_bytes(&plist_path, plist.as_bytes())
        .map_err(|e| format!("failed to write {}: {e}", plist_path.display()))?;

    let plist_str = plist_path.to_string_lossy().into_owned();
    if let Some(uid) = current_uid() {
        let domain = format!("gui/{uid}");
        let boot = Command::new("launchctl")
            .args(["bootstrap", &domain, &plist_str])
            .status();
        if matches!(boot, Ok(s) if s.success()) {
            return Ok(());
        }
    }

    let fallback = Command::new("launchctl")
        .args(["load", "-w", &plist_str])
        .status()
        .map_err(|e| format!("failed to run launchctl: {e}"))?;
    if !fallback.success() {
        return Err("launchctl failed to load LaunchAgent".to_string());
    }
    Ok(())
}

#[cfg(target_os = "macos")]
fn uninstall_os_service() -> Result<(), String> {
    let plist_path = launchd_plist_path()?;
    bootout_launchd_agent(&plist_path);

    if plist_path.exists() {
        fs::remove_file(&plist_path)
            .map_err(|e| format!("failed to remove {}: {e}", plist_path.display()))?;
    }
    Ok(())
}

#[cfg(target_os = "macos")]
fn service_definition_status() -> Result<(String, bool), String> {
    let plist_path = launchd_plist_path()?;
    let exists = plist_path.exists();
    Ok((plist_path.display().to_string(), exists))
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn systemd_unit_path() -> Result<PathBuf, String> {
    let config_dir = std::env::var("XDG_CONFIG_HOME")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .map(PathBuf::from)
        .or_else(|| home_dir().map(|h| h.join(".config")))
        .ok_or_else(|| "HOME is not set".to_string())?;
    Ok(config_dir
        .join("systemd")
        .join("user")
        .join(SYSTEMD_UNIT_NAME))
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn install_os_service(bin_path: &Path, port: u16, data_dir: &Path) -> Result<(), String> {
    let unit_path = systemd_unit_path()?;
    if let Some(parent) = unit_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("failed to create {}: {e}", parent.display()))?;
    }

    let unit = render_systemd_unit(bin_path, port, data_dir);
    crate::storage::atomic_write_bytes(&unit_path, unit.as_bytes())
        .map_err(|e| format!("failed to write {}: {e}", unit_path.display()))?;

    let reload = Command::new("systemctl")
        .args(["--user", "daemon-reload"])
        .status()
        .map_err(|e| format!("failed to run systemctl: {e}"))?;
    if !reload.success() {
        return Err("systemctl --user daemon-reload failed".to_string());
    }

    let enable = Command::new("systemctl")
        .args(["--user", "enable", "--now", SYSTEMD_UNIT_NAME])
        .status()
        .map_err(|e| format!("failed to run systemctl: {e}"))?;
    if !enable.success() {
        return Err(format!("systemctl --user enable --now {SYSTEMD_UNIT_NAME} failed"));
    }
    Ok(())
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn uninstall_os_service() -> Result<(), String> {
    let unit_path = systemd_unit_path()?;
    let _ = Command::new("systemctl")
        .args(["--user", "disable", "--now", SYSTEMD_UNIT_NAME])
        .status();
    if unit_path.exists() {
        fs::remove_file(&unit_path)
            .map_err(|e| format!("failed to remove {}: {e}", unit_path.display()))?;
    }
    let _ = Command::new("systemctl")
        .args(["--user", "daemon-reload"])
        .status();
    Ok(())
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn service_definition_status() -> Result<(String, bool), String> {
    let unit_path = systemd_unit_path()?;
    let exists = unit_path.exists();
    Ok((unit_path.display().to_string(), exists))
}

#[cfg(target_os = "windows")]
fn install_os_service(bin_path: &Path, port: u16, data_dir: &Path) -> Result<(), String> {
    use std::os::windows::process::CommandExt;

    let run_cmd = render_windows_run_command(bin_path, port, data_dir);
    let reg = Command::new("reg")
        .args([
            "add",
            WINDOWS_RUN_KEY,
            "/v",
            WINDOWS_RUN_VALUE,
            "/t",
            "REG_SZ",
            "/d",
            &run_cmd,
            "/f",
        ])
        .status()
        .map_err(|e| format!("failed to run reg add: {e}"))?;
    if !reg.success() {
        return Err("failed to register HKCU Run entry".to_string());
    }

    let port_str = port.to_string();
    let data_dir_str = data_dir.to_string_lossy().into_owned();
    Command::new(bin_path)
        .args(["serve", "--port", &port_str, "--data-dir", &data_dir_str])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()
        .map_err(|e| format!("failed to start background service: {e}"))?;
    Ok(())
}

#[cfg(target_os = "windows")]
fn stop_other_windows_instances() {
    let pid_filter = format!("PID ne {}", std::process::id());
    let _ = Command::new("taskkill")
        .args([
            "/F",
            "/FI",
            "IMAGENAME eq bibilili-cache.exe",
            "/FI",
            &pid_filter,
        ])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status();
}

#[cfg(target_os = "windows")]
fn uninstall_os_service() -> Result<(), String> {
    let _ = Command::new("reg")
        .args(["delete", WINDOWS_RUN_KEY, "/v", WINDOWS_RUN_VALUE, "/f"])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status();
    stop_other_windows_instances();
    Ok(())
}

#[cfg(target_os = "windows")]
fn service_definition_status() -> Result<(String, bool), String> {
    let exists = Command::new("reg")
        .args(["query", WINDOWS_RUN_KEY, "/v", WINDOWS_RUN_VALUE])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status()
        .map(|s| s.success())
        .unwrap_or(false);
    Ok((format!("{WINDOWS_RUN_KEY}\\{WINDOWS_RUN_VALUE}"), exists))
}

fn copy_to_clipboard(text: &str) -> bool {
    #[cfg(target_os = "macos")]
    let candidates: &[(&str, &[&str])] = &[("pbcopy", &[])];

    #[cfg(target_os = "windows")]
    let candidates: &[(&str, &[&str])] = &[("clip", &[])];

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    let candidates: &[(&str, &[&str])] = &[("wl-copy", &[]), ("xclip", &["-selection", "clipboard"])];

    for (program, args) in candidates {
        let Ok(mut child) = Command::new(program)
            .args(*args)
            .stdin(Stdio::piped())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
        else {
            continue;
        };
        if let Some(mut stdin) = child.stdin.take() {
            if stdin.write_all(text.as_bytes()).is_err() {
                let _ = child.wait();
                continue;
            }
        }
        if matches!(child.wait(), Ok(status) if status.success()) {
            return true;
        }
    }
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn xml_escape_escapes_all_xml_entities() {
        assert_eq!(
            xml_escape(r#"a & b <c> "d" 'e'"#),
            "a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;"
        );
    }

    #[test]
    fn render_launchd_plist_includes_required_keys_and_escapes_paths() {
        let bin = Path::new("/Users/a&b/Library/Application Support/BibililiCache/bin/bibilili-cache");
        let data = Path::new("/Users/a&b/data <1>");
        let plist = render_launchd_plist(bin, 47125, data);

        assert!(plist.contains(&format!("<string>{LAUNCHD_LABEL}</string>")));
        assert!(plist.contains("<key>RunAtLoad</key>\n  <true/>"));
        assert!(plist.contains("<key>KeepAlive</key>\n  <true/>"));
        assert!(plist.contains(
            "<string>/Users/a&amp;b/Library/Application Support/BibililiCache/bin/bibilili-cache</string>"
        ));
        assert!(plist.contains("<string>serve</string>"));
        assert!(plist.contains("<string>47125</string>"));
        assert!(plist.contains("<string>/Users/a&amp;b/data &lt;1&gt;</string>"));
        assert!(plist.contains("<key>StandardOutPath</key>"));
        assert!(plist.contains("<string>/Users/a&amp;b/data &lt;1&gt;/service.log</string>"));
        assert!(plist.contains("<key>StandardErrorPath</key>"));
        assert!(plist.contains("<string>/Users/a&amp;b/data &lt;1&gt;/service.err.log</string>"));
    }

    #[test]
    fn escape_systemd_arg_handles_plain_and_special_paths() {
        assert_eq!(
            escape_systemd_arg("/home/user/.local/bin/bibilili-cache"),
            "/home/user/.local/bin/bibilili-cache"
        );
        assert_eq!(escape_systemd_arg("/data/100%"), "/data/100%%");
        assert_eq!(
            escape_systemd_arg(r#"/home/my user/a"b\c%d$e"#),
            r#""/home/my user/a\"b\\c%%d$$e""#
        );
    }

    #[test]
    fn render_systemd_unit_generates_valid_user_service() {
        let bin = Path::new("/home/user/.local/bin/bibilili-cache");
        let data = Path::new("/home/user/my data/100%");
        let unit = render_systemd_unit(bin, 47123, data);

        assert!(unit.contains("[Unit]"));
        assert!(unit.contains("[Service]"));
        assert!(unit.contains(
            "ExecStart=/home/user/.local/bin/bibilili-cache serve --port 47123 --data-dir \"/home/user/my data/100%%\""
        ));
        assert!(unit.contains("Restart=on-failure"));
        assert!(unit.contains("[Install]"));
        assert!(unit.contains("WantedBy=default.target"));
    }

    #[test]
    fn render_windows_run_command_quotes_bin_and_data_dir() {
        let bin = Path::new(r"C:\Users\Test User\AppData\Local\BibililiCache\bin\bibilili-cache.exe");
        let data = Path::new(r"C:\Users\Test User\AppData\Local\BibililiCache");
        assert_eq!(
            render_windows_run_command(bin, 47123, data),
            r#""C:\Users\Test User\AppData\Local\BibililiCache\bin\bibilili-cache.exe" serve --port 47123 --data-dir "C:\Users\Test User\AppData\Local\BibililiCache""#
        );

        let trailing = Path::new(r"C:\BibililiCache\");
        assert_eq!(
            render_windows_run_command(bin, 47123, trailing),
            r#""C:\Users\Test User\AppData\Local\BibililiCache\bin\bibilili-cache.exe" serve --port 47123 --data-dir "C:\BibililiCache\\""#
        );
        assert_eq!(escape_windows_arg(r#"a\"b\\"#), r#""a\\\"b\\\\""#);
    }

    #[test]
    fn parse_cli_args_supports_default_serve_subcommands_and_validation() {
        let def = parse_cli_args(Vec::<&str>::new(), None, None).unwrap();
        assert_eq!(def.command, CliCommand::Serve);
        assert_eq!(def.port, DEFAULT_PORT);

        let flag_only =
            parse_cli_args(["--port", "48000", "--data-dir", "/tmp/cache"], None, None).unwrap();
        assert_eq!(flag_only.command, CliCommand::Serve);
        assert_eq!(flag_only.port, 48000);
        assert_eq!(flag_only.data_dir, PathBuf::from("/tmp/cache"));

        let serve =
            parse_cli_args(["serve", "--port=48001", "--data-dir=/tmp/d"], None, None).unwrap();
        assert_eq!(serve.command, CliCommand::Serve);
        assert_eq!(serve.port, 48001);
        assert_eq!(serve.data_dir, PathBuf::from("/tmp/d"));

        let tok = parse_cli_args(["token", "--data-dir", "/tmp/tok"], None, None).unwrap();
        assert_eq!(tok.command, CliCommand::Token);
        assert_eq!(tok.data_dir, PathBuf::from("/tmp/tok"));

        let inst = parse_cli_args(["install"], Some("47130"), Some("/tmp/env")).unwrap();
        assert_eq!(inst.command, CliCommand::Install);
        assert_eq!(inst.port, 47130);
        assert_eq!(inst.data_dir, PathBuf::from("/tmp/env"));

        let uninst = parse_cli_args(["uninstall", "--data-dir", "/tmp/u"], None, None).unwrap();
        assert_eq!(uninst.command, CliCommand::Uninstall);
        assert_eq!(uninst.data_dir, PathBuf::from("/tmp/u"));

        let st = parse_cli_args(["status", "--port", "47140"], None, None).unwrap();
        assert_eq!(st.command, CliCommand::Status);
        assert_eq!(st.port, 47140);

        let help = parse_cli_args(["install", "--help"], None, None).unwrap();
        assert_eq!(help.command, CliCommand::Help);

        assert!(parse_cli_args(["bogus"], None, None).is_err());
        assert!(parse_cli_args(["serve", "--unknown"], None, None).is_err());
        assert!(parse_cli_args(["token", "--port", "47123"], None, None).is_err());
        assert!(parse_cli_args(["uninstall", "--port", "47123"], None, None).is_err());
        assert!(parse_cli_args(["serve", "--port", "80"], None, None).is_err());
        assert!(parse_cli_args(["serve", "--data-dir", "   "], None, None).is_err());
        assert!(parse_cli_args(["serve", "--data-dir", "/tmp/a\nb"], None, None).is_err());
    }

    #[test]
    fn install_binary_copies_sets_mode_and_skips_same_path() {
        let root = std::env::temp_dir().join(format!(
            "bibilili-svc-bin-test-{}",
            crate::model::next_job_id()
        ));
        fs::create_dir_all(&root).unwrap();
        let src = root.join("src-bin");
        let dest = root.join("bin").join("bibilili-cache");
        fs::write(&src, b"fake-binary").unwrap();

        assert!(install_binary(&src, &dest).unwrap());
        assert_eq!(fs::read(&dest).unwrap(), b"fake-binary");

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mode = fs::metadata(&dest).unwrap().permissions().mode() & 0o777;
            assert_eq!(mode, 0o755);
        }

        // Installing onto itself skips copying.
        assert!(!install_binary(&dest, &dest).unwrap());

        let _ = fs::remove_dir_all(&root);
    }
}
