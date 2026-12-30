//! Starts the browser on a private profile, and makes sure that both disappear.

use crate::address;
use crate::browser::Browser;
use crate::devtools::DevTools;
use crate::gpu::GpuPlan;
use crate::report::{Code, Failure};
use crate::system::System;
use std::ffi::OsString;
use std::fs::{self, File, OpenOptions};
use std::io::{self, Read, pipe};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, ExitStatus, Stdio};
use std::thread::JoinHandle;
use std::time::{Duration, Instant};

/// Shown until the page is there. Not `about:blank`, for which Chromium opens an ordinary window. The
/// address is given later, through the pipes: it is never in the list of the processes.
pub const START_PAGE: &str = "data:text/html,<title>GripForge</title>";
/// Waited for twice at most. The local program kills this one after 15 s: see packages/mcp/src/studio/program.ts.
const GRACE: Duration = Duration::from_secs(5);

/// The options of the browser. No address, and nothing that weakens the sandbox.
pub fn arguments(profile: &Path, size: (u32, u32), gpu: &GpuPlan) -> Vec<OsString> {
	let mut data = OsString::from("--user-data-dir=");
	data.push(profile);
	let mut args = vec![data, format!("--app={START_PAGE}").into()];
	args.push(format!("--window-size={},{}", size.0, size.1).into());
	args.extend(
		[
			"--class=gripforge-studio",
			"--no-first-run",
			"--no-default-browser-check",
			"--disable-extensions",
			"--disable-sync",
			"--disable-background-networking",
			"--disable-component-update",
			// A page kept in memory would come back without being checked again.
			"--disable-back-forward-cache",
			// Nothing is saved in a profile that is deleted: do not ask for the keyring of the user,
			// which on macOS would stop every request until an answer.
			"--password-store=basic",
			"--use-mock-keychain",
			// The second one makes Chromium cancel ordinary requests while navigations are checked.
			"--disable-features=Translate,AvoidCorsURLLoaderRestartOnRedirect",
		]
		.map(OsString::from),
	);
	if !gpu.features.is_empty() {
		args.push(format!("--enable-features={}", gpu.features).into());
	}
	args.extend(gpu.args.iter().map(OsString::from));
	args
}

/// A folder that only this user can read, deleted with the window. A lock beside it says that it is used.
struct Profile {
	folder: PathBuf,
	lock: Option<File>,
}

impl Profile {
	fn create(system: &System) -> Result<Self, Failure> {
		let failed = |error: io::Error| {
			Failure::new(
				Code::BrowserStart,
				format!(
					"The profile of the window could not be created: {}.",
					error.kind()
				),
			)
		};
		let parent = profiles(system).ok_or_else(|| {
			Failure::new(
				Code::BrowserStart,
				"The data folder of this user is unknown.",
			)
		})?;
		fs::create_dir_all(&parent).map_err(failed)?;
		let _turn = turn(&parent).map_err(failed)?;
		clean(&parent);
		let folder = tempfile::Builder::new()
			.prefix("profile-")
			.tempdir_in(&parent)
			.map_err(failed)?
			.keep();
		let lock = File::create(folder.with_extension("lock")).map_err(failed)?;
		lock.lock().map_err(failed)?;
		Ok(Self {
			folder,
			lock: Some(lock),
		})
	}
}

impl Drop for Profile {
	fn drop(&mut self) {
		// The last processes of the browser may still be writing.
		for _ in 0..20 {
			if fs::remove_dir_all(&self.folder).is_ok() || !self.folder.exists() {
				break;
			}
			std::thread::sleep(Duration::from_millis(100));
		}
		self.lock = None;
		if !self.folder.exists() {
			let _ = fs::remove_file(self.folder.with_extension("lock"));
		}
	}
}

fn profiles(system: &System) -> Option<PathBuf> {
	Some(
		system
			.data_folder()?
			.join("gripforge")
			.join("studio-window"),
	)
}

/// Deletes the profiles of windows that ended without doing it: a power cut, a forced stop. The history
/// of such a profile may still hold an address, with its token.
pub fn clean_forgotten(system: &System) {
	if let Some(parent) = profiles(system)
		&& parent.is_dir()
		&& let Ok(_turn) = turn(&parent)
	{
		clean(&parent);
	}
}

