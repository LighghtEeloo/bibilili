//! Optional browser hint for the authenticated profile picker. Never used for authorization.
use crate::browsers::chromium_browsers;
use std::net::{SocketAddr, TcpStream};
use std::process::Command;

/// Chromium browsers can report the same user agent. On macOS, match only the client
/// end of this live loopback connection. A missing tool or unfamiliar name is harmless.
pub(crate) fn browser(stream: Option<&TcpStream>) -> Option<&'static str> {
    if !cfg!(target_os = "macos") {
        return None;
    }
    let stream = stream?;
    let peer = stream.peer_addr().ok()?;
    let local = stream.local_addr().ok()?;
    if !peer.ip().is_loopback() || !local.ip().is_loopback() {
        return None;
    }
    let output = Command::new("/usr/sbin/lsof")
        .args([
            "-nP",
            "+c",
            "0",
            "-a",
            &format!("-iTCP@{peer}"),
            "-sTCP:ESTABLISHED",
            "-Fpcn",
        ])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    identify(&String::from_utf8_lossy(&output.stdout), peer, local)
}

fn identify(listing: &str, peer: SocketAddr, local: SocketAddr) -> Option<&'static str> {
    let target = format!("n{peer}->{local}");
    let mut command = None;
    for line in listing.lines() {
        if line.starts_with('p') {
            command = None;
        } else if let Some(name) = line.strip_prefix('c') {
            command = Some(name);
        } else if line == target {
            let name = command?;
            if matches!(name, "firefox" | "Firefox") {
                return Some("firefox");
            }
            let executable = name.strip_suffix(" Helper").unwrap_or(name);
            return chromium_browsers()
                .iter()
                .find(|browser| browser.macos.executable == executable)
                .map(|browser| browser.id.as_str());
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_identifies_the_browser_owning_this_client_socket() {
        let peer = "127.0.0.1:55000".parse().unwrap();
        let local = "127.0.0.1:47123".parse().unwrap();
        let other = format!(
            "p1\ncGoogle Chrome Helper\nf3\nn{local}->{peer}\nf4\nn{peer}->127.0.0.1:47124\n"
        );
        assert_eq!(identify(&other, peer, local), None);
        for (name, expected) in [
            ("Vivaldi Helper", Some("vivaldi")),
            ("Vivaldi", Some("vivaldi")),
            ("Google Chrome", Some("chrome")),
            ("Google Chrome Helper", Some("chrome")),
            ("Microsoft Edge", Some("edge")),
            ("Microsoft Edge Helper", Some("edge")),
            ("Brave Browser", Some("brave")),
            ("Brave Browser Helper", Some("brave")),
            ("firefox", Some("firefox")),
            ("Firefox", Some("firefox")),
            ("Firefox Helper", None),
            ("Google Chrome Beta Helper", None),
            ("Chromium Helper", None),
            ("Arc Helper", None),
            ("Opera Helper", None),
            ("Vivaldi Helper Helper", None),
            ("Vivaldi Helper Test", None),
            ("proxy", None),
        ] {
            let listing = format!("{other}p2\nc{name}\nf7\nn{peer}->{local}\n");
            assert_eq!(identify(&listing, peer, local), expected);
        }
        let missing = format!("{other}p3\nf9\nn{peer}->{local}\n");
        assert_eq!(identify(&missing, peer, local), None);
    }
}
