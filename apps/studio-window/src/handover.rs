//! Hands the address over to the default browser, when the caller asks for it.
//!
//! The command that opens a browser takes an address as an argument, which others can read. It gets one
//! of this computer instead, good for one visit, which leads to the real one.

use crate::address::Address;
use crate::report::{Code, Failure};
use std::io::{BufRead, BufReader, Write};
use std::net::{Ipv4Addr, TcpListener};
use std::process::{Command, Stdio};
use std::sync::mpsc::channel;
use std::time::Duration;

const LIMIT: Duration = Duration::from_secs(60);

pub fn hand_over(address: &Address) -> Result<(), Failure> {
	let failed = || Failure::new(Code::BrowserStart, "The default browser did not open.");
	let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).map_err(|_| failed())?;
	let port = listener.local_addr().map_err(|_| failed())?.port();
	let secret = random_name().map_err(|_| failed())?;
	let ours = format!("http://127.0.0.1:{port}/{secret}");
	let (program, args): (&str, &[&str]) = if cfg!(windows) {
		("rundll32", &["url.dll,FileProtocolHandler"])
	} else if cfg!(target_os = "macos") {
		("open", &[])
	} else {
		("xdg-open", &[])
	};
	let mut opener = Command::new(program)
		.args(args)
		.arg(&ours)
		.stdin(Stdio::null())
		.stdout(Stdio::null())
		.stderr(Stdio::null())
		.spawn()
		.map_err(|_| failed())?;
	std::thread::spawn(move || opener.wait());

	let (done, visited) = channel();
	let target = address.secret().to_string();
	std::thread::spawn(move || {
		for mut stream in listener.incoming().flatten() {
			let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
			let mut line = String::new();
			let _ = BufReader::new(&stream).read_line(&mut line);
			if line
				.split_whitespace()
				.nth(1)
				.and_then(|path| path.strip_prefix('/'))
				== Some(&secret)
			{
				let answer = format!(
					"HTTP/1.1 302 Found\r\nLocation: {target}\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
				);
				let sent = stream.write_all(answer.as_bytes()).is_ok();
				let _ = done.send(sent);
				return;
			}
			let _ = stream.write_all(
				b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n",
			);
		}
	});
	if visited.recv_timeout(LIMIT).unwrap_or(false) {
		Ok(())
	} else {
		Err(failed())
	}
}

/// The other users of this computer cannot guess it.
fn random_name() -> Result<String, getrandom::Error> {
	let mut bytes = [0; 16];
	getrandom::fill(&mut bytes)?;
	Ok(bytes.iter().map(|byte| format!("{byte:02x}")).collect())
}
