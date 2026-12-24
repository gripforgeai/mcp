//! Whether a window can open on this computer, and how.

use crate::report::{Code, Failure};
use crate::system::System;
use serde_json::{Value, json};
#[cfg(all(unix, not(target_os = "macos")))]
use std::path::PathBuf;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
	X11,
	Wayland,
	Windows,
	MacOs,
}

impl Kind {
	fn name(self) -> &'static str {
		match self {
			Self::X11 => "x11",
			Self::Wayland => "wayland",
			Self::Windows => "windows",
			Self::MacOs => "macos",
		}
	}
}

/// Where the X11 server is, by its name. A card only computes for a screen of its own computer.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum XServer {
	/// None, or none that answers.
	Absent,
	Local,
	/// Reached by the network, such as the one of a remote shell.
	Network,
}

#[derive(Debug)]
pub struct Display {
	/// None: no graphical session.
	pub kind: Option<Kind>,
	/// The one that answers, whatever the session is: an NVIDIA card is only chosen through it.
	pub x11: XServer,
	pub reason: String,
}

impl Display {
	pub fn detect(system: &System) -> Self {
		detect(system)
	}

	pub fn require(&self) -> Result<Kind, Failure> {
		self.kind
			.ok_or_else(|| Failure::new(Code::DisplayMissing, self.reason.clone()))
	}

	pub fn to_json(&self) -> Value {
		json!({
			"available": self.kind.is_some(),
			"kind": self.kind.map(Kind::name),
			"reason": self.reason,
		})
	}
}

/// The rule of Chromium: the server that can be reached, and the type of the session when both can. The local
/// program follows the same one before this program is there: see packages/mcp/src/studio/display.ts.
#[cfg(all(unix, not(target_os = "macos")))]
fn detect(system: &System) -> Display {
	let x11 = system
		.var("DISPLAY")
		.map_or(XServer::Absent, |name| x_server(system, name));
	let wayland = wayland_socket(system)
		.is_some_and(|path| std::os::unix::net::UnixStream::connect(path).is_ok());
	let prefers_wayland = system.var("XDG_SESSION_TYPE") == Some("wayland");
	let (kind, reason) = match (x11 != XServer::Absent, wayland) {
		(true, true) if prefers_wayland => {
			(Some(Kind::Wayland), "Wayland session, X11 also answers")
		}
		(true, _) => (Some(Kind::X11), "An X11 server answers"),
		(false, true) => (Some(Kind::Wayland), "A Wayland server answers"),
		(false, false) if system.var("DISPLAY").is_some() || wayland_socket(system).is_some() => (
			None,
			"A graphical session is announced, but its server does not answer",
		),
		(false, false) => (
			None,
			"There is no graphical session: neither X11 nor Wayland",
		),
	};
	Display {
		kind,
		x11,
		reason: reason.to_string(),
	}
}

#[cfg(all(unix, not(target_os = "macos")))]
fn wayland_socket(system: &System) -> Option<PathBuf> {
	let folder = system.folder("XDG_RUNTIME_DIR");
	match system.var("WAYLAND_DISPLAY") {
		Some(name) if name.starts_with('/') => Some(name.into()),
		Some(name) => Some(folder?.join(name)),
		None => Some(folder?.join("wayland-0")).filter(|path| path.exists()),
	}
}

/// `:0` and `unix:0` are local. Any other name is a server reached by the network, such as the one of
/// a remote shell, which may be long gone. The part before a `/` is a protocol, or the name of this computer.
#[cfg(all(unix, not(target_os = "macos")))]
fn x_server(system: &System, name: &str) -> XServer {
	use std::os::unix::net::UnixStream;
	let found = |answers, place| if answers { place } else { XServer::Absent };
	let Some((host, screen)) = name.rsplit_once(':') else {
		return XServer::Absent;
	};
	let Ok(number) = screen.split('.').next().unwrap_or_default().parse::<u32>() else {
		return XServer::Absent;
	};
	let host = host.rsplit('/').next().unwrap_or_default();
	if !matches!(host, "" | "unix") {
		return found(
			tcp_answers(host.trim_matches(['[', ']']), number),
			XServer::Network,
		);
	}
	let socket = system.file(&format!("tmp/.X11-unix/X{number}"));
	#[cfg(target_os = "linux")]
	let abstract_answers = || {
		use std::os::linux::net::SocketAddrExt;
		use std::os::unix::{ffi::OsStrExt, net::SocketAddr};
		SocketAddr::from_abstract_name(socket.as_os_str().as_bytes())
			.is_ok_and(|address| UnixStream::connect_addr(&address).is_ok())
	};
	#[cfg(not(target_os = "linux"))]
	let abstract_answers = || false;
	found(
		UnixStream::connect(&socket).is_ok() || abstract_answers(),
		XServer::Local,
	)
}

#[cfg(all(unix, not(target_os = "macos")))]
fn tcp_answers(host: &str, number: u32) -> bool {
	use std::net::{TcpStream, ToSocketAddrs};
	let Some(port) = number
		.checked_add(6000)
		.and_then(|port| u16::try_from(port).ok())
	else {
		return false;
	};
	let limit = std::time::Duration::from_secs(1);
	(host, port).to_socket_addrs().is_ok_and(|mut addresses| {
		addresses.any(|address| TcpStream::connect_timeout(&address, limit).is_ok())
	})
}

