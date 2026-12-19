use bibilili_cache::downloader::YtDlpBackend;
use bibilili_cache::http::HttpServer;
use bibilili_cache::model::SERVICE_VERSION;
use bibilili_cache::service::{
    parse_cli_options, run_install, run_status, run_token, run_uninstall, usage_text, CliCommand,
};
use bibilili_cache::AppState;
use std::path::PathBuf;
use std::sync::Arc;

fn run_serve(port: u16, data_dir: PathBuf) {
    let backend = Arc::new(YtDlpBackend::default());
    let state = match AppState::initialize(data_dir, backend) {
        Ok(s) => s,
        Err(err) => {
            eprintln!(
                "failed to initialize bibilili-cache: {:?}",
                err.payload.code
            );
            std::process::exit(1);
        }
    };

    let server = match HttpServer::bind(port, Arc::clone(&state)) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("failed to bind 127.0.0.1:{port}: {e}");
            std::process::exit(1);
        }
    };

    let addr = server
        .local_addr()
        .map(|a| a.to_string())
        .unwrap_or_else(|_| format!("127.0.0.1:{port}"));
    println!("bibilili-cache v{SERVICE_VERSION} listening on http://{addr}");
    println!("pairing token: {}", state.token());

    if let Err(e) = server.serve() {
        eprintln!("server stopped with error: {e}");
        std::process::exit(1);
    }
}

fn main() {
    let opts = match parse_cli_options() {
        Ok(o) => o,
        Err(msg) => {
            eprintln!("error: {msg}");
            std::process::exit(2);
        }
    };

    let result = match opts.command {
        CliCommand::Help => {
            println!("{}", usage_text());
            Ok(())
        }
        CliCommand::Serve => {
            run_serve(opts.port, opts.data_dir);
            Ok(())
        }
        CliCommand::Token => run_token(&opts.data_dir),
        CliCommand::Install => run_install(opts.port, &opts.data_dir),
        CliCommand::Uninstall => run_uninstall(&opts.data_dir),
        CliCommand::Status => run_status(opts.port, &opts.data_dir),
    };

    if let Err(msg) = result {
        eprintln!("error: {msg}");
        std::process::exit(1);
    }
}
