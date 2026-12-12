// Site-wide constants. Source for the compiler is private; releases are
// published on this public repo. Bump GARY_VERSION when a release ships and
// the download links below resolve automatically.

export const GITHUB_URL = "https://github.com/cyberman33/gary-lang-site";

export const GARY_VERSION = "1.0.0";

// Kept in sync with gary-lang's tests/integration.rs (141 #[test]s).
export const TEST_COUNT = 141;

export const COPYRIGHT_YEAR = 2026;

// Deployment origin (GitHub Pages, no custom domain).
export const SITE_URL = "https://cyberman33.github.io";
export const BASE_PATH = "/gary-lang-site";
export const SITE_ORIGIN = `${SITE_URL}${BASE_PATH}`;

// Assets attached to the latest release (see .github/workflows/release.yml
// in the private source repo). Links resolve against GARY_VERSION.
export const RELEASE_TAG = `v${GARY_VERSION}`;
export const RELEASE_URL = `${GITHUB_URL}/releases/tag/${RELEASE_TAG}`;
export const RELEASE_ASSETS: { file: string; label: string; note: string }[] = [
  {
    file: "gary-windows-x86_64.exe",
    label: "Windows x64",
    note: "JIT runs out of the box; for the --release C pipeline add a MinGW-w64 gcc (e.g. WinLibs) to PATH",
  },
  {
    file: "gary-linux-x86_64-musl",
    label: "Linux x64 (static)",
    note: "musl static — runs on any distro",
  },
  {
    file: "gary-linux-x86_64",
    label: "Linux x64 (glibc)",
    note: "Mint 21+ / Debian 12+",
  },
  {
    file: "gary-linux-x86_64-bundle.tar.gz",
    label: "Linux bundle",
    note: "gary + self-hosted garyc so --release works out of the box",
  },
  {
    file: "SHA256SUMS.txt",
    label: "SHA-256 checksums",
    note: "verify your download",
  },
];
export const releaseAssetUrl = (file: string) =>
  `${GITHUB_URL}/releases/download/${RELEASE_TAG}/${file}`;
