//! What the program reads of the computer. Tests give another root folder and other variables.

use std::collections::HashMap;
use std::path::{Path, PathBuf};

pub struct System {
	root: PathBuf,
	vars: HashMap<String, String>,
}

impl System {
	pub fn real() -> Self {
		let vars = std::env::vars_os().filter_map(|(name, value)| {
			Some((name.into_string().ok()?, value.into_string().ok()?))
		});
		Self {
			root: PathBuf::from("/"),
			vars: vars.collect(),
		}
	}

	pub fn simulated(root: &Path, vars: &[(&str, &str)]) -> Self {
		let vars = vars
			.iter()
			.map(|(name, value)| (name.to_string(), value.to_string()));
		Self {
			root: root.to_path_buf(),
			vars: vars.collect(),
		}
	}

	/// The value of a variable. An empty one counts as absent.
	pub fn var(&self, name: &str) -> Option<&str> {
		self.vars
			.get(name)
			.map(String::as_str)
			.filter(|value| !value.is_empty())
	}

	/// The folder named by a variable. A relative path is ignored, as the XDG rules ask.
	pub fn folder(&self, name: &str) -> Option<PathBuf> {
		self.var(name)
			.map(PathBuf::from)
			.filter(|path| path.is_absolute())
	}

	/// A file of the system, written without its first slash.
	pub fn file(&self, path: &str) -> PathBuf {
		self.root.join(path)
	}

	/// The content of a small file of the system, such as those of `sys` and `proc`.
	pub fn read(&self, path: &str) -> Option<String> {
		std::fs::read_to_string(self.file(path))
			.ok()
			.map(|text| text.trim().to_string())
	}

	/// Where this user keeps the data of programs.
	pub fn data_folder(&self) -> Option<PathBuf> {
		if cfg!(windows) {
			return self.folder("LOCALAPPDATA");
		}
		let home = self.folder("HOME");
		if cfg!(target_os = "macos") {
			return Some(home?.join("Library/Application Support"));
		}
		self.folder("XDG_DATA_HOME")
			.or_else(|| Some(home?.join(".local/share")))
	}
}
