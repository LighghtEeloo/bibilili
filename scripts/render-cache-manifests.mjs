import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const REPO_OWNER = 'LighghtEeloo';
export const REPO_NAME = 'bibilili';
export const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
export const PACKAGE_DESCRIPTION = 'Local cache companion service for the Bibilili browser extension';
export const WINGET_PACKAGE_ID = 'LighghtEeloo.BibililiCache';
export const WINGET_SCHEMA_VERSION = '1.9.0';
export const WINGET_DEFAULT_LICENSE = 'Proprietary';
export const AUR_DEFAULT_LICENSE = 'custom';

export const TARGET_ARCHIVE_EXTENSIONS = Object.freeze({
  'aarch64-apple-darwin': 'tar.gz',
  'x86_64-apple-darwin': 'tar.gz',
  'x86_64-unknown-linux-musl': 'tar.gz',
  'aarch64-unknown-linux-musl': 'tar.gz',
  'x86_64-pc-windows-msvc': 'zip',
});

const REQUIRED_TARGETS = Object.freeze(Object.keys(TARGET_ARCHIVE_EXTENSIONS));
const VERSION_RE = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-[0-9A-Za-z.-]+)?$/;
const SHA256_RE = /^[0-9a-fA-F]{64}$/;
const LICENSE_RE = /^[A-Za-z0-9.+()/\- ]+$/;
const CONTROL_CHAR_RE = /[\r\n\0]/;
const YAML_UNSAFE_START_RE = /^[-?:,[\]{}#&*!|>'"%@`]/;
const YAML_KEYWORD_RE = /^(?:true|false|null|yes|no|on|off|~)$/i;
const YAML_NUMBER_RE = /^[+-]?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/;

/** Return the expected release archive filename for a version and Rust target triple. */
export function archiveFilename(version, target) {
  const ext = TARGET_ARCHIVE_EXTENSIONS[target];
  if (!ext) {
    throw new Error(`Unsupported release target: ${target}`);
  }
  return `bibilili-cache-${version}-${target}.${ext}`;
}

/** Return the GitHub Release asset download URL for a tag, version, and Rust target triple. */
export function releaseAssetUrl(tag, version, target) {
  return `${REPO_URL}/releases/download/${tag}/${archiveFilename(version, target)}`;
}

/** Validate a semantic version string such as `0.1.0` or `0.1.0-rc.1`. */
export function validateVersion(version) {
  if (typeof version !== 'string' || !VERSION_RE.test(version)) {
    throw new Error(`Invalid release version: ${String(version)}`);
  }
  return version;
}

/** Validate a cache release tag (`cache-v<version>`) and verify it matches `version`. */
export function validateTag(tag, version) {
  const validVersion = validateVersion(version);
  if (typeof tag !== 'string' || tag !== `cache-v${validVersion}`) {
    throw new Error(`Release tag "${String(tag)}" must equal "cache-v${validVersion}".`);
  }
  return tag;
}

/** Validate an optional SPDX license identifier or expression; blank values normalize to null. */
export function validateLicense(license) {
  if (license === undefined || license === null) {
    return null;
  }
  if (typeof license !== 'string') {
    throw new Error('License must be a string when provided.');
  }
  const trimmed = license.trim();
  if (!trimmed) {
    return null;
  }
  if (!LICENSE_RE.test(trimmed)) {
    throw new Error(`Invalid license identifier: ${trimmed}`);
  }
  return trimmed;
}

/** Validate a single 64-character SHA256 hex digest and normalize it to lowercase. */
export function validateSha256(digest, label = 'checksum') {
  if (typeof digest !== 'string' || !SHA256_RE.test(digest)) {
    throw new Error(`Invalid SHA256 digest for ${label}: ${String(digest)}`);
  }
  return digest.toLowerCase();
}

/** Validate that all five required target checksums are present and well-formed. */
export function validateChecksums(checksums) {
  if (!checksums || typeof checksums !== 'object') {
    throw new Error('Checksums must be an object keyed by Rust target triple.');
  }
  const normalized = {};
  for (const target of REQUIRED_TARGETS) {
    normalized[target] = validateSha256(checksums[target], target);
  }
  return normalized;
}

/** Parse `[package]` `version` and optional `license` fields from a Cargo.toml document. */
export function parseCargoPackageMetadata(tomlText) {
  if (typeof tomlText !== 'string') {
    throw new Error('Cargo.toml content must be a string.');
  }
  let section = null;
  let version = null;
  let license = null;

  for (const rawLine of tomlText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const header = /^\[([^\]]+)\]\s*(?:#.*)?$/.exec(line);
    if (header) {
      section = header[1].trim();
      continue;
    }
    if (section !== 'package') {
      continue;
    }
    const entry = /^([A-Za-z0-9_-]+)\s*=\s*(.+)$/.exec(line);
    if (!entry) {
      continue;
    }
    const [, key, rawValue] = entry;
    if (key !== 'version' && key !== 'license') {
      continue;
    }
    const parsed = parseTomlStringValue(rawValue, key);
    if (key === 'version') {
      version = parsed;
    } else {
      license = parsed;
    }
  }

  return {
    version: validateVersion(version),
    license: validateLicense(license),
  };
}

function parseTomlStringValue(rawValue, key) {
  const doubleQuoted = /^"((?:\\.|[^"\\])*)"\s*(?:#.*)?$/.exec(rawValue);
  if (doubleQuoted) {
    return doubleQuoted[1].replace(/\\(["\\])/g, '$1');
  }
  const singleQuoted = /^'([^']*)'\s*(?:#.*)?$/.exec(rawValue);
  if (singleQuoted) {
    return singleQuoted[1];
  }
  throw new Error(`Unsupported Cargo.toml value for [package].${key}`);
}

