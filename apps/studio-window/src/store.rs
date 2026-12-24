//! The browser shared by the GripForge programs: where it is, how it gets there, how it leaves.
//!
//! `<folder>/chrome-for-testing/<version>/<platform>/` holds the unpacked archive and `browser.json`,
//! written last. The folder only appears once complete, by a rename.

use crate::browser::{Browser, Source, sandbox_problem};
use crate::manifest::{Archive, Manifest, platform};
use crate::report::{Code, Failure};
use crate::system::System;
use serde::{Deserialize, Serialize};
use serde_json::json;
use sha2::{Digest, Sha256};
use std::fs::{self, File, OpenOptions, TryLockError};
use std::io::{self, Read, Write};
use std::path::{Component, Path, PathBuf};
use std::time::Duration;

const PRODUCT: &str = "chrome-for-testing";
const MARK: &str = "browser.json";
const MARK_SCHEMA: &str = "gripforge.shared-browser/1";
const ATTEMPTS: u32 = 3;
/// Kept free on the disk after the installation.
const MARGIN: u64 = 256 * 1024 * 1024;

pub struct Store {
	folder: PathBuf,
}

/// What `browser.json` says. Other programs read it too.
#[derive(Clone, Debug, Serialize, Deserialize)]
struct Mark {
	schema: String,
	name: String,
	version: String,
	platform: String,
	executable: String,
	sha256: String,
}

#[derive(Clone, Debug)]
pub struct Installed {
	pub version: String,
	pub executable: PathBuf,
}

/// Held while the shared browser runs, so that nobody deletes it.
pub struct InUse(#[expect(dead_code, reason = "locked until it is dropped")] File);

impl Store {
	pub fn locate(system: &System) -> Result<Self, Failure> {
		let folder = match system.var("GRIPFORGE_BROWSERS_DIR") {
			Some(_) => system.folder("GRIPFORGE_BROWSERS_DIR").ok_or_else(|| {
				Failure::new(
					Code::Store,
					"GRIPFORGE_BROWSERS_DIR must be a complete path.",
				)
			})?,
			None => system
				.data_folder()
				.ok_or_else(|| {
					Failure::new(Code::Store, "The data folder of this user is unknown.")
				})?
				.join("gripforge")
				.join("browsers"),
		};
		Ok(Self {
			folder: folder.join(PRODUCT),
		})
	}

	pub fn folder(&self) -> &Path {
		&self.folder
	}

	/// The version of the manifest when it is there, otherwise the most recent one.
	pub fn installed(&self, wanted: &str) -> Option<Installed> {
		let mut found: Vec<Installed> = self
			.versions()
			.into_iter()
			.filter_map(|version| {
				let folder = self.folder.join(&version).join(platform()?);
				let mark: Mark = serde_json::from_slice(&fs::read(folder.join(MARK)).ok()?).ok()?;
				let executable = folder.join(inside(&mark.executable)?);
				(mark.schema == MARK_SCHEMA && mark.version == version && executable.is_file())
					.then_some(Installed {
						version,
						executable,
					})
			})
			.collect();
		found.sort_by_key(|browser| (browser.version == wanted, numbers(&browser.version)));
		found.pop()
	}

	fn versions(&self) -> Vec<String> {
		fs::read_dir(&self.folder)
			.into_iter()
			.flatten()
			.flatten()
			.filter_map(|entry| entry.file_name().into_string().ok())
			.filter(|name| !numbers(name).is_empty())
			.collect()
	}

	pub fn hold(&self) -> Result<InUse, Failure> {
		let file = self.lock_file(".in-use")?;
		match file.try_lock_shared() {
			Ok(()) => Ok(InUse(file)),
			Err(_) => Err(Failure::new(
				Code::StoreBusy,
				"The shared browser is being removed.",
			)),
		}
	}

	/// The same, only when this browser is the shared one. To be kept as long as it runs.
	pub fn hold_for(
		store: &Result<Self, Failure>,
		browser: &Browser,
	) -> Result<Option<InUse>, Failure> {
		match (store, browser.source) {
			(Ok(store), Source::Gripforge) => store.hold().map(Some),
			_ => Ok(None),
		}
	}

	pub fn remove(&self) -> Result<bool, Failure> {
		if !self.folder.exists() {
			return Ok(false);
		}
		let _install = self.exclusive(".install", "The shared browser is being installed.")?;
		let _in_use = self.exclusive(".in-use", "A window uses the shared browser.")?;
		let versions = self.versions();
		for name in versions.iter().map(String::as_str).chain(["incoming"]) {
			let folder = self.folder.join(name);
			if folder.exists() {
				fs::remove_dir_all(folder).map_err(|error| failed("deleted", &error))?;
			}
		}
		Ok(!versions.is_empty())
	}

	fn lock_file(&self, name: &str) -> Result<File, Failure> {
		fs::create_dir_all(&self.folder).map_err(|error| failed("created", &error))?;
		OpenOptions::new()
			.create(true)
			.truncate(false)
			.write(true)
			.open(self.folder.join(name))
			.map_err(|error| failed("locked", &error))
	}

	fn exclusive(&self, name: &str, busy: &str) -> Result<File, Failure> {
		let file = self.lock_file(name)?;
		match file.try_lock() {
			Ok(()) => Ok(file),
			Err(TryLockError::WouldBlock) => Err(Failure::new(Code::StoreBusy, busy)),
			Err(TryLockError::Error(error)) => Err(failed("locked", &error)),
		}
	}
}

/// The numbers of a version; empty for any other name.
fn numbers(version: &str) -> Vec<u64> {
	version
		.split('.')
		.map(str::parse)
		.collect::<Result<_, _>>()
		.unwrap_or_default()
}

fn failed(what: &str, error: &io::Error) -> Failure {
	Failure::new(
		if error.kind() == io::ErrorKind::StorageFull {
			Code::DiskFull
		} else {
			Code::Store
		},
		format!("The shared browser could not be {what}: {}.", error.kind()),
	)
}

/// A relative path that stays where it is put.
fn inside(path: &str) -> Option<&Path> {
	let path = Path::new(path);
	path.components()
		.all(|part| matches!(part, Component::Normal(_)))
		.then_some(path)
}

/// Steps told while the browser is installed.
pub enum Step {
	Receiving { received: u64, total: u64 },
	Unpacking,
}

pub struct Installer<'a> {
	pub store: &'a Store,
	pub manifest: &'a Manifest,
	/// The only place that may be contacted. Tests use a server of this computer.
	pub origin: &'a str,
	pub free_space: fn(&Path) -> io::Result<u64>,
	/// Why this system would refuse the browser once installed.
	pub refusal: Option<String>,
}

