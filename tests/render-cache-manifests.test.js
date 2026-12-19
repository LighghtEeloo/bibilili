const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const SAMPLE_VERSION = '0.2.1';
const SAMPLE_TAG = 'cache-v0.2.1';
const SAMPLE_CHECKSUMS = {
  'aarch64-apple-darwin': 'a'.repeat(64),
  'x86_64-apple-darwin': 'b'.repeat(64),
  'x86_64-unknown-linux-musl': 'c'.repeat(64),
  'aarch64-unknown-linux-musl': 'd'.repeat(64),
  'x86_64-pc-windows-msvc': 'e'.repeat(63) + 'f',
};

function buildChecksumsFile(version, checksums, { prefix = '', binaryFlag = false } = {}) {
  const sep = binaryFlag ? ' *' : '  ';
  return [
    `${checksums['aarch64-apple-darwin']}${sep}${prefix}bibilili-cache-${version}-aarch64-apple-darwin.tar.gz`,
    `${checksums['x86_64-apple-darwin']}${sep}${prefix}bibilili-cache-${version}-x86_64-apple-darwin.tar.gz`,
    `${checksums['x86_64-unknown-linux-musl']}${sep}${prefix}bibilili-cache-${version}-x86_64-unknown-linux-musl.tar.gz`,
    `${checksums['aarch64-unknown-linux-musl']}${sep}${prefix}bibilili-cache-${version}-aarch64-unknown-linux-musl.tar.gz`,
    `${checksums['x86_64-pc-windows-msvc'].toUpperCase()}${sep}${prefix}bibilili-cache-${version}-x86_64-pc-windows-msvc.zip`,
  ].join('\n') + '\n';
}

test('parseChecksums normalizes digests and handles path prefixes and binary markers', async () => {
  const { parseChecksums } = await import('../scripts/render-cache-manifests.mjs');
  const text = buildChecksumsFile(SAMPLE_VERSION, SAMPLE_CHECKSUMS, { prefix: 'dist/', binaryFlag: true });
  const parsed = parseChecksums(text, SAMPLE_VERSION);
  assert.deepEqual(parsed, SAMPLE_CHECKSUMS);
});

test('parseChecksums rejects missing targets, malformed lines, and conflicting duplicates', async () => {
  const { parseChecksums } = await import('../scripts/render-cache-manifests.mjs');
  const incomplete = buildChecksumsFile(SAMPLE_VERSION, SAMPLE_CHECKSUMS).split('\n').slice(0, 4).join('\n');
  assert.throws(() => parseChecksums(incomplete, SAMPLE_VERSION), /Missing required SHA256 checksums/);
  assert.throws(() => parseChecksums('not-a-checksum  file.tar.gz\n', SAMPLE_VERSION), /Malformed SHA256SUMS/);

  const conflict =
    buildChecksumsFile(SAMPLE_VERSION, SAMPLE_CHECKSUMS) +
    `${'0'.repeat(64)}  bibilili-cache-${SAMPLE_VERSION}-aarch64-apple-darwin.tar.gz\n`;
  assert.throws(() => parseChecksums(conflict, SAMPLE_VERSION), /Conflicting SHA256 entries/);
});

test('parseCargoPackageMetadata reads version and optional license from [package] only', async () => {
  const { parseCargoPackageMetadata } = await import('../scripts/render-cache-manifests.mjs');
  const withoutLicense = [
    '[package]',
    'name = "bibilili-cache"',
    'version = "0.1.0" # current',
    '',
    '[dependencies]',
    'license = "WRONG"',
  ].join('\n');
  assert.deepEqual(parseCargoPackageMetadata(withoutLicense), { version: '0.1.0', license: null });

  const withLicense = [
    '[package]',
    'name = "bibilili-cache"',
    "version = '1.2.3-rc.1'",
    'license = "MIT OR Apache-2.0"',
  ].join('\n');
  assert.deepEqual(parseCargoPackageMetadata(withLicense), {
    version: '1.2.3-rc.1',
    license: 'MIT OR Apache-2.0',
  });
});

