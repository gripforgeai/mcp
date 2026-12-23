//! The installation of the shared browser, with a server of this computer and a tiny archive.

mod support;

use sha2::{Digest, Sha256};
use std::io::Write;
use std::path::Path;
use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use studio_window::manifest::{Archive, Manifest, platform};
use studio_window::report::{Code, Failure};
use studio_window::store::{Installed, Installer, ORIGIN, Step, Store};
use studio_window::system::System;
use support::{Request, Server, respond};
use zip::write::{SimpleFileOptions, ZipWriter};

const VERSION: &str = "159.0.8100.0";

fn archive(entries: &[(&str, &str)]) -> Vec<u8> {
	let mut zip = ZipWriter::new(std::io::Cursor::new(Vec::new()));
	for (name, content) in entries {
		let options = SimpleFileOptions::default().unix_permissions(0o755);
		if let Some(target) = content.strip_prefix("-> ") {
			zip.add_symlink(*name, target, options).unwrap();
		} else {
			zip.start_file(*name, options).unwrap();
			zip.write_all(content.as_bytes()).unwrap();
		}
	}
	zip.finish().unwrap().into_inner()
}

fn browser() -> Vec<u8> {
	let filling: String = (0..60_000_u32)
		.map(|n| char::from(b'a' + (n * n % 26) as u8))
		.collect();
	let mut entries = vec![
		("chrome/chrome", "program"),
		("chrome/data/filling", filling.as_str()),
	];
	if cfg!(unix) {
		// As on macOS: a link may come before what it leads to.
		entries.extend([("first", "-> chrome/second"), ("chrome/second", "-> data")]);
	}
	archive(&entries)
}

fn manifest(version: &str, content: &[u8]) -> Manifest {
	let sha256 = Sha256::digest(content)
		.iter()
		.map(|byte| format!("{byte:02x}"))
		.collect();
	let archive = Archive {
		url: format!("{ORIGIN}/browsers/{version}.zip"),
		executable: "chrome/chrome".into(),
		size: content.len() as u64,
		unpacked_size: 100_000,
		sha256: Some(sha256),
	};
	Manifest {
		schema: "gripforge.browser-manifest/1".into(),
		name: "Test".into(),
		version: version.into(),
		terms: ORIGIN.into(),
		platforms: [(platform().unwrap().to_string(), archive)].into(),
	}
}

struct Place {
	folder: tempfile::TempDir,
	system: System,
	store: Store,
}

impl Place {
	fn new() -> Self {
		let folder = tempfile::tempdir().unwrap();
		let vars = [("GRIPFORGE_BROWSERS_DIR", folder.path().to_str().unwrap())];
		let system = System::simulated(folder.path(), &vars);
		let store = Store::locate(&system).unwrap();
		Self {
			folder,
			system,
			store,
		}
	}

	fn install(&self, manifest: &Manifest, server: &Server) -> Result<(Installed, bool), Failure> {
		let mut installer = Installer::new(&self.system, &self.store, manifest);
		installer.origin = &server.origin;
		installer.install(true, |_| {})
	}

	fn part(&self, manifest: &Manifest) -> std::path::PathBuf {
		let sha256 = manifest.archive().unwrap().1.sha256.clone().unwrap();
		self.store
			.folder()
			.join("incoming")
			.join(format!("{sha256}.part"))
	}
}

/// Answers as the real one does, with the ranges.
fn serve(content: Vec<u8>) -> impl Fn(&Request, &mut std::net::TcpStream) {
	move |request, stream| {
		let from = request.headers.get("range").and_then(|range| {
			range
				.strip_prefix("bytes=")?
				.strip_suffix('-')?
				.parse::<usize>()
				.ok()
		});
		match from {
			None => respond(stream, "200 OK", &content),
			Some(from) => {
				let range = format!("bytes {from}-{}/{}", content.len() - 1, content.len());
				let head = format!("206 Partial Content\r\nContent-Range: {range}");
				respond(stream, &head, &content[from..]);
			}
		}
	}
}

/// Announces everything and sends the beginning.
fn cut(content: &[u8], stream: &mut std::net::TcpStream) {
	let head = format!(
		"HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n",
		content.len()
	);
	let _ = stream.write_all(head.as_bytes());
	let _ = stream.write_all(&content[..content.len() / 3]);
}

