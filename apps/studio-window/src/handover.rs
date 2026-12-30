//! Hands the address over to the default browser, when the caller asks for it.
//!
//! The browser gets an address of this computer, good for one visit, which leads to the real one. On Linux
//! it is an argument of the opener, then of the browser: the other users of the computer can read it there.
//! So knowing it is not enough: only a program of this user is answered. On macOS it is never an argument.
//! Windows does not show the arguments of a program to the other users.

use crate::address::Address;
use crate::report::{Code, Failure};
use crate::system::System;
use std::io::{self, BufRead, BufReader, Write};
use std::net::{Ipv4Addr, TcpListener, TcpStream};
use std::process::{Command, Stdio};
use std::sync::mpsc::channel;
use std::time::Duration;

const LIMIT: Duration = Duration::from_secs(60);

pub fn hand_over(system: &System, address: &Address) -> Result<(), Failure> {
	let failed = || Failure::new(Code::BrowserStart, "The default browser did not open.");
	let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).map_err(|_| failed())?;
	let port = listener.local_addr().map_err(|_| failed())?.port();
	let secret = random_name().map_err(|_| failed())?;
	open(&format!("http://127.0.0.1:{port}/{secret}")).map_err(|_| failed())?;

	let (done, visited) = channel();
	let target = address.secret().to_string();
	let tables = system.file("proc/net/tcp");
	std::thread::spawn(move || {
		let is_ours = |stream: &TcpStream| {
			!cfg!(target_os = "linux")
				|| std::fs::read_to_string(&tables)
					.is_ok_and(|table| is_from_this_user(&table, stream))
		};
		let _ = done.send(serve(&listener, &secret, &target, is_ours));
	});
	if visited.recv_timeout(LIMIT).unwrap_or(false) {
		Ok(())
	} else {
		Err(failed())
	}
}

fn open(ours: &str) -> io::Result<()> {
	let (program, args, input) = if cfg!(windows) {
		(
			"rundll32",
			vec!["url.dll,FileProtocolHandler", ours],
			String::new(),
		)
	} else if cfg!(target_os = "macos") {
		// "ps" shows the arguments of everyone: the opener reads what it must open.
		(
			"osascript",
			vec!["-"],
			format!("open location \"{ours}\"\n"),
		)
	} else {
		("xdg-open", vec![ours], String::new())
	};
	let mut opener = Command::new(program)
		.args(args)
		.stdin(Stdio::piped())
		.stdout(Stdio::null())
		.stderr(Stdio::null())
		.spawn()?;
	if let Some(mut stdin) = opener.stdin.take() {
		// An opener that reads nothing may be gone already.
		let _ = stdin.write_all(input.as_bytes());
	}
	std::thread::spawn(move || opener.wait());
	Ok(())
}

/// Answers once, to the first visitor that knows the name and is ours. The others learn nothing, and do not
/// use the visit up.
fn serve(
	listener: &TcpListener,
	secret: &str,
	target: &str,
	is_ours: impl Fn(&TcpStream) -> bool,
) -> bool {
	for mut stream in listener.incoming().flatten() {
		let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
		let mut line = String::new();
		let _ = BufReader::new(&stream).read_line(&mut line);
		let path = line.split_whitespace().nth(1);
		if path.and_then(|path| path.strip_prefix('/')) == Some(secret) && is_ours(&stream) {
			let answer = format!(
				"HTTP/1.1 302 Found\r\nLocation: {target}\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
			);
			return stream.write_all(answer.as_bytes()).is_ok();
		}
		let _ = stream
			.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
	}
	false
}

/// Linux says who holds each connection: `table` is `/proc/net/tcp`. Without an answer, it is not ours.
#[cfg(unix)]
fn is_from_this_user(table: &str, stream: &TcpStream) -> bool {
	use std::net::SocketAddr;
	let name = |address: io::Result<SocketAddr>| match address {
		Ok(SocketAddr::V4(address)) => Some(format!(
			"{:08X}:{:04X}",
			u32::from_ne_bytes(address.ip().octets()),
			address.port()
		)),
		_ => None,
	};
	// Their side of the connection: what is remote for us is local for them.
	let (Some(theirs), Some(ours)) = (name(stream.peer_addr()), name(stream.local_addr())) else {
		return false;
	};
	table.lines().skip(1).any(|line| {
		let words: Vec<&str> = line.split_whitespace().collect();
		words.get(1) == Some(&theirs.as_str())
			&& words.get(2) == Some(&ours.as_str())
			&& words.get(7).and_then(|user| user.parse().ok())
				== Some(rustix::process::geteuid().as_raw())
	})
}

#[cfg(not(unix))]
fn is_from_this_user(_: &str, _: &TcpStream) -> bool {
	false
}

fn random_name() -> Result<String, getrandom::Error> {
	let mut bytes = [0; 16];
	getrandom::fill(&mut bytes)?;
	Ok(bytes.iter().map(|byte| format!("{byte:02x}")).collect())
}

#[cfg(test)]
mod tests {
	use super::*;
	use std::io::Read;
	use std::sync::atomic::{AtomicUsize, Ordering};

	#[test]
	fn another_user_who_read_the_address_gets_nothing_and_does_not_use_it_up() {
		let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
		let place = listener.local_addr().unwrap();
		let visits = AtomicUsize::new(0);
		// The first visitor is a stranger, the second one is the browser.
		let is_ours = |_: &TcpStream| visits.fetch_add(1, Ordering::SeqCst) == 1;
		std::thread::scope(|scope| {
			let served =
				scope.spawn(|| serve(&listener, "name", "https://gripforge.ai/SECRET", is_ours));
			let visit = || {
				let mut stream = TcpStream::connect(place).unwrap();
				stream.write_all(b"GET /name HTTP/1.1\r\n\r\n").unwrap();
				let mut answer = String::new();
				let _ = stream.read_to_string(&mut answer);
				answer
			};
			let stranger = visit();
			assert!(stranger.starts_with("HTTP/1.1 404") && !stranger.contains("SECRET"));
			assert!(visit().contains("Location: https://gripforge.ai/SECRET"));
			assert!(served.join().unwrap());
		});
	}

	#[cfg(target_os = "linux")]
	#[test]
	fn the_system_says_whose_connection_it_is() {
		let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
		let _browser = TcpStream::connect(listener.local_addr().unwrap()).unwrap();
		let (stream, _) = listener.accept().unwrap();
		let table = std::fs::read_to_string("/proc/net/tcp").unwrap();
		assert!(is_from_this_user(&table, &stream));

		let me = rustix::process::geteuid().as_raw();
		let port = format!(":{:04X} ", stream.peer_addr().unwrap().port());
		let stranger: Vec<String> = table
			.lines()
			.map(|line| {
				let mut words: Vec<String> = line.split_whitespace().map(Into::into).collect();
				if line.contains(&port) && words[7] == me.to_string() {
					words[7] = (me + 1).to_string();
				}
				words.join(" ")
			})
			.collect();
		assert!(!is_from_this_user(&stranger.join("\n"), &stream));
		assert!(!is_from_this_user("", &stream));
	}
}