test('renderHomebrewFormula renders formula with optional license, service, caveats, and test', async () => {
  const { renderHomebrewFormula } = await import('../scripts/render-cache-manifests.mjs');
  const withoutLicense = renderHomebrewFormula({
    version: SAMPLE_VERSION,
    tag: SAMPLE_TAG,
    checksums: SAMPLE_CHECKSUMS,
  });
  assert.doesNotMatch(withoutLicense, /^\s*license\s+/m);
  assert.match(withoutLicense, /version "0\.2\.1"/);
  assert.match(withoutLicense, /depends_on "yt-dlp"/);
  assert.match(withoutLicense, /depends_on "ffmpeg"/);
  assert.match(withoutLicense, /on_macos do[\s\S]*on_arm do[\s\S]*aarch64-apple-darwin\.tar\.gz/);
  assert.match(withoutLicense, /on_linux do[\s\S]*on_arm do[\s\S]*aarch64-unknown-linux-musl\.tar\.gz/);
  assert.match(withoutLicense, /sha256 "a{64}"/);
  assert.match(withoutLicense, /service do[\s\S]*run \[opt_bin\/"bibilili-cache", "serve"\]/);
  assert.match(withoutLicense, /def caveats[\s\S]*brew services start bibilili-cache[\s\S]*bibilili-cache token/);
  assert.match(withoutLicense, /test do[\s\S]*bibilili-cache --help/);

  const withLicense = renderHomebrewFormula({
    version: SAMPLE_VERSION,
    tag: SAMPLE_TAG,
    checksums: SAMPLE_CHECKSUMS,
    license: 'MIT',
  });
  assert.match(withLicense, /^  license "MIT"$/m);
});

test('renderWingetManifests outputs schema 1.9.0 files with uppercase sha256 and portable zip config', async () => {
  const { renderWingetManifests } = await import('../scripts/render-cache-manifests.mjs');
  const result = renderWingetManifests({
    version: SAMPLE_VERSION,
    tag: SAMPLE_TAG,
    checksums: SAMPLE_CHECKSUMS,
  });

  assert.equal(result.baseDir, 'manifests/l/LighghtEeloo/BibililiCache/0.2.1');
  assert.match(result.versionManifest, /winget-manifest\.version\.1\.9\.0\.schema\.json/);
  assert.match(result.versionManifest, /^PackageIdentifier: LighghtEeloo\.BibililiCache$/m);
  assert.match(result.versionManifest, /^DefaultLocale: en-US$/m);
  assert.match(result.versionManifest, /^ManifestType: version$/m);
  assert.match(result.versionManifest, /^ManifestVersion: 1\.9\.0$/m);

  assert.match(result.installerManifest, /^InstallerType: zip$/m);
  assert.match(result.installerManifest, /^NestedInstallerType: portable$/m);
  assert.match(result.installerManifest, /RelativeFilePath: bibilili-cache\.exe/);
  assert.match(result.installerManifest, /PortableCommandAlias: bibilili-cache/);
  assert.match(result.installerManifest, /PackageIdentifier: yt-dlp\.yt-dlp/);
  assert.match(result.installerManifest, /PackageIdentifier: Gyan\.FFmpeg/);
  assert.match(result.installerManifest, new RegExp(`InstallerSha256: ${'E'.repeat(63)}F$` , 'm'));
  assert.match(result.installerManifest, /^ManifestVersion: 1\.9\.0$/m);

  assert.match(result.localeManifest, /^PackageLocale: en-US$/m);
  assert.match(result.localeManifest, /^License: Proprietary$/m);
  assert.doesNotMatch(result.localeManifest, /^LicenseUrl:/m);
  assert.match(result.localeManifest, /^ManifestType: defaultLocale$/m);
  assert.match(result.localeManifest, /^ManifestVersion: 1\.9\.0$/m);

  const licensed = renderWingetManifests({
    version: SAMPLE_VERSION,
    tag: SAMPLE_TAG,
    checksums: SAMPLE_CHECKSUMS,
    license: 'Apache-2.0',
  });
  assert.match(licensed.localeManifest, /^License: Apache-2\.0$/m);
  assert.match(
    licensed.localeManifest,
    /^LicenseUrl: https:\/\/github\.com\/LighghtEeloo\/bibilili\/blob\/cache-v0\.2\.1\/LICENSE$/m,
  );
});