/** Parse `SHA256SUMS.txt` and return lowercase SHA256 digests keyed by all five Rust target triples. */
export function parseChecksums(text, version) {
  const validVersion = validateVersion(version);
  if (typeof text !== 'string') {
    throw new Error('Checksums content must be a string.');
  }

  const targetByFilename = new Map(
    REQUIRED_TARGETS.map((target) => [archiveFilename(validVersion, target), target]),
  );
  const found = {};

  for (const [index, rawLine] of text.split(/\r?\n/).entries()) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }
    const match = /^([0-9a-fA-F]{64})[ \t]+\*?(.+)$/.exec(line);
    if (!match) {
      throw new Error(`Malformed SHA256SUMS line ${index + 1}: ${line}`);
    }
    const digest = match[1].toLowerCase();
    const rawFile = match[2].trim();
    const slashIndex = Math.max(rawFile.lastIndexOf('/'), rawFile.lastIndexOf('\\'));
    const filename = slashIndex === -1 ? rawFile : rawFile.slice(slashIndex + 1);
    const target = targetByFilename.get(filename);
    if (!target) {
      continue;
    }
    if (found[target] && found[target] !== digest) {
      throw new Error(`Conflicting SHA256 entries for ${filename}.`);
    }
    found[target] = digest;
  }

  const missing = REQUIRED_TARGETS.filter((target) => !found[target]);
  if (missing.length > 0) {
    const names = missing.map((target) => archiveFilename(validVersion, target)).join(', ');
    throw new Error(`Missing required SHA256 checksums for: ${names}`);
  }

  return found;
}

/** Escape a string for a Ruby double-quoted literal. */
export function escapeRubyString(value) {
  if (CONTROL_CHAR_RE.test(value)) {
    throw new Error('Ruby string value must not contain control characters.');
  }
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/#/g, '\\#');
}

/** Format a YAML scalar, quoting only when needed to keep values unambiguous and safe. */
export function formatYamlScalar(value) {
  if (typeof value !== 'string' || CONTROL_CHAR_RE.test(value)) {
    throw new Error('YAML scalar value must be a single-line string.');
  }
  const needsQuotes =
    value.length === 0 ||
    value.trim() !== value ||
    YAML_UNSAFE_START_RE.test(value) ||
    YAML_KEYWORD_RE.test(value) ||
    YAML_NUMBER_RE.test(value) ||
    value.includes(': ') ||
    value.endsWith(':') ||
    value.includes(' #') ||
    value.includes('"') ||
    value.includes("'") ||
    value.includes('\\') ||
    value.includes('\t');

  if (!needsQuotes) {
    return value;
  }
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\t/g, '\\t');
  return `"${escaped}"`;
}

