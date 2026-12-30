//! The address to open, and the origins the window may show.
//! An address holds a token: it is never printed, not even by `{:?}`.

use crate::report::{Code, Failure};
use serde_json::{Value, json};
use std::fmt;
use std::io::BufRead;
use std::path::Path;
use url::{Host, Origin, Url};

pub const EMBED_ORIGIN: &str = "https://embed.gripforge.ai";
/// The headers of `Access`. A variable: other users of the computer can read the arguments.
pub const HEADERS: &str = "GRIPFORGE_STUDIO_HEADERS";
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
	/// `local` are origins of this computer that the caller admits, to develop a page. `other` is the one of another
	/// server, that the user chose.
	pub fn new(local: &[String], other: Option<&str>) -> Result<Self, Failure> {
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
		origins.extend(other.map(other_origin).transpose()?);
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
	is_local(url) && is_origin(url)
}

/// Whether it never leaves this computer. A browser knows it of every name that ends with `.localhost`, without asking
/// anyone.
fn is_local(url: &Url) -> bool {
	match url.host() {
		Some(Host::Domain(name)) => name == "localhost" || name.ends_with(".localhost"),
		Some(Host::Ipv4(ip)) => ip.is_loopback(),
		Some(Host::Ipv6(ip)) => ip.is_loopback(),
		None => false,
	}
}

fn other_origin(text: &str) -> Result<Origin, Failure> {
	parse(text)
		.filter(|url| is_origin(url) && (url.scheme() == "https" || is_local(url)))
		.map(|url| url.origin())
		.ok_or_else(|| {
			Failure::new(
				Code::Usage,
				"--allow-origin takes an origin over HTTPS, without anything after the name.",
			)
		})
}

fn is_origin(url: &Url) -> bool {
	url.username().is_empty()
		&& url.password().is_none()
		&& url.path() == "/"
		&& url.query().is_none()
		&& url.fragment().is_none()
}

/// What a protected server asks for before it answers. The values are secrets: they are never printed, and only go to
/// that origin.
pub struct Access {
	origin: Origin,
	headers: Vec<(String, String)>,
}

impl Access {
	/// `text` holds one `Name: value` per line.
	pub fn new(origin: Option<&str>, text: Option<&str>) -> Result<Option<Self>, Failure> {
		let Some(text) = text.filter(|text| !text.trim().is_empty()) else {
			return Ok(None);
		};
		let wrong = |message: String| Failure::new(Code::Usage, message);
		let origin = origin
			.ok_or_else(|| {
				wrong(format!(
					"{HEADERS} needs --allow-origin, which says where they go."
				))
			})
			.and_then(other_origin)?;
		let headers = text
			.lines()
			.filter(|line| !line.trim().is_empty())
			.map(header)
			.collect::<Option<Vec<_>>>()
			.ok_or_else(|| {
				wrong(format!(
					"{HEADERS} holds one \"Name: value\" per line, and none of the headers that a browser writes itself."
				))
			})?;
		Ok(Some(Self { origin, headers }))
	}

	/// The addresses of that origin, as the browser takes them.
	pub fn pattern(&self) -> String {
		format!("{}/*", self.origin.ascii_serialization())
	}

	/// The headers of a request, ours included. None when it goes elsewhere.
	pub fn complete(&self, url: &str, headers: &Value) -> Option<Value> {
		if !Url::parse(url).is_ok_and(|url| url.origin() == self.origin) {
			return None;
		}
		let is_ours = |name: &str| {
			self.headers
				.iter()
				.any(|(own, _)| own.eq_ignore_ascii_case(name))
		};
		let own = self
			.headers
			.iter()
			.map(|(name, value)| json!({ "name": name, "value": value }));
		let others = headers
			.as_object()
			.into_iter()
			.flatten()
			.filter(|(name, _)| !is_ours(name))
			.map(|(name, value)| json!({ "name": name, "value": value }));
		Some(others.chain(own).collect())
	}
}