/// One program at a time creates or cleans: a profile is there a moment before its lock is held.
fn turn(parent: &Path) -> io::Result<File> {
	let file = OpenOptions::new()
		.create(true)
		.truncate(false)
		.write(true)
		.open(parent.with_extension("lock"))?;
	file.lock()?;
	Ok(file)
}

fn clean(parent: &Path) {
	for entry in fs::read_dir(parent).into_iter().flatten().flatten() {
		let lock = entry.path();
		if lock
			.extension()
			.is_some_and(|extension| extension == "lock")
			&& let Ok(file) = OpenOptions::new().write(true).open(&lock)
			&& file.try_lock().is_ok()
		{
			let folder = lock.with_extension("");
			if fs::remove_dir_all(&folder).is_ok() || !folder.exists() {
				drop(file);
				let _ = fs::remove_file(&lock);
			}
		}
	}
}

/// The browser that runs. Dropping it stops it.
pub struct Running {
	child: Child,
	errors: Option<JoinHandle<String>>,
	profile: Profile,
	#[cfg(windows)]
	job: Option<windows::Job>,
}

impl Running {
	pub fn start(
		system: &System,
		browser: &Browser,
		size: (u32, u32),
		gpu: &GpuPlan,
	) -> Result<(Self, DevTools), Failure> {
		let profile = Profile::create(system)?;
		let failed = |error: io::Error| {
			Failure::new(
				Code::BrowserStart,
				format!("The browser could not be started: {}.", error.kind()),
			)
		};
		let mut command = Command::new(&browser.path);
		command
			.args(arguments(&profile.folder, size, gpu))
			.stdin(Stdio::null())
			.stdout(Stdio::null())
			.stderr(Stdio::piped());
		// Secrets that are not for the browser.
		for name in [address::HEADERS, "GRIPFORGE_API_KEY"] {
			command.env_remove(name);
		}
		for name in &gpu.unset {
			command.env_remove(name);
		}
		command.envs(gpu.vars.iter().map(|(name, value)| (name, value)));

		let (browser_reader, writer) = pipe().map_err(failed)?;
		let (reader, browser_writer) = pipe().map_err(failed)?;
		#[cfg(unix)]
		{
			use command_fds::{CommandFdExt, FdMapping};
			use std::os::unix::process::CommandExt;
			// Chromium reads its orders on 3 and answers on 4. Its own group: the keys typed in a
			// terminal reach this program only, which then closes the window properly.
			command
				.arg("--remote-debugging-pipe")
				.process_group(0)
				.fd_mappings(vec![
					FdMapping {
						parent_fd: browser_reader.into(),
						child_fd: 3,
					},
					FdMapping {
						parent_fd: browser_writer.into(),
						child_fd: 4,
					},
				])
				.map_err(|_| failed(io::ErrorKind::InvalidInput.into()))?;
		}
		#[cfg(windows)]
		command
			.arg("--remote-debugging-pipe")
			.arg(windows::share(&browser_reader, &browser_writer).map_err(failed)?);

		let mut child = command.spawn().map_err(failed)?;
		// Closes our copies of the ends of the browser: otherwise its end would never be noticed.
		drop(command);
		#[cfg(windows)]
		drop((browser_reader, browser_writer));
		#[cfg(windows)]
		let job = match windows::Job::hold(&child) {
			Ok(job) => job,
			Err(error) => {
				let _ = child.kill();
				return Err(failed(error));
			}
		};
		let errors = child
			.stderr
			.take()
			.map(|stderr| std::thread::spawn(move || tail(stderr)));
		let running = Self {
			child,
			errors,
			profile,
			#[cfg(windows)]
			job: Some(job),
		};
		Ok((running, DevTools::new(reader, writer)))
	}

	pub fn profile(&self) -> &Path {
		&self.profile.folder
	}

	pub fn process(&self) -> u32 {
		self.child.id()
	}

	/// Waits for the browser to end by itself, for a short time.
	pub fn wait(&mut self) -> Option<ExitStatus> {
		let end = Instant::now() + GRACE;
		while Instant::now() < end {
			match self.child.try_wait() {
				Ok(Some(status)) => return Some(status),
				Ok(None) => std::thread::sleep(Duration::from_millis(20)),
				Err(_) => return None,
			}
		}
		None
	}