#[test]
fn installed_once_found_then_removed() {
	let (place, content) = (Place::new(), browser());
	let (server, manifest) = (
		Server::start(serve(content.clone())),
		manifest(VERSION, &content),
	);
	let mut installer = Installer::new(&place.system, &place.store, &manifest);
	installer.origin = &server.origin;
	let mut last = 0;
	let (installed, already) = installer
		.install(true, |step| {
			if let Step::Receiving { received, .. } = step {
				last = received;
			}
		})
		.unwrap();
	assert!(!already);
	assert_eq!(last, content.len() as u64);
	assert_eq!(
		std::fs::read_to_string(&installed.executable).unwrap(),
		"program"
	);
	#[cfg(unix)]
	{
		use std::os::unix::fs::PermissionsExt;
		let mode = installed
			.executable
			.metadata()
			.unwrap()
			.permissions()
			.mode();
		assert_eq!(mode & 0o777, 0o755);
		let root = installed.executable.parent().unwrap().parent().unwrap();
		assert!(root.join("first/filling").is_file());
	}
	assert!(!place.store.folder().join("incoming").exists());

	// Already there: no agreement and no request.
	assert!(installer.install(false, |_| {}).unwrap().1);
	assert_eq!(server.paths(), [format!("/browsers/{VERSION}.zip")]);

	let in_use = place.store.hold().unwrap();
	assert_eq!(place.store.remove().unwrap_err().code, Code::StoreBusy);
	assert!(installed.executable.exists());
	drop(in_use);
	assert!(place.store.remove().unwrap());
	assert!(place.store.installed(VERSION).is_none());
	assert!(!place.store.remove().unwrap());
}

#[test]
fn nothing_is_asked_without_an_agreement() {
	let (place, content) = (Place::new(), browser());
	let (server, manifest) = (
		Server::start(serve(content.clone())),
		manifest(VERSION, &content),
	);
	let mut installer = Installer::new(&place.system, &place.store, &manifest);
	installer.origin = &server.origin;
	let failure = installer.install(false, |_| {}).unwrap_err();
	assert_eq!(failure.code, Code::Consent);
	let details = failure.details.unwrap();
	assert_eq!(details["size"], content.len());
	assert!(server.paths().is_empty());
	assert!(!place.store.folder().exists());
}

#[test]
fn a_browser_without_a_recorded_fingerprint_is_refused() {
	let (place, content) = (Place::new(), browser());
	let server = Server::start(serve(content.clone()));
	let mut manifest = manifest(VERSION, &content);
	manifest
		.platforms
		.values_mut()
		.for_each(|archive| archive.sha256 = None);
	assert_eq!(
		place.install(&manifest, &server).unwrap_err().code,
		Code::NotPinned
	);
	assert!(server.paths().is_empty());
}

#[test]
fn another_origin_is_refused() {
	let (place, content) = (Place::new(), browser());
	let server = Server::start(serve(content.clone()));
	for url in ["https://gripforge.ai/a.zip", "http://127.0.0.1/a.zip"] {
		let mut manifest = manifest(VERSION, &content);
		manifest
			.platforms
			.values_mut()
			.for_each(|archive| archive.url = url.into());
		assert_eq!(
			place.install(&manifest, &server).unwrap_err().code,
			Code::Download
		);
	}
	assert!(server.paths().is_empty());
}

#[test]
fn a_wrong_fingerprint_installs_nothing() {
	let (place, content) = (Place::new(), browser());
	let mut other = content.clone();
	*other.last_mut().unwrap() ^= 1;
	let (server, manifest) = (Server::start(serve(other)), manifest(VERSION, &content));
	assert_eq!(
		place.install(&manifest, &server).unwrap_err().code,
		Code::Checksum
	);
	assert!(!place.part(&manifest).exists());
	assert!(place.store.installed(VERSION).is_none());
}

#[test]
fn a_file_that_is_too_long_is_refused() {
	let (place, content) = (Place::new(), browser());
	let longer = [content.clone(), vec![0; 10]].concat();
	let (server, manifest) = (Server::start(serve(longer)), manifest(VERSION, &content));
	assert_eq!(
		place.install(&manifest, &server).unwrap_err().code,
		Code::Checksum
	);
	assert!(!place.part(&manifest).exists());
}

#[test]
fn a_cut_download_goes_on() {
	let (place, content) = (Place::new(), browser());
	let count = Arc::new(AtomicUsize::new(0));
	let (whole, answer, seen) = (content.clone(), serve(content.clone()), count.clone());
	let server = Server::start(move |request, stream| {
		if seen.fetch_add(1, Ordering::SeqCst) == 0 {
			assert!(!request.headers.contains_key("range"));
			cut(&whole, stream);
		} else {
			assert_eq!(
				request.headers["range"],
				format!("bytes={}-", whole.len() / 3)
			);
			answer(request, stream);
		}
	});
	place
		.install(&manifest(VERSION, &content), &server)
		.unwrap();
	assert_eq!(count.load(Ordering::SeqCst), 2);
}

#[test]
fn the_next_command_goes_on_too_even_without_ranges() {
	let (place, content) = (Place::new(), browser());
	let manifest = manifest(VERSION, &content);
	let whole = content.clone();
	let server = Server::start(move |request, stream| {
		if request.headers.contains_key("range") {
			respond(stream, "503 Service Unavailable", b"");
		} else {
			cut(&whole, stream);
		}
	});
	assert_eq!(
		place.install(&manifest, &server).unwrap_err().code,
		Code::Download
	);
	assert_eq!(server.paths().len(), 3);
	assert_eq!(
		place.part(&manifest).metadata().unwrap().len(),
		content.len() as u64 / 3
	);

	// This one ignores the range, and sends everything.
	let whole = content.clone();
	let server = Server::start(move |_, stream| respond(stream, "200 OK", &whole));
	place.install(&manifest, &server).unwrap();
}

