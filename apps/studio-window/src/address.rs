//! The address to open, and the origins the window may show.
//! An address holds a token: it is never printed, not even by `{:?}`.

use crate::report::{Code, Failure};
use std::fmt;
use std::io::BufRead;
use std::path::Path;
use url::{Host, Origin, Url};

pub const EMBED_ORIGIN: &str = "https://embed.gripforge.ai";
const LONGEST: u64 = 16 * 1024;

pub struct Address(Url);

impl Address {
	/// To be given to the browser, and to nothing else.
	pub fn secret(&self) -> &str {
		self.0.as_str()
	}
}

impl fmt::Debug for Address {
	fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
		write!(f, "Address({})", self.0.origin().ascii_serialization())
	}
}

/// The origins admitted in the window: pages, frames and saved files.
pub struct Origins(Vec<Origin>);

impl Origins {
	/// `local` are origins of this computer that the caller admits, to develop a page.
	pub fn new(local: &[String]) -> Result<Self, Failure> {
		let mut origins = vec![parse(EMBED_ORIGIN).expect("a valid constant").origin()];
		for value in local {
			let url = parse(value).filter(is_local_origin).ok_or_else(|| {
				Failure::new(
					Code::Usage,
					"--allow-local-origin takes the origin of a server of this computer, such as http://localhost:3000",
				)
			})?;
			origins.push(url.origin());
		}
		Ok(Self(origins))
	}

	pub fn admit(&self, url: &str) -> bool {
		// The origin of a "blob:" address is the one of the page that made it.
		Url::parse(url).is_ok_and(|url| {
			matches!(url.scheme(), "https" | "http" | "blob") && self.0.contains(&url.origin())
		})
	}

	pub fn address(&self, text: &str) -> Result<Address, Failure> {
		let url = parse(text.trim())
			.ok_or_else(|| Failure::new(Code::AddressInvalid, "This is not a web address."))?;
		if !url.username().is_empty() || url.password().is_some() {
			return Err(Failure::new(
				Code::AddressInvalid,
				"The address holds a user name.",
			));
		}
		if !self.admit(url.as_str()) {
			return Err(Failure::new(
				Code::AddressRefused,
				format!("{} is not admitted.", origin_name(url.as_str())),
			));
		}
		Ok(Address(url))
	}
}

fn parse(text: &str) -> Option<Url> {
	Url::parse(text)
		.ok()
		.filter(|url| matches!(url.scheme(), "https" | "http") && url.has_host())
}

fn is_local_origin(url: &Url) -> bool {
	let local = match url.host() {
		Some(Host::Domain(name)) => name == "localhost",
		Some(Host::Ipv4(ip)) => ip.is_loopback(),
		Some(Host::Ipv6(ip)) => ip.is_loopback(),
		None => false,
	};
	local
		&& url.username().is_empty()
		&& url.password().is_none()
		&& url.path() == "/"
		&& url.query().is_none()
		&& url.fragment().is_none()
}

/// What may be said of any address: its origin, or its scheme when it has none.
pub fn origin_name(url: &str) -> String {
	match Url::parse(url) {
		Ok(url) if url.origin().is_tuple() => url.origin().ascii_serialization(),
		Ok(url) => format!("{}:", url.scheme()),
		Err(_) => "unknown".to_string(),
	}
}

pub fn read_line(input: impl BufRead) -> Result<String, Failure> {
	let mut line = String::new();
	input
		.take(LONGEST)
		.read_line(&mut line)
		.map_err(|_| Failure::new(Code::AddressInvalid, "The address could not be read."))?;
	Ok(line)
}

/// A file that only this user can read. Rights are checked on the open file, not on its name.
#[cfg(unix)]
pub fn read_file(path: &Path) -> Result<String, Failure> {
	use std::os::unix::fs::MetadataExt;
	let unsafe_file = |message| Failure::new(Code::AddressFile, message);
	let file = std::fs::File::open(path)
		.map_err(|_| unsafe_file("The file of the address could not be opened."))?;
	let facts = file
		.metadata()
		.map_err(|_| unsafe_file("The file of the address could not be read."))?;
	if !facts.is_file()
		|| facts.uid() != rustix::process::geteuid().as_raw()
		|| facts.mode() & 0o077 != 0
	{
		return Err(unsafe_file(
			"The file of the address is readable by others, or is not yours.",
		));
	}
	read_line(std::io::BufReader::new(file))
}