	/// Why it did not start. What the browser wrote is only recognised, never repeated.
	pub fn explain(&mut self) -> Failure {
		self.stop();
		let text = self
			.errors
			.take()
			.and_then(|thread| thread.join().ok())
			.unwrap_or_default();
		let (code, message) = if text.contains("No usable sandbox") {
			(
				Code::BrowserUnusable,
				"This system refuses the sandbox of the browser.",
			)
		} else if text.contains("Missing X server") || text.contains("cannot open display") {
			(
				Code::DisplayMissing,
				"The browser found no graphical session.",
			)
		} else if text.contains("error while loading shared libraries") {
			(
				Code::BrowserUnusable,
				"Libraries of the browser are missing.",
			)
		} else {
			(
				Code::BrowserStart,
				"The browser stopped, or showed nothing.",
			)
		};
		Failure::new(code, message)
	}

	fn stop(&mut self) {
		if matches!(self.child.try_wait(), Ok(Some(_))) {
			return;
		}
		#[cfg(unix)]
		if let Some(group) = i32::try_from(self.child.id())
			.ok()
			.and_then(rustix::process::Pid::from_raw)
		{
			let _ = rustix::process::kill_process_group(group, rustix::process::Signal::KILL);
		}
		#[cfg(windows)]
		drop(self.job.take());
		let _ = self.child.kill();
		let _ = self.child.wait();
	}
}

impl Drop for Running {
	fn drop(&mut self) {
		self.stop();
	}
}

/// Reads until the end, so that the browser never waits, and keeps the last part.
fn tail(mut stderr: impl Read) -> String {
	const KEPT: usize = 16 * 1024;
	let mut kept = Vec::new();
	let mut buffer = [0; 4096];
	while let Ok(count) = stderr.read(&mut buffer)
		&& count > 0
	{
		kept.extend_from_slice(&buffer[..count]);
		if kept.len() > 2 * KEPT {
			kept.drain(..kept.len() - KEPT);
		}
	}
	String::from_utf8_lossy(&kept).into_owned()
}

#[cfg(windows)]
mod windows {
	use std::io::{self, PipeReader, PipeWriter};
	use std::os::windows::io::{AsRawHandle, FromRawHandle, OwnedHandle, RawHandle};
	use std::process::Child;
	use windows_sys::Win32::Foundation::{HANDLE_FLAG_INHERIT, SetHandleInformation};
	use windows_sys::Win32::System::JobObjects::{
		AssignProcessToJobObject, CreateJobObjectW, JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
		JOBOBJECT_EXTENDED_LIMIT_INFORMATION, JobObjectExtendedLimitInformation,
		SetInformationJobObject,
	};

	/// The browser receives the numbers of the two handles, in place of 3 and 4.
	pub fn share(reader: &PipeReader, writer: &PipeWriter) -> io::Result<String> {
		let number = |handle: RawHandle| {
			// SAFETY: the handle belongs to a pipe that is open during the call.
			let done =
				unsafe { SetHandleInformation(handle, HANDLE_FLAG_INHERIT, HANDLE_FLAG_INHERIT) };
			if done == 0 {
				Err(io::Error::last_os_error())
			} else {
				Ok(handle as usize as u32)
			}
		};
		let (reader, writer) = (
			number(reader.as_raw_handle())?,
			number(writer.as_raw_handle())?,
		);
		Ok(format!("--remote-debugging-io-pipes={reader},{writer}"))
	}