test('renderAurFiles keeps PKGBUILD, .SRCINFO, and systemd unit 100% consistent', async () => {
  const { renderAurFiles } = await import('../scripts/render-cache-manifests.mjs');
  const version = '0.2.1-rc.1';
  const tag = 'cache-v0.2.1-rc.1';
  const aur = renderAurFiles({ version, tag, checksums: SAMPLE_CHECKSUMS });
  const expectedServiceSha = createHash('sha256').update(aur.service, 'utf8').digest('hex');

  assert.equal(aur.serviceSha256, expectedServiceSha);
  assert.match(aur.service, /^ExecStart=\/usr\/bin\/bibilili-cache serve$/m);
  assert.match(aur.pkgbuild, /^pkgver=0\.2\.1_rc\.1$/m);
  assert.match(aur.pkgbuild, /^license=\('custom'\)$/m);
  assert.match(aur.pkgbuild, /^options=\('!debug' '!strip'\)$/m);
  assert.match(aur.pkgbuild, /^depends=\('yt-dlp' 'ffmpeg'\)$/m);
  assert.match(aur.pkgbuild, /^provides=\('bibilili-cache'\)$/m);
  assert.match(aur.pkgbuild, /^conflicts=\('bibilili-cache'\)$/m);
  assert.match(aur.pkgbuild, /^source=\('bibilili-cache\.service'\)$/m);
  assert.match(aur.pkgbuild, new RegExp(`^sha256sums=\\('${expectedServiceSha}'\\)$`, 'm'));
  assert.match(aur.pkgbuild, /\/usr\/lib\/systemd\/user\/bibilili-cache\.service/);

  assert.match(aur.srcinfo, /^pkgbase = bibilili-cache-bin$/m);
  assert.match(aur.srcinfo, /^\tpkgver = 0\.2\.1_rc\.1$/m);
  assert.match(aur.srcinfo, /^\tlicense = custom$/m);
  assert.match(aur.srcinfo, /^\tsource = bibilili-cache\.service$/m);
  assert.match(aur.srcinfo, new RegExp(`^\tsha256sums = ${expectedServiceSha}$`, 'm'));
  assert.match(aur.srcinfo, new RegExp(`^\tsha256sums_x86_64 = ${SAMPLE_CHECKSUMS['x86_64-unknown-linux-musl']}$`, 'm'));
  assert.match(aur.srcinfo, new RegExp(`^\tsha256sums_aarch64 = ${SAMPLE_CHECKSUMS['aarch64-unknown-linux-musl']}$`, 'm'));
  assert.match(aur.srcinfo, /\n\npkgname = bibilili-cache-bin\n$/);

  const licensed = renderAurFiles({ version, tag, checksums: SAMPLE_CHECKSUMS, license: 'MIT' });
  assert.match(licensed.pkgbuild, /^license=\('MIT'\)$/m);
  assert.match(licensed.srcinfo, /^\tlicense = MIT$/m);
});

test('escaping and validation reject invalid tags, checksums, and control characters', async () => {
  const {
    escapeRubyString,
    escapeShellSingleQuoted,
    formatYamlScalar,
    renderHomebrewFormula,
    validateLicense,
  } = await import('../scripts/render-cache-manifests.mjs');

  assert.equal(escapeRubyString('a"b\\c#{d}'), 'a\\"b\\\\c\\#{d}');
  assert.equal(formatYamlScalar('MIT'), 'MIT');
  assert.equal(formatYamlScalar('MIT: Custom'), '"MIT: Custom"');
  assert.equal(formatYamlScalar('MIT:'), '"MIT:"');
  assert.equal(formatYamlScalar('true'), '"true"');
  assert.equal(escapeShellSingleQuoted("foo'bar"), "'foo'\\''bar'");

  assert.throws(() => escapeRubyString('line1\nline2'), /control characters/);
  assert.throws(() => formatYamlScalar('line1\nline2'), /single-line/);
  assert.throws(() => validateLicense('MIT\ninjected'), /Invalid license/);
  assert.throws(
    () => renderHomebrewFormula({ version: SAMPLE_VERSION, tag: 'cache-v9.9.9', checksums: SAMPLE_CHECKSUMS }),
    /must equal "cache-v0\.2\.1"/,
  );
  assert.throws(
    () =>
      renderHomebrewFormula({
        version: SAMPLE_VERSION,
        tag: SAMPLE_TAG,
        checksums: { ...SAMPLE_CHECKSUMS, 'aarch64-apple-darwin': 'not-hex' },
      }),
    /Invalid SHA256 digest/,
  );
});