/// The folder where the maker puts its archives: nothing is received from anywhere else.
pub const ORIGIN: &str = "https://storage.googleapis.com/chrome-for-testing-public";

impl<'a> Installer<'a> {
	pub fn new(system: &System, store: &'a Store, manifest: &'a Manifest) -> Self {
		let future = manifest.archive().ok().map(|(platform, archive)| {
			let folder = store.folder.join(&manifest.version).join(platform);
			folder.join(&archive.executable)
		});
		Self {
			refusal: future.and_then(|path| sandbox_problem(system, &path)),
			store,
			manifest,
			origin: ORIGIN,
			free_space: |path| fs4::available_space(path),
		}
	}

	/// What the user must be shown before agreeing.
	pub fn terms(&self) -> serde_json::Value {
		let archive = self.manifest.archive().ok().map(|(_, archive)| archive);
		json!({
			"name": self.manifest.name,
			"version": self.manifest.version,
			"size": archive.map(|archive| archive.size),
			"unpacked_size": archive.map(|archive| archive.unpacked_size),
			"origin": self.origin,
			"terms": self.manifest.terms,
			"folder": self.store.folder(),
		})
	}

	/// The archive and its fingerprint, or why it cannot be downloaded.
	pub fn ready(&self) -> Result<(&'a str, &'a Archive, &'a str), Failure> {
		let (platform, archive) = self.manifest.archive()?;
		if let Some(refusal) = &self.refusal {
			let message = format!("The shared browser could not run here: {refusal}.");
			return Err(Failure::new(Code::DownloadUnusable, message));
		}
		let sha256 = archive.sha256.as_deref().ok_or_else(|| {
			Failure::new(
				Code::NotPinned,
				"The fingerprint of this browser is not recorded.",
			)
		})?;
		Ok((platform, archive, sha256))
	}