	/// Windows ends every process of the job when its last handle is closed, so when this program ends.
	pub struct Job(#[expect(dead_code, reason = "held until it is dropped")] OwnedHandle);

	impl Job {
		pub fn hold(child: &Child) -> io::Result<Self> {
			let check = |done: i32| {
				if done == 0 {
					Err(io::Error::last_os_error())
				} else {
					Ok(())
				}
			};
			// SAFETY: both arguments may be null; the handle is checked, then owned once.
			let job = unsafe {
				let handle = CreateJobObjectW(std::ptr::null(), std::ptr::null());
				if handle.is_null() {
					return Err(io::Error::last_os_error());
				}
				OwnedHandle::from_raw_handle(handle)
			};
			let mut limits = JOBOBJECT_EXTENDED_LIMIT_INFORMATION::default();
			limits.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
			// SAFETY: the structure is the one of this kind of information, and its size is given.
			check(unsafe {
				SetInformationJobObject(
					job.as_raw_handle(),
					JobObjectExtendedLimitInformation,
					(&raw const limits).cast(),
					size_of_val(&limits) as u32,
				)
			})?;
			// SAFETY: both handles are open during the call.
			check(unsafe { AssignProcessToJobObject(job.as_raw_handle(), child.as_raw_handle()) })?;
			Ok(Self(job))
		}
	}
}

#[cfg(test)]
mod tests {
	use super::*;
	use crate::display::{Display, XServer};
	use crate::gpu::{Card, Cards, GpuRequest};

	#[test]
	fn the_browser_keeps_its_protections() {
		let card = |vendor, driver: &str, boot| Card {
			address: String::new(),
			vendor,
			device: 1,
			driver: Some(driver.into()),
			boot,
		};
		let cards = Cards {
			supported: true,
			list: vec![card(0x8086, "i915", true), card(0x10de, "nvidia", false)],
			nvidia_driver: Some("595.1".into()),
		};
		let display = Display {
			kind: None,
			x11: XServer::Local,
			reason: String::new(),
		};
		for (request, applied, exception) in [
			(GpuRequest::Default, "default", None),
			(GpuRequest::Integrated, "integrated", None),
			// WebGPU is not there without it on this card. The only option that lifts checks.
			(GpuRequest::Nvidia, "nvidia", Some("--enable-unsafe-webgpu")),
			(GpuRequest::Auto, "default", None),
		] {
			let gpu = cards.plan(request, &display).unwrap();
			assert_eq!(gpu.applied, applied);
			let args = arguments(Path::new("profile"), (800, 600), &gpu);
			let args: Vec<_> = args.iter().map(|arg| arg.to_str().unwrap()).collect();
			assert!(args.contains(&"--user-data-dir=profile"));
			assert!(args.contains(&"--window-size=800,600"));
			assert_eq!(
				exception.is_some(),
				args.contains(&"--enable-unsafe-webgpu")
			);
			for forbidden in [
				"sandbox",
				"remote-debugging-port",
				"https:",
				"http:",
				"unsafe",
				"automation",
				"disable-web-security",
				"ignore-certificate",
			] {
				assert!(
					!args
						.iter()
						.any(|arg| arg.contains(forbidden) && Some(*arg) != exception),
					"{applied}: {forbidden}"
				);
			}
		}
	}

	#[test]
	fn a_forgotten_profile_is_deleted_and_a_used_one_is_kept() {
		let home = tempfile::tempdir().unwrap();
		let path = home.path().to_str().unwrap();
		let vars = [("HOME", path), ("LOCALAPPDATA", path)];
		let system = System::simulated(home.path(), &vars);
		let first = Profile::create(&system).unwrap();
		let forgotten = first.folder.with_file_name("profile-forgotten");
		fs::create_dir(&forgotten).unwrap();
		fs::write(forgotten.join("file"), "x").unwrap();
		File::create(forgotten.with_extension("lock")).unwrap();
		let second = Profile::create(&system).unwrap();
		assert!(!forgotten.exists() && first.folder.exists() && second.folder.exists());
		let parent = first.folder.parent().unwrap().to_path_buf();
		drop((first, second));
		assert_eq!(fs::read_dir(parent).unwrap().count(), 0);
	}

	/// Each one cleans before it creates: none may take a profile that has just appeared for a forgotten one.
	#[test]
	fn windows_opened_together_keep_their_profiles() {
		let home = tempfile::tempdir().unwrap();
		let path = home.path().to_str().unwrap();
		let vars = [("HOME", path), ("LOCALAPPDATA", path)];
		std::thread::scope(|scope| {
			for _ in 0..8 {
				scope.spawn(|| {
					let system = System::simulated(home.path(), &vars);
					for _ in 0..40 {
						let profile = Profile::create(&system).unwrap();
						clean_forgotten(&system);
						assert!(profile.folder.exists());
						assert!(profile.folder.with_extension("lock").exists());
					}
				});
			}
		});
	}
}