fn header(line: &str) -> Option<(String, String)> {
	const OF_THE_BROWSER: [&str; 9] = [
		"connection",
		"content-length",
		"cookie",
		"host",
		"origin",
		"referer",
		"te",
		"transfer-encoding",
		"upgrade",
	];
	let (name, value) = line.split_once(':')?;
	let (name, value) = (name.trim(), value.trim());
	let is_name = !name.is_empty()
		&& name
			.chars()
			.all(|c| c.is_ascii_alphanumeric() || "-_.".contains(c));
	let lower = name.to_ascii_lowercase();
	let is_ours = !OF_THE_BROWSER.contains(&lower.as_str())
		&& !lower.starts_with("sec-")
		&& !lower.starts_with("proxy-");
	let is_value = !value.is_empty() && value.chars().all(|c| c == ' ' || c.is_ascii_graphic());
	(is_name && is_ours && is_value).then(|| (name.to_string(), value.to_string()))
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

	const LOOPBACK: &str = "http://[::1]:80";

	fn code(result: Result<Address, Failure>) -> Code {
		result.expect_err("should be refused").code
	}

	#[test]
	fn only_the_exact_origin_is_admitted() {
		let origins = Origins::new(&[], None).unwrap();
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
		let with_user = "https://user@embed.gripforge.ai/";
		assert_eq!(code(origins.address(with_user)), Code::AddressInvalid);
	}

	#[test]
	fn an_origin_can_only_be_added_for_this_computer() {
		for local in [
			"http://localhost:3000",
			"http://embed.localhost:3000",
			"https://127.0.0.1:8443/",
			LOOPBACK,
		] {
			assert!(Origins::new(&[local.to_string()], None).is_ok(), "{local}");
		}
		for other in [
			"https://gripforge.ai",
			"http://192.0.2.1",
			"http://localhost.example.com",
			"http://localhost/path",
			"localhost:3000",
			"*",
		] {
			assert!(Origins::new(&[other.to_string()], None).is_err(), "{other}");
		}
		let origins = Origins::new(&["http://localhost:3000".to_string()], None).unwrap();
		assert!(origins.admit("http://localhost:3000/page"));
		assert!(origins.admit("blob:http://localhost:3000/0-1"));
		assert!(!origins.admit("http://localhost:3001/page"));
		assert!(!origins.admit("blob:http://localhost:3001/0-1"));
		assert!(!origins.admit("about:blank"));
		assert!(!origins.admit("file:localhost"));
	}

	#[test]
	fn the_user_can_name_another_server() {
		let origins = Origins::new(&[], Some("https://embed.example.com")).unwrap();
		assert!(origins.admit("https://embed.example.com/page"));
		assert!(origins.admit("https://embed.gripforge.ai/page"));
		assert!(!origins.admit("http://embed.example.com/page"));
		assert!(!origins.admit("https://example.com/page"));
		assert!(!origins.admit("https://embed.example.com:8443/page"));
		assert!(Origins::new(&[], Some("http://embed.localhost:3000")).is_ok());
		for refused in [
			"http://embed.example.com",
			"https://SECRET@embed.example.com",
			"https://embed.example.com/SECRET",
			"https://embed.example.com/?SECRET",
			"embed.example.com",
			"*",
			"",
		] {
			let failure = Origins::new(&[], Some(refused)).err().expect(refused);
			assert_eq!(failure.code, Code::Usage, "{refused}");
			assert!(!failure.to_json().to_string().contains("SECRET"));
		}
	}

	#[test]
	fn the_headers_of_access_only_go_to_that_server() {
		let origin = Some("https://embed.example.com");
		let access = Access::new(origin, Some("X-Id: 1\n\r\n X-Key : a:b c \r\n"))
			.unwrap()
			.unwrap();
		assert_eq!(access.pattern(), "https://embed.example.com/*");
		let sent = json!({ "Accept": "*/*", "x-id": "of the page" });
		assert_eq!(
			access.complete("https://embed.example.com/a", &sent),
			Some(json!([
				{ "name": "Accept", "value": "*/*" },
				{ "name": "X-Id", "value": "1" },
				{ "name": "X-Key", "value": "a:b c" },
			]))
		);
		for elsewhere in [
			"https://embed.gripforge.ai/a",
			"http://embed.example.com/a",
			"https://embed.example.com:8443/a",
			"https://example.com/embed.example.com",
			"https://embed.example.com@example.com/a",
			"blob:null/1",
		] {
			assert_eq!(access.complete(elsewhere, &sent), None, "{elsewhere}");
		}
		assert!(Access::new(origin, None).unwrap().is_none());
		assert!(Access::new(None, Some(" \n")).unwrap().is_none());
		assert!(Access::new(None, Some("X-Key: SECRET")).is_err());
		for refused in [
			"SECRET",
			": SECRET",
			"X-Key:",
			"X Key: SECRET",
			"Cookie: SECRET",
			"Host: SECRET",
			"Sec-Fetch-Site: SECRET",
			"X-Key: SECRET\u{e9}",
			"X-Key: a\nSECRET",
		] {
			let failure = Access::new(origin, Some(refused)).err().expect(refused);
			assert!(
				!failure.to_json().to_string().contains("SECRET"),
				"{refused}"
			);
		}
	}

	#[test]
	fn nothing_repeats_the_token() {
		let origins = Origins::new(&[], None).unwrap();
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