/** Format a bash single-quoted string literal for PKGBUILD arrays. */
export function escapeShellSingleQuoted(value) {
  if (typeof value !== 'string' || CONTROL_CHAR_RE.test(value)) {
    throw new Error('Shell string value must be a single-line string.');
  }
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function normalizeManifestInputs({ version, tag, checksums, license = null }) {
  const validVersion = validateVersion(version);
  if (typeof tag !== 'string' || tag !== `cache-v${validVersion}`) {
    throw new Error(`Release tag "${String(tag)}" must equal "cache-v${validVersion}".`);
  }
  return {
    version: validVersion,
    tag,
    checksums: validateChecksums(checksums),
    license: validateLicense(license),
  };
}

/** Render the Homebrew formula (`Formula/bibilili-cache.rb`). */
export function renderHomebrewFormula(input) {
  const {
    version: validVersion,
    tag: validTag,
    checksums: validChecksums,
    license: validLicense,
  } = normalizeManifestInputs(input);

  const lines = [
    'class BibililiCache < Formula',
    `  desc "${escapeRubyString(PACKAGE_DESCRIPTION)}"`,
    `  homepage "${escapeRubyString(REPO_URL)}"`,
    `  version "${escapeRubyString(validVersion)}"`,
  ];

  if (validLicense) {
    lines.push(`  license "${escapeRubyString(validLicense)}"`);
  }

  lines.push(
    '',
    '  depends_on "ffmpeg"',
    '  depends_on "yt-dlp"',
    '',
    '  on_macos do',
    '    on_arm do',
    `      url "${escapeRubyString(releaseAssetUrl(validTag, validVersion, 'aarch64-apple-darwin'))}"`,
    `      sha256 "${validChecksums['aarch64-apple-darwin']}"`,
    '    end',
    '    on_intel do',
    `      url "${escapeRubyString(releaseAssetUrl(validTag, validVersion, 'x86_64-apple-darwin'))}"`,
    `      sha256 "${validChecksums['x86_64-apple-darwin']}"`,
    '    end',
    '  end',
    '',
    '  on_linux do',
    '    on_arm do',
    `      url "${escapeRubyString(releaseAssetUrl(validTag, validVersion, 'aarch64-unknown-linux-musl'))}"`,
    `      sha256 "${validChecksums['aarch64-unknown-linux-musl']}"`,
    '    end',
    '    on_intel do',
    `      url "${escapeRubyString(releaseAssetUrl(validTag, validVersion, 'x86_64-unknown-linux-musl'))}"`,
    `      sha256 "${validChecksums['x86_64-unknown-linux-musl']}"`,
    '    end',
    '  end',
    '',
    '  def install',
    '    bin.install "bibilili-cache"',
    '  end',
    '',
    '  service do',
    '    run [opt_bin/"bibilili-cache", "serve"]',
    '    keep_alive true',
    '    environment_variables PATH: std_service_path_env',
    '    log_path var/"log/bibilili-cache.log"',
    '    error_log_path var/"log/bibilili-cache.err.log"',
    '  end',
    '',
    '  def caveats',
    '    <<~EOS',
    '      To start bibilili-cache now and restart at login:',
    '        brew services start bibilili-cache',
    '',
    '      To print the pairing token for the Bibilili browser extension:',
    '        bibilili-cache token',
    '    EOS',
    '  end',
    '',
    '  test do',
    '    assert_match version.to_s, shell_output("#{bin}/bibilili-cache --help")',
    '  end',
    'end',
    '',
  );

  return lines.join('\n');
}

/** Render the Winget 1.9.0 multi-file manifest set for `LighghtEeloo.BibililiCache`. */
export function renderWingetManifests(input) {
  const {
    version: validVersion,
    tag: validTag,
    checksums: validChecksums,
    license: explicitLicense,
  } = normalizeManifestInputs(input);
  const validLicense = explicitLicense ?? WINGET_DEFAULT_LICENSE;

  const windowsUrl = releaseAssetUrl(validTag, validVersion, 'x86_64-pc-windows-msvc');
  const windowsSha256Upper = validChecksums['x86_64-pc-windows-msvc'].toUpperCase();
  const baseDir = `manifests/l/${REPO_OWNER}/BibililiCache/${validVersion}`;

  const versionManifest = [
    `# yaml-language-server: $schema=https://aka.ms/winget-manifest.version.${WINGET_SCHEMA_VERSION}.schema.json`,
    '',
    `PackageIdentifier: ${WINGET_PACKAGE_ID}`,
    `PackageVersion: ${formatYamlScalar(validVersion)}`,
    'DefaultLocale: en-US',
    'ManifestType: version',
    `ManifestVersion: ${WINGET_SCHEMA_VERSION}`,
    '',
  ].join('\n');

  const installerManifest = [
    `# yaml-language-server: $schema=https://aka.ms/winget-manifest.installer.${WINGET_SCHEMA_VERSION}.schema.json`,
    '',
    `PackageIdentifier: ${WINGET_PACKAGE_ID}`,
    `PackageVersion: ${formatYamlScalar(validVersion)}`,
    'InstallerType: zip',
    'NestedInstallerType: portable',
    'NestedInstallerFiles:',
    '- RelativeFilePath: bibilili-cache.exe',
    '  PortableCommandAlias: bibilili-cache',
    'Dependencies:',
    '  PackageDependencies:',
    '  - PackageIdentifier: yt-dlp.yt-dlp',
    '  - PackageIdentifier: Gyan.FFmpeg',
    'Installers:',
    '- Architecture: x64',
    `  InstallerUrl: ${formatYamlScalar(windowsUrl)}`,
    `  InstallerSha256: ${windowsSha256Upper}`,
    'ManifestType: installer',
    `ManifestVersion: ${WINGET_SCHEMA_VERSION}`,
    '',
  ].join('\n');

  const localeManifest = [
    `# yaml-language-server: $schema=https://aka.ms/winget-manifest.defaultLocale.${WINGET_SCHEMA_VERSION}.schema.json`,
    '',
    `PackageIdentifier: ${WINGET_PACKAGE_ID}`,
    `PackageVersion: ${formatYamlScalar(validVersion)}`,
    'PackageLocale: en-US',
    `Publisher: ${REPO_OWNER}`,
    `PublisherUrl: https://github.com/${REPO_OWNER}`,
    `PublisherSupportUrl: ${REPO_URL}/issues`,
    'PackageName: Bibilili Cache',
    `PackageUrl: ${REPO_URL}`,
    `License: ${formatYamlScalar(validLicense)}`,
    ...(explicitLicense ? [`LicenseUrl: ${REPO_URL}/blob/${validTag}/LICENSE`] : []),
    `ShortDescription: ${formatYamlScalar(PACKAGE_DESCRIPTION)}`,
    'Description: Local loopback companion service that caches Bilibili watch videos, subtitles, and covers locally via yt-dlp and ffmpeg for the Bibilili browser extension.',
    'Moniker: bibilili-cache',
    'Tags:',
    '- bilibili',
    '- cache',
    '- ffmpeg',
    '- yt-dlp',
    `ReleaseNotesUrl: ${REPO_URL}/releases/tag/${validTag}`,
    'ManifestType: defaultLocale',
    `ManifestVersion: ${WINGET_SCHEMA_VERSION}`,
    '',
  ].join('\n');

  return {
    baseDir,
    versionManifest,
    installerManifest,
    localeManifest,
    files: {
      [`${baseDir}/${WINGET_PACKAGE_ID}.yaml`]: versionManifest,
      [`${baseDir}/${WINGET_PACKAGE_ID}.installer.yaml`]: installerManifest,
      [`${baseDir}/${WINGET_PACKAGE_ID}.locale.en-US.yaml`]: localeManifest,
    },
  };
}

/** Render the Arch Linux systemd user service unit packaged by `bibilili-cache-bin`. */
export function renderAurService() {
  return [
    '[Unit]',
    'Description=Bibilili local cache service',
    'After=network.target',
    '',
    '[Service]',
    'Type=simple',
    'ExecStart=/usr/bin/bibilili-cache serve',
    'Restart=on-failure',
    'RestartSec=3',
    '',
    '[Install]',
    'WantedBy=default.target',
    '',
  ].join('\n');
}

/** Render Arch AUR `PKGBUILD`, `.SRCINFO`, and `bibilili-cache.service` with synchronized checksums. */
export function renderAurFiles(input) {
  const {
    version: validVersion,
    tag: validTag,
    checksums: validChecksums,
    license: explicitLicense,
  } = normalizeManifestInputs(input);
  const validLicense = explicitLicense ?? AUR_DEFAULT_LICENSE;

  const pkgver = validVersion.replaceAll('-', '_');
  const service = renderAurService();
  const serviceSha256 = createHash('sha256').update(service, 'utf8').digest('hex');

  const sourceX86_64 = `bibilili-cache-${validVersion}-x86_64.tar.gz::${releaseAssetUrl(validTag, validVersion, 'x86_64-unknown-linux-musl')}`;
  const sourceAarch64 = `bibilili-cache-${validVersion}-aarch64.tar.gz::${releaseAssetUrl(validTag, validVersion, 'aarch64-unknown-linux-musl')}`;
  const shaX86_64 = validChecksums['x86_64-unknown-linux-musl'];
  const shaAarch64 = validChecksums['aarch64-unknown-linux-musl'];

  const pkgbuild = [
    'pkgname=bibilili-cache-bin',
    `pkgver=${pkgver}`,
    'pkgrel=1',
    `pkgdesc="${PACKAGE_DESCRIPTION}"`,
    "arch=('x86_64' 'aarch64')",
    `url="${REPO_URL}"`,
    `license=(${escapeShellSingleQuoted(validLicense)})`,
    "depends=('yt-dlp' 'ffmpeg')",
    "provides=('bibilili-cache')",
    "conflicts=('bibilili-cache')",
    "options=('!debug' '!strip')",
    "source=('bibilili-cache.service')",
    `source_x86_64=("${sourceX86_64}")`,
    `source_aarch64=("${sourceAarch64}")`,
    `sha256sums=('${serviceSha256}')`,
    `sha256sums_x86_64=('${shaX86_64}')`,
    `sha256sums_aarch64=('${shaAarch64}')`,
    '',
    'package() {',
    '  install -Dm755 "${srcdir}/bibilili-cache" "${pkgdir}/usr/bin/bibilili-cache"',
    '  install -Dm644 "${srcdir}/bibilili-cache.service" "${pkgdir}/usr/lib/systemd/user/bibilili-cache.service"',
    '}',
    '',
  ].join('\n');

  const srcinfo = [
    'pkgbase = bibilili-cache-bin',
    `\tpkgdesc = ${PACKAGE_DESCRIPTION}`,
    `\tpkgver = ${pkgver}`,
    '\tpkgrel = 1',
    `\turl = ${REPO_URL}`,
    '\tarch = x86_64',
    '\tarch = aarch64',
    `\tlicense = ${validLicense}`,
    '\tdepends = yt-dlp',
    '\tdepends = ffmpeg',
    '\tprovides = bibilili-cache',
    '\tconflicts = bibilili-cache',
    '\tsource = bibilili-cache.service',
    `\tsha256sums = ${serviceSha256}`,
    `\tsource_x86_64 = ${sourceX86_64}`,
    `\tsha256sums_x86_64 = ${shaX86_64}`,
    `\tsource_aarch64 = ${sourceAarch64}`,
    `\tsha256sums_aarch64 = ${shaAarch64}`,
    '',
    'pkgname = bibilili-cache-bin',
    '',
  ].join('\n');

  return { pkgbuild, srcinfo, service, serviceSha256 };
}

/** Render all platform manifests as a map of relative output paths to UTF-8 contents. */
export function renderAllManifests(input) {
  const normalized = normalizeManifestInputs(input);
  const formula = renderHomebrewFormula(normalized);
  const winget = renderWingetManifests(normalized);
  const aur = renderAurFiles(normalized);

  const files = {
    'homebrew/Formula/bibilili-cache.rb': formula,
  };
  for (const [relPath, content] of Object.entries(winget.files)) {
    files[`winget/${relPath}`] = content;
  }
  files['aur/PKGBUILD'] = aur.pkgbuild;
  files['aur/.SRCINFO'] = aur.srcinfo;
  files['aur/bibilili-cache.service'] = aur.service;
  return files;
}

/** Write all rendered platform manifests under `outDir` and return the relative paths written. */
export async function writeCacheManifests({ version, tag, checksumsText, outDir, license = null }) {
  const checksums = parseChecksums(checksumsText, version);
  const files = renderAllManifests({ version, tag, checksums, license });
  const written = [];
  for (const [relPath, content] of Object.entries(files)) {
    const dest = join(outDir, relPath);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, content, 'utf8');
    written.push(relPath);
  }
  return written;
}

