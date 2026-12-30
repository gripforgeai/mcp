//! Which browser opens the window. Always a Chromium: never the web view of the system, whose
//! rendering differs from one computer to the next.

use crate::report::{Code, Failure};
use crate::store::Store;
use crate::system::System;
use serde_json::{Value, json};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Source {
	/// Given by `--browser-path`.
	Given,
	/// Downloaded with the agreement of the user, and shared by the GripForge programs.
	Gripforge,
	/// Google Chrome or Chromium, installed by the user.
	Installed,
}

impl Source {
	pub fn name(self) -> &'static str {
		match self {
			Self::Given => "given",
			Self::Gripforge => "gripforge",
			Self::Installed => "installed",
		}
	}
}

#[derive(Clone, Debug)]
pub struct Browser {
	pub source: Source,
	pub path: PathBuf,
	/// None when it is only known once the browser runs.
	pub version: Option<String>,
	/// Why it cannot be used.
	pub problem: Option<String>,
}

pub struct Choice {
	pub seen: Vec<Browser>,
}

impl Choice {
	/// The order is the one of preference.
	pub fn selected(&self) -> Option<&Browser> {
		self.seen.iter().find(|browser| browser.problem.is_none())
	}

	pub fn reason(&self) -> String {
		let Some(selected) = self.selected() else {
			return if self.seen.is_empty() {
				"No Chrome or Chromium was found".into()
			} else {
				"None of the browsers found can be used".into()
			};
		};
		match selected.source {
			Source::Given => "Given by --browser-path".into(),
			Source::Gripforge => "The browser shared by the GripForge programs is there".into(),
			Source::Installed if self.seen[0].source == Source::Gripforge => {
				"The shared browser cannot be used, an installed one can".into()
			}
			Source::Installed => "The shared browser is not there, an installed one is".into(),
		}
	}

	pub fn require(&self) -> Result<&Browser, Failure> {
		self.selected().ok_or_else(|| match self.seen.first() {
			None => Failure::new(Code::BrowserMissing, format!("{}.", self.reason())),
			Some(browser) => Failure::new(
				Code::BrowserUnusable,
				format!(
					"{}: {}.",
					self.reason(),
					browser.problem.as_deref().unwrap_or_default()
				),
			),
		})
	}

	pub fn to_json(&self) -> Value {
		let describe = |browser: &Browser| {
			json!({
				"source": browser.source.name(),
				"path": browser.path,
				"version": browser.version,
				"problem": browser.problem,
			})
		};
		json!({
			"selected": self.selected().map(describe),
			"reason": self.reason(),
			"seen": self.seen.iter().map(describe).collect::<Vec<_>>(),
		})
	}
}

pub fn choose(
	system: &System,
	store: Option<&Store>,
	wanted: &str,
	given: Option<&Path>,
) -> Choice {
	if let Some(path) = given {
		let problem = (!path.is_file()).then(|| "This file does not exist".to_string());
		let path = std::path::absolute(path).unwrap_or_else(|_| path.to_path_buf());
		return Choice {
			seen: vec![Browser {
				source: Source::Given,
				path,
				version: None,
				problem,
			}],
		};
	}
	let shared = store
		.and_then(|store| store.installed(wanted))
		.map(|installed| Browser {
			source: Source::Gripforge,
			version: Some(installed.version),
			problem: problem(system, &installed.executable),
			path: installed.executable,
		});
	let installed = installed(system).into_iter().map(|path| Browser {
		source: Source::Installed,
		version: version(&path),
		problem: problem(system, &path),
		path,
	});
	Choice {
		seen: shared.into_iter().chain(installed).collect(),
	}
}

/// The places where the installers of Google Chrome and Chromium put them.
fn installed(system: &System) -> Vec<PathBuf> {
	let candidates: Vec<PathBuf> = if cfg!(windows) {
		["ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"]
			.iter()
			.filter_map(|name| system.folder(name))
			.map(|folder| folder.join("Google/Chrome/Application/chrome.exe"))
			.collect()
	} else if cfg!(target_os = "macos") {
		[
			Some(system.file("Applications")),
			system.folder("HOME").map(|home| home.join("Applications")),
		]
		.into_iter()
		.flatten()
		.flat_map(|folder| {
			["Google Chrome", "Chromium"]
				.map(|name| folder.join(format!("{name}.app/Contents/MacOS/{name}")))
		})
		.collect()
	} else {
		let names = [
			"google-chrome-stable",
			"google-chrome",
			"chromium",
			"chromium-browser",
		];
		let folders: Vec<PathBuf> = system
			.var("PATH")
			.map(|path| std::env::split_paths(path).collect())
			.unwrap_or_default();
		// The program itself, not the script in front of it: a security profile names it.
		std::iter::once(system.file("opt/google/chrome/chrome"))
			.chain(
				names
					.iter()
					.flat_map(|name| folders.iter().map(move |folder| folder.join(name))),
			)
			.collect()
	};
	let mut folders = Vec::new();
	candidates
		.into_iter()
		.filter(|path| path.is_file())
		.filter(|path| {
			let real = fs::canonicalize(path).unwrap_or_else(|_| path.clone());
			let folder = real.parent().map(Path::to_path_buf);
			let is_new = !folders.contains(&folder);
			folders.push(folder);
			is_new
		})
		.collect()
}