/// A service or a remote shell runs on a window station that nobody sees.
#[cfg(windows)]
fn detect(_: &System) -> Display {
	use windows_sys::Win32::System::StationsAndDesktops::{
		GetProcessWindowStation, GetUserObjectInformationW, UOI_FLAGS, USEROBJECTFLAGS,
	};
	const VISIBLE: u32 = 1;
	let mut flags = USEROBJECTFLAGS {
		fInherit: 0,
		fReserved: 0,
		dwFlags: 0,
	};
	// SAFETY: the buffer is a USEROBJECTFLAGS, as UOI_FLAGS asks, and its size is given.
	let read = unsafe {
		GetUserObjectInformationW(
			GetProcessWindowStation(),
			UOI_FLAGS,
			(&raw mut flags).cast(),
			size_of::<USEROBJECTFLAGS>() as u32,
			std::ptr::null_mut(),
		)
	};
	let visible = read != 0 && flags.dwFlags & VISIBLE != 0;
	Display {
		kind: visible.then_some(Kind::Windows),
		x11: XServer::Absent,
		reason: if visible {
			"Interactive Windows session"
		} else {
			"No interactive Windows session"
		}
		.to_string(),
	}
}

#[cfg(target_os = "macos")]
fn detect(_: &System) -> Display {
	use std::ffi::c_void;
	#[link(name = "CoreGraphics", kind = "framework")]
	unsafe extern "C" {
		fn CGSessionCopyCurrentDictionary() -> *const c_void;
	}
	#[link(name = "CoreFoundation", kind = "framework")]
	unsafe extern "C" {
		fn CFRelease(object: *const c_void);
	}
	// SAFETY: the function takes nothing, and returns null or an object that we own and release once.
	let present = unsafe {
		let session = CGSessionCopyCurrentDictionary();
		if !session.is_null() {
			CFRelease(session);
		}
		!session.is_null()
	};
	Display {
		kind: present.then_some(Kind::MacOs),
		x11: XServer::Absent,
		reason: if present {
			"macOS graphical session"
		} else {
			"No macOS graphical session"
		}
		.to_string(),
	}
}

#[cfg(all(test, target_os = "linux"))]
mod tests {
	use super::*;
	use std::os::unix::net::UnixListener;

	#[test]
	fn a_session_counts_only_when_its_server_answers() {
		let root = tempfile::tempdir().unwrap();
		std::fs::create_dir_all(root.path().join("tmp/.X11-unix")).unwrap();
		let runtime = root.path().join("run");
		std::fs::create_dir(&runtime).unwrap();
		let runtime = runtime.to_str().unwrap();
		let see = |vars: &[(&str, &str)]| Display::detect(&System::simulated(root.path(), vars));
		let kind = |vars: &[(&str, &str)]| see(vars).kind;

		assert_eq!(kind(&[]), None);
		assert_eq!(kind(&[("DISPLAY", "")]), None);
		assert_eq!(
			kind(&[("DISPLAY", ":7")]),
			None,
			"announced, but nobody answers"
		);
		assert_eq!(kind(&[("DISPLAY", "nonsense")]), None);
		// The server of a remote shell, then the same once the shell is closed.
		let server = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
		let number = server.local_addr().unwrap().port() - 6000;
		let names = ["127.0.0.1", "tcp/127.0.0.1"].map(|host| format!("{host}:{number}.0"));
		for name in &names {
			assert_eq!(kind(&[("DISPLAY", name)]), Some(Kind::X11), "{name}");
			assert_eq!(see(&[("DISPLAY", name)]).x11, XServer::Network, "{name}");
		}
		drop(server);
		for name in &names {
			// A program that another test is starting may hold the port for an instant.
			let gone = (0..100).any(|_| {
				std::thread::sleep(std::time::Duration::from_millis(20));
				kind(&[("DISPLAY", name)]).is_none()
			});
			assert!(gone, "{name}");
		}
		assert_eq!(kind(&[("DISPLAY", "127.0.0.1:4294967295")]), None);
		assert_eq!(kind(&[("XDG_RUNTIME_DIR", runtime)]), None);

		let _x = UnixListener::bind(root.path().join("tmp/.X11-unix/X7")).unwrap();
		assert_eq!(kind(&[("DISPLAY", ":7")]), Some(Kind::X11));
		assert_eq!(kind(&[("DISPLAY", ":7.0")]), Some(Kind::X11));
		assert_eq!(see(&[("DISPLAY", ":7")]).x11, XServer::Local);
		assert_eq!(see(&[("DISPLAY", ":8")]).x11, XServer::Absent);

		let _w = UnixListener::bind(root.path().join("run/wayland-0")).unwrap();
		assert_eq!(kind(&[("XDG_RUNTIME_DIR", runtime)]), Some(Kind::Wayland));
		assert_eq!(
			kind(&[("XDG_RUNTIME_DIR", runtime), ("DISPLAY", ":7")]),
			Some(Kind::X11)
		);
		let both = [
			("XDG_RUNTIME_DIR", runtime),
			("DISPLAY", ":7"),
			("XDG_SESSION_TYPE", "wayland"),
		];
		assert_eq!(kind(&both), Some(Kind::Wayland));
		assert_eq!(
			kind(&[
				("XDG_RUNTIME_DIR", runtime),
				("WAYLAND_DISPLAY", "wayland-9")
			]),
			None
		);
	}

	#[test]
	fn without_a_session_the_failure_is_clear() {
		let root = tempfile::tempdir().unwrap();
		let failure = Display::detect(&System::simulated(root.path(), &[]))
			.require()
			.unwrap_err();
		assert_eq!(
			(failure.code, failure.exit_code()),
			(Code::DisplayMissing, 10)
		);
	}
}