/** Parse CLI arguments for the manifest renderer entrypoint. */
export function parseCliArgs(argv) {
  const options = {
    version: null,
    tag: null,
    checksums: null,
    out: null,
    license: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    let flag = arg;
    let value;
    const eqIndex = arg.indexOf('=');
    if (eqIndex !== -1) {
      flag = arg.slice(0, eqIndex);
      value = arg.slice(eqIndex + 1);
    } else {
      if (i + 1 >= argv.length) {
        throw new Error(`Missing value for ${flag}`);
      }
      i += 1;
      value = argv[i];
    }

    switch (flag) {
      case '--version':
        options.version = value;
        break;
      case '--tag':
        options.tag = value;
        break;
      case '--checksums':
        options.checksums = value;
        break;
      case '--out':
        options.out = value;
        break;
      case '--license':
        options.license = value;
        break;
      default:
        throw new Error(`Unknown argument: ${flag}`);
    }
  }

  if (!options.version || !options.tag || !options.checksums || !options.out) {
    throw new Error(
      'Usage: node scripts/render-cache-manifests.mjs --version <v> --tag <tag> --checksums <SHA256SUMS.txt> --out <dir> [--license <spdx>]',
    );
  }
  return options;
}

async function main() {
  const options = parseCliArgs(process.argv.slice(2));
  const checksumsText = await readFile(options.checksums, 'utf8');
  const written = await writeCacheManifests({
    version: options.version,
    tag: options.tag,
    checksumsText,
    outDir: resolve(options.out),
    license: options.license,
  });
  for (const relPath of written) {
    console.log(relPath);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