	/// `accepted`: the user agreed to this download. Returns true when there was nothing to do.
	pub fn install(
		&self,
		accepted: bool,
		mut tell: impl FnMut(Step),
	) -> Result<(Installed, bool), Failure> {
		let version = &self.manifest.version;
		let current = || {
			self.store
				.installed(version)
				.filter(|found| found.version == *version)
		};
		if let Some(installed) = current() {
			return Ok((installed, true));
		}
		let (platform, archive, sha256) = self.ready()?;
		if !accepted {
			return Err(
				Failure::new(Code::Consent, "Nothing is downloaded without an agreement.")
					.with(self.terms()),
			);
		}
		let address = archive
			.url
			.strip_prefix(ORIGIN)
			.filter(|path| path.starts_with('/'))
			.map(|path| format!("{}{path}", self.origin))
			.ok_or_else(|| Failure::new(Code::Download, "The download has another origin."))?;

		let _install = self
			.store
			.exclusive(".install", "It is already being installed.")?;
		if let Some(installed) = current() {
			return Ok((installed, true));
		}
		let incoming = self.store.folder.join("incoming");
		fs::create_dir_all(&incoming).map_err(|error| failed("saved", &error))?;
		let part = incoming.join(format!("{sha256}.part"));
		self.check_space(&part, archive)?;
		self.receive(&address, archive, &part, &mut tell)?;
		if fingerprint(&part).map_err(|error| failed("read", &error))? != sha256 {
			let _ = fs::remove_file(&part);
			return Err(Failure::new(
				Code::Checksum,
				"The fingerprint of the download is wrong.",
			));
		}

		tell(Step::Unpacking);
		// Alone here, thanks to the lock: whatever is left comes from an interrupted installation.
		let staging = incoming.join("unpacked");
		let _ = fs::remove_dir_all(&staging);
		unpack(&part, &staging).map_err(|error| failed("unpacked", &error))?;
		let executable = inside(&archive.executable)
			.map(|path| staging.join(path))
			.filter(|path| path.is_file())
			.ok_or_else(|| Failure::new(Code::Store, "The archive does not hold the browser."))?;
		prepare(&executable);
		let mark = Mark {
			schema: MARK_SCHEMA.into(),
			name: self.manifest.name.clone(),
			version: version.clone(),
			platform: platform.into(),
			executable: archive.executable.clone(),
			sha256: sha256.into(),
		};
		let mark = serde_json::to_vec_pretty(&mark).expect("plain data");
		let place = self.store.folder.join(version);
		fs::write(staging.join(MARK), mark)
			.and_then(|()| fs::create_dir_all(&place))
			.and_then(|()| {
				// Incomplete, or it would have been found above.
				let _ = fs::remove_dir_all(place.join(platform));
				fs::rename(&staging, place.join(platform))
			})
			.map_err(|error| failed("put in place", &error))?;
		let _ = fs::remove_dir_all(&incoming);
		self.remove_others();
		current()
			.map(|installed| (installed, false))
			.ok_or_else(|| {
				Failure::new(
					Code::Store,
					"The shared browser is not where it was just put.",
				)
			})
	}

	/// One copy is enough, unless a window still runs an older one.
	fn remove_others(&self) {
		if let Ok(_in_use) = self.store.exclusive(".in-use", "") {
			for other in self.store.versions() {
				if other != self.manifest.version {
					let _ = fs::remove_dir_all(self.store.folder.join(other));
				}
			}
		}
	}

	fn check_space(&self, part: &Path, archive: &Archive) -> Result<(), Failure> {
		let have = fs::metadata(part).map_or(0, |facts| facts.len());
		let needed = archive.size.saturating_sub(have) + archive.unpacked_size + MARGIN;
		let free =
			(self.free_space)(&self.store.folder).map_err(|error| failed("saved", &error))?;
		if free < needed {
			let message = format!(
				"{} MB are needed, {} MB are free.",
				needed >> 20,
				free >> 20
			);
			return Err(Failure::new(Code::DiskFull, message)
				.with(json!({ "needed": needed, "free": free })));
		}
		Ok(())
	}