/// Only on Linux: on Windows, `--version` opens a window.
fn version(path: &Path) -> Option<String> {
	if !cfg!(target_os = "linux") || is_snap(path) {
		return None;
	}
	let output = Command::new(path)
		.arg("--version")
		.stdin(Stdio::null())
		.output()
		.ok()?;
	let text = String::from_utf8(output.stdout).ok()?;
	text.split_whitespace()
		.find(|word| word.starts_with(|c: char| c.is_ascii_digit()))
		.map(Into::into)
}

/// What would stop this browser, as far as it can be known without starting it.
fn problem(system: &System, path: &Path) -> Option<String> {
	if !cfg!(target_os = "linux") {
		return None;
	}
	if is_snap(path) {
		return Some("A snap cannot use the private profile of the window".into());
	}
	sandbox_problem(system, path).or_else(|| missing_libraries(path))
}

/// A snap, or the script that some distributions put in its place.
fn is_snap(path: &Path) -> bool {
	let real = fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf());
	real.starts_with("/snap") || real.file_name().is_some_and(|name| name == "snap") || {
		let is_script = fs::metadata(&real).is_ok_and(|facts| facts.len() < 16 * 1024);
		is_script && fs::read_to_string(&real).is_ok_and(|text| text.contains("/snap/bin/"))
	}
}

/// Chromium isolates its pages with user namespaces, or with a helper that belongs to root. The sandbox
/// is never turned off: without either, this browser is not used. The file may not be there yet: what the
/// system allows is known before a download.
pub fn sandbox_problem(system: &System, path: &Path) -> Option<String> {
	if !cfg!(target_os = "linux") {
		return None;
	}
	#[cfg(unix)]
	{
		use std::os::unix::fs::MetadataExt;
		if rustix::process::geteuid().is_root() {
			return Some("Chromium does not run as root with its sandbox".into());
		}
		let real = fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf());
		let helper = real.with_file_name("chrome-sandbox");
		if fs::metadata(helper).is_ok_and(|facts| facts.uid() == 0 && facts.mode() & 0o4000 != 0) {
			return None;
		}
	}
	let setting = |name: &str| system.read(&format!("proc/sys/{name}"));
	if setting("user/max_user_namespaces").as_deref() == Some("0")
		|| setting("kernel/unprivileged_userns_clone").as_deref() == Some("0")
	{
		return Some("This system refuses the user namespaces that its sandbox needs".into());
	}
	let restricted =
		setting("kernel/apparmor_restrict_unprivileged_userns").as_deref() == Some("1");
	(restricted && !has_profile(system, path)).then(|| {
		"AppArmor refuses the user namespaces that its sandbox needs, and no profile allows this file"
			.into()
	})
}

fn has_profile(system: &System, path: &Path) -> bool {
	let Some(path) = path.to_str() else {
		return false;
	};
	fs::read_dir(system.file("etc/apparmor.d"))
		.into_iter()
		.flatten()
		.flatten()
		.any(|entry| {
			fs::read_to_string(entry.path())
				.is_ok_and(|text| text.contains(path) && text.contains("userns"))
		})
}

fn missing_libraries(path: &Path) -> Option<String> {
	let output = Command::new("ldd")
		.arg(path)
		.stdin(Stdio::null())
		.output()
		.ok()?;
	let listing = String::from_utf8_lossy(&output.stdout);
	let missing = missing_in(&listing);
	(!missing.is_empty()).then(|| format!("Libraries are missing: {}", missing.join(", ")))
}

fn missing_in(listing: &str) -> Vec<&str> {
	listing
		.lines()
		.filter(|line| line.contains("=> not found"))
		.filter_map(|line| line.split_whitespace().next())
		.collect()
}

#[cfg(all(test, target_os = "linux"))]
mod tests {
	use super::*;
	use std::os::unix::fs::PermissionsExt;

	struct Computer(tempfile::TempDir);

	impl Computer {
		fn new() -> Self {
			Self(tempfile::tempdir().unwrap())
		}

