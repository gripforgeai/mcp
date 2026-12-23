//! The browser that the program may download: `browsers.json`, compiled into the program.

use crate::report::{Code, Failure};
use serde::Deserialize;
use std::collections::BTreeMap;

#[derive(Clone, Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Manifest {
	pub schema: String,
	pub name: String,
	pub version: String,
	pub terms: String,
	pub platforms: BTreeMap<String, Archive>,
}

#[derive(Clone, Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Archive {
	pub url: String,
	/// Path of the program in the archive.
	pub executable: String,
	pub size: u64,
	pub unpacked_size: u64,
	/// None: nobody recorded it yet, so the download is refused.
	pub sha256: Option<String>,
}

impl Manifest {
	pub fn embedded() -> Self {
		serde_json::from_str(include_str!("../browsers.json")).expect("checked by a test")
	}

	pub fn archive(&self) -> Result<(&str, &Archive), Failure> {
		platform()
			.and_then(|name| self.platforms.get_key_value(name))
			.map(|(name, archive)| (name.as_str(), archive))
			.ok_or_else(|| {
				Failure::new(
					Code::Unsupported,
					format!("{} has no version for this system.", self.name),
				)
			})
	}
}

/// The name of this system in the archives.
pub fn platform() -> Option<&'static str> {
	match (std::env::consts::OS, std::env::consts::ARCH) {
		("linux", "x86_64") => Some("linux64"),
		("linux", "aarch64") => Some("linux-arm64"),
		("macos", "aarch64") => Some("mac-arm64"),
		("macos", "x86_64") => Some("mac-x64"),
		("windows", "x86") => Some("win32"),
		("windows", "x86_64") => Some("win64"),
		_ => None,
	}
}

#[cfg(test)]
mod tests {
	use super::*;

	#[test]
	fn the_embedded_manifest_only_leads_to_its_maker() {
		let manifest = Manifest::embedded();
		assert_eq!(manifest.schema, "gripforge.browser-manifest/1");
		assert_eq!(manifest.platforms.len(), 6);
		for (name, archive) in &manifest.platforms {
			let expected = format!(
				"https://storage.googleapis.com/chrome-for-testing-public/{}/{name}/chrome-{name}.zip",
				manifest.version
			);
			assert_eq!(archive.url, expected);
			assert!(archive.executable.starts_with(&format!("chrome-{name}/")));
			assert!(archive.size > 100_000_000 && archive.unpacked_size > archive.size);
			if let Some(sha256) = &archive.sha256 {
				assert!(
					sha256.len() == 64 && sha256.bytes().all(|b| b"0123456789abcdef".contains(&b))
				);
			}
		}
	}
}
