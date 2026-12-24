// Site-wide constants. Source for the compiler is private; releases are
// published on this public repo. Bump GARY_VERSION when a release ships and
// the download links below resolve automatically.

export const GITHUB_URL = "https://github.com/cyberman33/gary-lang-site";

export const GARY_VERSION = "1.1.0";

// Pure-Gary test functions: selfhost suites + compiler tests + both game suites.
export const TEST_COUNT = 228;

export const COPYRIGHT_YEAR = 2026;

// Deployment origin (GitHub Pages, no custom domain).
export const SITE_URL = "https://cyberman33.github.io";
export const BASE_PATH = "/gary-lang-site";
export const SITE_ORIGIN = `${SITE_URL}${BASE_PATH}`;

// Assets attached to the latest release (see .github/workflows/release.yml
// in the private source repo). Links resolve against GARY_VERSION.
// Installer names must match packaging/build_windows_installer.ps1 outputs:
//   dist\Gary-<ver>-Setup.exe  and  dist\gary-<ver>-windows-x64.zip
export const RELEASE_TAG = `v${GARY_VERSION}`;
export const RELEASE_URL = `${GITHUB_URL}/releases/tag/${RELEASE_TAG}`;
export const releaseAssetUrl = (file: string) =>
  `${GITHUB_URL}/releases/download/${RELEASE_TAG}/${file}`;

// The recommended path: the Windows installer bundles the MinGW C compiler
// and the self-hosted garyc, sets up PATH, needs no admin rights.
export const INSTALLER_ASSETS: { file: string; label: string; note: string }[] = [
  {
    file: `Gary-${GARY_VERSION}-Setup.exe`,
    label: "Windows installer (recommended)",
    note: "bundles the MinGW C compiler + garyc, sets up PATH — no admin rights",
  },
  {
    file: `gary-${GARY_VERSION}-windows-x64.zip`,
    label: "Windows portable zip",
    note: "same toolchain without installing — unzip and run",
  },
];

// Direct binaries for scripting, CI, or Linux users (installers cover Windows).
export const RELEASE_ASSETS: { file: string; label: string; note: string }[] = [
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
    file: "gary-windows-x86_64.exe",
    label: "Windows x64 (raw binary)",
    note: "self-hosted garyc out of the box; add a gcc (e.g. MinGW-w64) on PATH for --release builds",
  },
  {
    file: "SHA256SUMS.txt",
    label: "SHA-256 checksums",
    note: "verify every download before running it",
  },
];