test('CLI writes all platform manifests into the output directory', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bibilili-manifests-'));
  try {
    const sumsPath = join(dir, 'SHA256SUMS.txt');
    const outDir = join(dir, 'out');
    writeFileSync(sumsPath, buildChecksumsFile(SAMPLE_VERSION, SAMPLE_CHECKSUMS), 'utf8');

    const scriptPath = resolve(__dirname, '../scripts/render-cache-manifests.mjs');
    const stdout = execFileSync(
      process.execPath,
      [
        scriptPath,
        '--version',
        SAMPLE_VERSION,
        '--tag',
        SAMPLE_TAG,
        '--checksums',
        sumsPath,
        '--out',
        outDir,
        '--license',
        'MIT',
      ],
      { encoding: 'utf8' },
    );

    const files = stdout.trim().split('\n');
    assert.equal(files.length, 7);
    assert.match(readFileSync(join(outDir, 'homebrew/Formula/bibilili-cache.rb'), 'utf8'), /license "MIT"/);
    const wingetLocale = readFileSync(
      join(outDir, 'winget/manifests/l/LighghtEeloo/BibililiCache/0.2.1/LighghtEeloo.BibililiCache.locale.en-US.yaml'),
      'utf8',
    );
    assert.match(wingetLocale, /^License: MIT$/m);
    assert.match(
      wingetLocale,
      /^LicenseUrl: https:\/\/github\.com\/LighghtEeloo\/bibilili\/blob\/cache-v0\.2\.1\/LICENSE$/m,
    );
    assert.match(readFileSync(join(outDir, 'aur/PKGBUILD'), 'utf8'), /license=\('MIT'\)/);
    assert.match(readFileSync(join(outDir, 'aur/.SRCINFO'), 'utf8'), /\tlicense = MIT/);
    assert.match(readFileSync(join(outDir, 'aur/bibilili-cache.service'), 'utf8'), /ExecStart=\/usr\/bin\/bibilili-cache serve/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('repository Cargo.toml declares MIT license and renders cleanly across all targets', async () => {
  const { parseCargoPackageMetadata, renderAllManifests } = await import('../scripts/render-cache-manifests.mjs');
  const cargoToml = readFileSync(resolve(__dirname, '../bibilili-cache/Cargo.toml'), 'utf8');
  const { version, license } = parseCargoPackageMetadata(cargoToml);
  assert.equal(license, 'MIT');

  const tag = `cache-v${version}`;
  const files = renderAllManifests({ version, tag, checksums: SAMPLE_CHECKSUMS, license });
  assert.match(files['homebrew/Formula/bibilili-cache.rb'], /^  license "MIT"$/m);
  const wingetLocalePath = `winget/manifests/l/LighghtEeloo/BibililiCache/${version}/LighghtEeloo.BibililiCache.locale.en-US.yaml`;
  assert.match(files[wingetLocalePath], /^License: MIT$/m);
  assert.match(
    files[wingetLocalePath],
    new RegExp(`^LicenseUrl: https://github\\.com/LighghtEeloo/bibilili/blob/${tag.replaceAll('.', '\\.')}/LICENSE$`, 'm'),
  );
  assert.match(files['aur/PKGBUILD'], /^license=\('MIT'\)$/m);
  assert.match(files['aur/.SRCINFO'], /^\tlicense = MIT$/m);
});