#[cfg(not(unix))]
pub fn read_file(_: &Path) -> Result<String, Failure> {
	Err(Failure::new(
		Code::AddressFile,
		"The rights of a file are not checked on this system: use the standard input.",
	))
}

#[cfg(test)]
mod tests {
	use super::*;

	const LOOPBACK: &str = concat!("http:", "//[::1]:80");

	fn code(result: Result<Address, Failure>) -> Code {
		result.expect_err("should be refused").code
	}

	#[test]
	fn only_the_exact_origin_is_admitted() {
		let origins = Origins::new(&[]).unwrap();
		assert!(
			origins
				.address("https://embed.gripforge.ai/embed/studio/1/?token=x\n")
				.is_ok()
		);
		for refused in [
			"http://embed.gripforge.ai/",
			"https://embed.gripforge.ai:8443/",
			"https://media.gripforge.ai/",
			"https://gripforge.ai/",
			"http://localhost:3000/",
			"http://127.0.0.1/",
		] {
			assert_eq!(
				code(origins.address(refused)),
				Code::AddressRefused,
				"{refused}"
			);
		}
		for invalid in ["", "embed", "javascript:alert(1)", "data:text/html,x"] {
			assert_eq!(
				code(origins.address(invalid)),
				Code::AddressInvalid,
				"{invalid}"
			);
		}
		let with_user = concat!("https:", "//user", "@", "embed.gripforge.ai/");
		assert_eq!(code(origins.address(with_user)), Code::AddressInvalid);
	}

	#[test]
	fn an_origin_can_only_be_added_for_this_computer() {
		for local in ["http://localhost:3000", "https://127.0.0.1:8443/", LOOPBACK] {
			assert!(Origins::new(&[local.to_string()]).is_ok(), "{local}");
		}
		for other in [
			"https://gripforge.ai",
			"http://192.0.2.1",
			"http://localhost/path",
			"localhost:3000",
			"*",
		] {
			assert!(Origins::new(&[other.to_string()]).is_err(), "{other}");
		}
		let origins = Origins::new(&["http://localhost:3000".to_string()]).unwrap();
		assert!(origins.admit("http://localhost:3000/page"));
		assert!(origins.admit("blob:http://localhost:3000/0-1"));
		assert!(!origins.admit("http://localhost:3001/page"));
		assert!(!origins.admit("blob:http://localhost:3001/0-1"));
		assert!(!origins.admit("about:blank"));
		assert!(!origins.admit("file:localhost"));
	}

	#[test]
	fn nothing_repeats_the_token() {
		let origins = Origins::new(&[]).unwrap();
		let address = origins
			.address("https://embed.gripforge.ai/a?token=SECRET")
			.unwrap();
		assert!(!format!("{address:?}").contains("SECRET"));
		for refused in [
			"https://gripforge.ai/SECRET?a=SECRET#SECRET",
			"SECRET",
			"data:SECRET",
		] {
			let failure = origins.address(refused).unwrap_err();
			assert!(
				!failure.to_json().to_string().contains("SECRET"),
				"{refused}"
			);
		}
		assert_eq!(origin_name("mailto:SECRET"), "mailto:");
	}

	#[cfg(unix)]
	#[test]
	fn the_file_must_be_private() {
		use std::os::unix::fs::PermissionsExt;
		let file = tempfile::NamedTempFile::new().unwrap();
		std::fs::write(file.path(), "https://embed.gripforge.ai/\nrest").unwrap();
		assert_eq!(
			read_file(file.path()).unwrap().trim(),
			"https://embed.gripforge.ai/"
		);
		for mode in [0o640, 0o604, 0o660] {
			std::fs::set_permissions(file.path(), std::fs::Permissions::from_mode(mode)).unwrap();
			assert_eq!(read_file(file.path()).unwrap_err().code, Code::AddressFile);
		}
		assert!(read_file(Path::new(".")).is_err());
	}
}