#[test]
fn a_refusal_or_a_redirect_is_not_followed() {
	for head in ["404 Not Found", "302 Found\r\nLocation: /other"] {
		let (place, content) = (Place::new(), browser());
		let server = Server::start(move |_, stream| respond(stream, head, b""));
		let failure = place
			.install(&manifest(VERSION, &content), &server)
			.unwrap_err();
		assert_eq!(failure.code, Code::Download);
		assert_eq!(server.paths().len(), 1);
	}
}

#[test]
fn a_full_disk_is_told_before_the_download() {
	let (place, content) = (Place::new(), browser());
	let (server, manifest) = (
		Server::start(serve(content.clone())),
		manifest(VERSION, &content),
	);
	let mut installer = Installer::new(&place.system, &place.store, &manifest);
	installer.origin = &server.origin;
	installer.free_space = |_: &Path| Ok(1024);
	let failure = installer.install(true, |_| {}).unwrap_err();
	assert_eq!(
		(failure.code, failure.details.unwrap()["free"].as_u64()),
		(Code::DiskFull, Some(1024))
	);
	assert!(server.paths().is_empty());
}

#[test]
fn an_archive_writes_nothing_elsewhere() {
	let mut attacks = vec![vec![("chrome/chrome", "x"), ("../outside", "x")]];
	if cfg!(unix) {
		attacks.push(vec![
			("chrome/chrome", "x"),
			("link", "-> .."),
			("link/outside", "x"),
		]);
		// Each link looks harmless alone.
		for last in [
			("esc/outside", "x"),
			("esc/outside", "-> chrome"),
			("z", "x"),
		] {
			attacks.push(vec![
				("chrome/chrome", "x"),
				("a/file", "x"),
				("a/up", "-> .."),
				("esc", "-> a/up/.."),
				last,
			]);
		}
	}
	for entries in attacks {
		let (place, content) = (Place::new(), archive(&entries));
		let (server, manifest) = (
			Server::start(serve(content.clone())),
			manifest(VERSION, &content),
		);
		assert_eq!(
			place.install(&manifest, &server).unwrap_err().code,
			Code::Store
		);
		assert!(place.store.installed(VERSION).is_none());
		for folder in ["incoming", ""] {
			// Not "exists", which is false for a link that leads nowhere.
			let outside = place.store.folder().join(folder).join("outside");
			assert!(outside.symlink_metadata().is_err());
		}
		assert!(!place.folder.path().join("outside").exists());
	}
}

#[test]
fn a_new_version_replaces_the_old_one_unless_it_runs() {
	let (place, content) = (Place::new(), browser());
	let server = Server::start(serve(content.clone()));
	let install = |version: &str| {
		place
			.install(&manifest(version, &content), &server)
			.unwrap()
	};
	let old = install("158.0.900.1").0;
	let in_use = place.store.hold().unwrap();
	install("158.0.1000.1");
	assert!(old.executable.exists());
	assert_eq!(
		place.store.installed("unknown").unwrap().version,
		"158.0.1000.1"
	);
	assert_eq!(
		place.store.installed("158.0.900.1").unwrap().version,
		"158.0.900.1"
	);
	drop(in_use);
	install(VERSION);
	assert!(!old.executable.exists());
	assert_eq!(
		place.store.installed("158.0.900.1").unwrap().version,
		VERSION
	);
}

/// Ubuntu, for example: the system only lets the programs it knows build the sandbox of Chromium.
#[cfg(target_os = "linux")]
#[test]
fn a_browser_that_could_not_run_here_is_not_downloaded() {
	let (place, content) = (Place::new(), browser());
	let (server, manifest) = (
		Server::start(serve(content.clone())),
		manifest(VERSION, &content),
	);
	let file = |path: &str, text: &str| {
		let path = place.folder.path().join(path);
		std::fs::create_dir_all(path.parent().unwrap()).unwrap();
		std::fs::write(path, text).unwrap();
	};
	file(
		"proc/sys/kernel/apparmor_restrict_unprivileged_userns",
		"1\n",
	);
	for accepted in [false, true] {
		let mut installer = Installer::new(&place.system, &place.store, &manifest);
		installer.origin = &server.origin;
		// Told before the user is asked to agree.
		let failure = installer.install(accepted, |_| {}).unwrap_err();
		assert_eq!(failure.code, Code::DownloadUnusable);
		assert!(failure.message.contains("AppArmor"), "{}", failure.message);
	}
	assert!(server.paths().is_empty());

	// The place is known before the browser is there, so a profile can come first.
	let future = place.store.folder().join(VERSION).join(platform().unwrap());
	let program = future.join("chrome/chrome");
	let profile = format!(
		"profile x {} flags=(unconfined) {{\n userns,\n}}",
		program.display()
	);
	file("etc/apparmor.d/gripforge", &profile);
	assert_eq!(
		place.install(&manifest, &server).unwrap().0.executable,
		program
	);
}