	fn receive(
		&self,
		address: &str,
		archive: &Archive,
		part: &Path,
		tell: &mut impl FnMut(Step),
	) -> Result<(), Failure> {
		let agent: ureq::Agent = ureq::Agent::config_builder()
			.https_only(self.origin == ORIGIN)
			.max_redirects(0)
			.max_redirects_will_error(false)
			.http_status_as_error(false)
			.timeout_connect(Some(Duration::from_secs(30)))
			.timeout_recv_response(Some(Duration::from_secs(30)))
			.timeout_recv_body(Some(Duration::from_secs(3600)))
			.user_agent(concat!(
				"gripforge-studio-window/",
				env!("CARGO_PKG_VERSION")
			))
			.build()
			.into();
		let mut last = String::new();
		for attempt in 0..ATTEMPTS {
			if attempt > 0 {
				std::thread::sleep(Duration::from_millis(500));
			}
			match receive_once(&agent, address, archive.size, part, tell) {
				Ok(()) => return Ok(()),
				Err(Stop::Final(failure)) => return Err(failure),
				Err(Stop::Again(reason)) => last = reason,
			}
		}
		Err(Failure::new(
			Code::Download,
			format!("The download stopped: {last}."),
		))
	}
}

enum Stop {
	Again(String),
	Final(Failure),
}

fn receive_once(
	agent: &ureq::Agent,
	address: &str,
	size: u64,
	part: &Path,
	tell: &mut impl FnMut(Step),
) -> Result<(), Stop> {
	let disk = |error: io::Error| Stop::Final(failed("saved", &error));
	let mut have = fs::metadata(part).map_or(0, |facts| facts.len());
	if have == size {
		return Ok(());
	}
	if have > size {
		fs::remove_file(part).map_err(disk)?;
		have = 0;
	}
	let mut request = agent.get(address);
	if have > 0 {
		request = request.header("range", format!("bytes={have}-"));
	}
	let response = request
		.call()
		.map_err(|_| Stop::Again("the server does not answer".into()))?;
	let status = response.status().as_u16();
	let goes_on = response
		.headers()
		.get("content-range")
		.and_then(|value| value.to_str().ok())
		.is_some_and(|value| value.starts_with(&format!("bytes {have}-")));
	match status {
		206 if goes_on => {}
		// The server sends everything again.
		200 => have = 0,
		500.. | 429 | 408 => return Err(Stop::Again(format!("the server answers {status}"))),
		_ => {
			let message = format!("The server refuses the download ({status}).");
			return Err(Stop::Final(Failure::new(Code::Download, message)));
		}
	}
	let mut file = OpenOptions::new()
		.create(true)
		.write(true)
		.append(have > 0)
		.truncate(have == 0)
		.open(part)
		.map_err(disk)?;
	let mut body = response.into_body().into_reader().take(size - have + 1);
	let mut buffer = vec![0; 128 * 1024];
	loop {
		let count = match body.read(&mut buffer) {
			Ok(count) => count,
			Err(error) if error.kind() == io::ErrorKind::Interrupted => continue,
			Err(_) => return Err(Stop::Again("the connection was lost".into())),
		};
		if count == 0 {
			break;
		}
		file.write_all(&buffer[..count]).map_err(disk)?;
		have += count as u64;
		tell(Step::Receiving {
			received: have.min(size),
			total: size,
		});
	}
	file.sync_all().map_err(disk)?;
	if have > size {
		let _ = fs::remove_file(part);
		let message = "The file received is longer than the expected one.";
		return Err(Stop::Final(Failure::new(Code::Checksum, message)));
	}
	if have < size {
		Err(Stop::Again("the connection was lost".into()))
	} else {
		Ok(())
	}
}

fn fingerprint(path: &Path) -> io::Result<String> {
	let mut file = File::open(path)?;
	let mut hash = Sha256::new();
	let mut buffer = vec![0; 1024 * 1024];
	loop {
		match file.read(&mut buffer)? {
			0 => break,
			count => hash.update(&buffer[..count]),
		}
	}
	Ok(hash
		.finalize()
		.iter()
		.map(|byte| format!("{byte:02x}"))
		.collect())
}