		/// Written by another process. Linux refuses to start a program that a process still has open for writing, and
		/// a test that starts one at the same moment hands it, for an instant, every file that is open here.
		fn file(&self, path: &str, text: &str) -> PathBuf {
			let path = self.0.path().join(path);
			fs::create_dir_all(path.parent().unwrap()).unwrap();
			let draft = self.0.path().join("draft");
			fs::write(&draft, text).unwrap();
			let copied = Command::new("cp").arg(&draft).arg(&path).status().unwrap();
			assert!(copied.success());
			fs::set_permissions(&path, fs::Permissions::from_mode(0o755)).unwrap();
			path
		}

		fn choose(&self) -> Choice {
			let path = self.0.path().join("bin");
			let shared = self.0.path().join("shared");
			let vars = [
				("PATH", path.to_str().unwrap()),
				("GRIPFORGE_BROWSERS_DIR", shared.to_str().unwrap()),
			];
			let system = System::simulated(self.0.path(), &vars);
			let store = Store::locate(&system).unwrap();
			choose(&system, Some(&store), "159.0.8100.0", None)
		}

		fn share(&self) -> PathBuf {
			let platform = crate::manifest::platform().unwrap();
			let folder = format!("shared/chrome-for-testing/159.0.8100.0/{platform}");
			let mark = json!({
				"schema": "gripforge.shared-browser/1", "name": "x", "version": "159.0.8100.0",
				"platform": platform, "executable": "chrome", "sha256": "",
			});
			self.file(&format!("{folder}/browser.json"), &mark.to_string());
			self.file(&format!("{folder}/chrome"), "#!/bin/sh\n")
		}
	}

	const CHROME: &str = "#!/bin/sh\necho Google Chrome 158.0.8127.107\n";

	#[test]
	fn nothing_installed() {
		let choice = Computer::new().choose();
		assert!(choice.selected().is_none());
		assert_eq!(choice.require().unwrap_err().code, Code::BrowserMissing);
	}

	#[test]
	fn the_shared_browser_comes_first_then_an_installed_one() {
		let computer = Computer::new();
		let chrome = computer.file("opt/google/chrome/chrome", CHROME);
		computer.file("bin/chromium", CHROME);
		let choice = computer.choose();
		assert_eq!(choice.seen.len(), 2);
		let selected = choice.selected().unwrap();
		assert_eq!(
			(selected.source, &selected.path),
			(Source::Installed, &chrome)
		);
		assert_eq!(selected.version.as_deref(), Some("158.0.8127.107"));

		let shared = computer.share();
		let choice = computer.choose();
		assert_eq!(choice.selected().unwrap().path, shared);
		assert_eq!(choice.selected().unwrap().source, Source::Gripforge);
	}

	#[test]
	fn a_browser_without_its_sandbox_is_not_used() {
		let computer = Computer::new();
		let shared = computer.share();
		let setting = "proc/sys/kernel/apparmor_restrict_unprivileged_userns";
		computer.file(setting, "1\n");
		let choice = computer.choose();
		let failure = choice.require().unwrap_err();
		assert_eq!(failure.code, Code::BrowserUnusable);
		assert!(failure.message.contains("AppArmor"), "{}", failure.message);

		let profile = format!(
			"profile x {} flags=(unconfined) {{\n userns,\n}}",
			shared.display()
		);
		computer.file("etc/apparmor.d/gripforge", &profile);
		assert!(computer.choose().selected().is_some());

		computer.file("proc/sys/user/max_user_namespaces", "0\n");
		assert!(computer.choose().selected().is_none());
	}

	#[test]
	fn a_snap_is_not_used() {
		let computer = Computer::new();
		computer.file(
			"bin/chromium-browser",
			"#!/bin/sh\nexec /snap/bin/chromium \"$@\"\n",
		);
		let choice = computer.choose();
		assert!(choice.seen[0].problem.as_deref().unwrap().contains("snap"));
	}

	#[test]
	fn a_given_browser_is_the_only_one() {
		let computer = Computer::new();
		computer.file("opt/google/chrome/chrome", CHROME);
		let system = System::simulated(computer.0.path(), &[]);
		let choice = choose(&system, None, "1", Some(Path::new("absent")));
		assert_eq!(choice.seen.len(), 1);
		assert_eq!(choice.require().unwrap_err().code, Code::BrowserUnusable);
	}

	#[test]
	fn missing_libraries_are_named() {
		let listing = "\tlibnss3.so => not found\n\tlibc.so.6 => /lib/libc.so.6 (0x1)\n";
		assert_eq!(missing_in(listing), ["libnss3.so"]);
	}
}