/// Nothing is written outside `target`, neither by a path nor through a link: links come last.
fn unpack(archive: &Path, target: &Path) -> io::Result<()> {
	let refused = |what: &str| io::Error::new(io::ErrorKind::InvalidData, what.to_string());
	let mut zip =
		zip::ZipArchive::new(File::open(archive)?).map_err(|_| refused("not an archive"))?;
	fs::create_dir_all(target)?;
	let mut links = Vec::new();
	for index in 0..zip.len() {
		let mut entry = zip
			.by_index(index)
			.map_err(|_| refused("damaged archive"))?;
		let name = entry
			.name()
			.map_err(|_| refused("a name cannot be read"))?
			.trim_end_matches('/')
			.to_string();
		let relative = inside(&name).ok_or_else(|| refused("a path leaves the archive"))?;
		let path = target.join(relative);
		if entry.is_dir() {
			fs::create_dir_all(&path)?;
			continue;
		}
		if let Some(parent) = path.parent() {
			fs::create_dir_all(parent)?;
		}
		if entry.is_symlink() {
			let mut link = String::new();
			entry.read_to_string(&mut link)?;
			links.push((relative.to_path_buf(), link));
			continue;
		}
		let mut file = OpenOptions::new()
			.write(true)
			.create_new(true)
			.open(&path)?;
		io::copy(&mut entry, &mut file)?;
		#[cfg(unix)]
		if let Some(mode) = entry.unix_mode() {
			use std::os::unix::fs::PermissionsExt;
			fs::set_permissions(&path, fs::Permissions::from_mode(mode & 0o755))?;
		}
	}
	make_links(target, &links)
}

/// The bundles of macOS hold links between their own folders. Each one must lead inside, once all are there.
#[cfg(unix)]
fn make_links(target: &Path, links: &[(PathBuf, String)]) -> io::Result<()> {
	let refused = |what: &str| Err(io::Error::new(io::ErrorKind::InvalidData, what));
	let root = target.canonicalize()?;
	for (place, link) in links {
		// Its folder is there already, and a link never takes the place of one: none is made through another.
		std::os::unix::fs::symlink(link, root.join(place))?;
	}
	for (place, _) in links {
		// One that leads nowhere is refused too.
		if !root.join(place).canonicalize()?.starts_with(&root) {
			return refused("a link leaves the archive");
		}
	}
	Ok(())
}

/// The archives of Windows hold none.
#[cfg(not(unix))]
fn make_links(_: &Path, links: &[(PathBuf, String)]) -> io::Result<()> {
	if links.is_empty() {
		return Ok(());
	}
	Err(io::Error::new(io::ErrorKind::InvalidData, "a link"))
}

/// Windows: the sandbox needs rights on the folder, which this program of the archive gives. Its exit
/// code is not reliable: only a real start tells.
fn prepare(executable: &Path) {
	if cfg!(windows)
		&& let Some(folder) = executable.parent()
	{
		let mut option = std::ffi::OsString::from("--configure-browser-in-directory=");
		option.push(folder);
		let _ = std::process::Command::new(folder.join("setup.exe"))
			.arg(option)
			.status();
	}
}

#[cfg(test)]
mod tests {
	use super::*;

	#[test]
	fn a_path_never_leaves_the_folder() {
		assert!(inside("chrome/a").is_some());
		for outside in ["../a", "a/../b", "/a"] {
			assert!(inside(outside).is_none(), "{outside}");
		}
	}

	#[test]
	fn versions_are_compared_as_numbers() {
		assert!(numbers("159.0.1000.2") > numbers("159.0.900.30"));
		assert!(numbers("incoming").is_empty() && numbers(".install").is_empty());
	}

	#[test]
	fn the_folder_follows_the_rules_of_the_system() {
		let root = tempfile::tempdir().unwrap();
		let chosen = root.path().join("chosen");
		let vars = [("GRIPFORGE_BROWSERS_DIR", chosen.to_str().unwrap())];
		let store = Store::locate(&System::simulated(root.path(), &vars)).unwrap();
		assert_eq!(store.folder(), chosen.join(PRODUCT));
		let relative = System::simulated(root.path(), &[("GRIPFORGE_BROWSERS_DIR", "here")]);
		assert_eq!(Store::locate(&relative).err().unwrap().code, Code::Store);
		assert!(Store::locate(&System::simulated(root.path(), &[])).is_err());
	}
}
