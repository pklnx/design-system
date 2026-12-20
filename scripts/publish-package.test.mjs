// The shell steps of .github/workflows/publish-package.yml, run with bash as the runner runs them
// (`bash --noprofile --norc -eo pipefail`), against a stand-in registry on 127.0.0.1. No network,
// no token: the registry only checks that a bearer token is sent. The steps that call gh (download,
// attestation) are checked on their text in workflows.test.mjs; here run the tag check, the name
// and version check, the checksum and the publish.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const WORKFLOW = readFileSync(path.join(ROOT, '.github/workflows/publish-package.yml'), 'utf8');
const PACKAGE = '@pklnx/design-system';
const TOKEN = 'test-token';

// The `run: |` body of the step `name`, without its indentation.
const stepBody = (name) => {
  const m = new RegExp(`^ {6}- name: ${name}\\n(?: {8}(?!run:).*\\n| {10}.*\\n)*? {8}run: \\|\\n((?: {10}.*\\n|\\n)+)`, 'm').exec(WORKFLOW);
  assert.ok(m, `publish-package.yml has a step "${name}" with a run block`);
  return m[1].split('\n').map((l) => l.slice(10)).join('\n');
};

// Runs a step body; resolves to { code, stdout, stderr }. Only the given variables and PATH reach
// bash, so no proxy setting of the test machine applies to curl.
async function runStep(name, env) {
  try {
    const { stdout, stderr } = await run('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', stepBody(name)], {
      env: { PATH: process.env.PATH, ...env },
      cwd: env.DIST ?? tmpdir(),
    });
    return { code: 0, stdout, stderr };
  } catch (err) {
    if (typeof err.code !== 'number') throw err;
    return { code: err.code, stdout: err.stdout, stderr: err.stderr };
  }
}

function withDir(fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'publish-package-test-'));
  return Promise.resolve(fn(dir)).finally(() => rmSync(dir, { recursive: true, force: true }));
}

// A tarball like npm pack writes it: package/package.json (and a file), gzip. Deterministic, as
// npm pack is: fixed entry times, owners and order, and gzip without a name or time, so the same
// content gives the same bytes (and integrity) whenever it is packed.
const TAR_FIXED = ['--sort=name', '--mtime=@0', '--owner=0', '--group=0', '--numeric-owner', '--use-compress-program=gzip -n'];
async function makeTarball(dir, manifest, file = `pklnx-design-system-${manifest.version}.tgz`) {
  const src = path.join(dir, 'src');
  mkdirSync(path.join(src, 'package'), { recursive: true });
  writeFileSync(path.join(src, 'package', 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
  writeFileSync(path.join(src, 'package', 'README.md'), `# ${manifest.name} ${manifest.version}\n`);
  const dist = path.join(dir, 'dist');
  mkdirSync(dist, { recursive: true });
  await run('tar', [...TAR_FIXED, '-cf', path.join(dist, file), '-C', src, 'package']);
  return { dist, file, bytes: readFileSync(path.join(dist, file)) };
}

// As the release packs it since #49: no "private", and the prepublishOnly guard among the scripts.
const GUARD = "node -e \"console.error('@pklnx/design-system is published only by the Release workflow (README, Releasing)');process.exit(1)\"";
const manifestOf = (version, extra = {}) => ({ name: PACKAGE, version, description: 'test package', scripts: { prepublishOnly: GUARD }, ...extra });
const integrityOf = (bytes) => `sha512-${createHash('sha512').update(bytes).digest('base64')}`;

// A stand-in for npm.pkg.github.com: GET and PUT of the package document, tarballs behind a
// redirect as GitHub serves them. `mode`: 'ok', 'conflict' (stores the PUT, answers 409, as after a
// concurrent publish), 'corrupt' (serves other bytes than were published).
async function withRegistry(fn, { doc = null, mode = 'ok' } = {}) {
  const state = { doc, puts: [], auth: [] };
  const tarballs = new Map();
  const server = createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const base = `http://127.0.0.1:${server.address().port}`;
      if (req.url === '/@pklnx%2fdesign-system') state.auth.push(req.headers.authorization);
      if (req.method === 'GET' && req.url === '/@pklnx%2fdesign-system') {
        if (!state.doc) { res.writeHead(404).end('{"error":"Not found"}'); return; }
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(state.doc));
        return;
      }
      if (req.method === 'PUT' && req.url === '/@pklnx%2fdesign-system') {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        state.puts.push(body);
        const [version] = Object.keys(body.versions);
        const [attachment] = Object.values(body._attachments);
        let bytes = Buffer.from(attachment.data, 'base64');
        if (mode === 'corrupt') bytes = Buffer.concat([bytes, Buffer.from('x')]);
        tarballs.set(version, bytes);
        const versionDoc = { ...body.versions[version], dist: { ...body.versions[version].dist, tarball: `${base}/download/${version}` } };
        state.doc = {
          name: body.name,
          'dist-tags': { ...state.doc?.['dist-tags'], ...body['dist-tags'] },
          versions: { ...state.doc?.versions, [version]: versionDoc },
        };
        res.writeHead(mode === 'conflict' ? 409 : 200).end(mode === 'conflict' ? '{"error":"Cannot publish over existing version"}' : '{}');
        return;
      }
      const download = /^\/download\/([\d.]+)$/.exec(req.url);
      if (req.method === 'GET' && download) {
        res.writeHead(302, { location: `${base}/blob/${download[1]}` }).end();
        return;
      }
      const blob = /^\/blob\/([\d.]+)$/.exec(req.url);
      if (req.method === 'GET' && blob && tarballs.has(blob[1])) {
        res.writeHead(200, { 'content-type': 'application/octet-stream' }).end(tarballs.get(blob[1]));
        return;
      }
      res.writeHead(500).end(`unexpected ${req.method} ${req.url}`);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    return await fn({ registry: `http://127.0.0.1:${server.address().port}`, state });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const docWith = (versions, latest) => ({
  name: PACKAGE,
  'dist-tags': { latest },
  versions: Object.fromEntries(Object.entries(versions).map(([v, integrity]) => [v, { name: PACKAGE, version: v, dist: { integrity, tarball: 'http://127.0.0.1:9/unused' } }])),
});

// ---- Tag

test('Tag: accepts vX.Y.Z and writes the version, the tarball name and the dist folder', () => withDir(async (dir) => {
  const output = path.join(dir, 'output');
  writeFileSync(output, '');
  const r = await runStep('Tag', { TAG: 'v0.2.2', GITHUB_OUTPUT: output, RUNNER_TEMP: dir });
  assert.equal(r.code, 0, r.stderr);
  assert.equal(readFileSync(output, 'utf8'), `version=0.2.2\ntarball=pklnx-design-system-0.2.2.tgz\ndist=${dir}/dist\n`);
}));

test('Tag: rejects anything but vX.Y.Z and writes no output', () => withDir(async (dir) => {
  const output = path.join(dir, 'output');
  for (const tag of ['0.2.2', 'v0.2', 'v0.2.2-rc.1', 'v0.2.2 ', 'v0.2.2\nv0.2.3', 'main', 'refs/tags/v0.2.2', 'v0.2.2/../x', '']) {
    writeFileSync(output, '');
    const r = await runStep('Tag', { TAG: tag, GITHUB_OUTPUT: output, RUNNER_TEMP: dir });
    assert.notEqual(r.code, 0, `tag ${JSON.stringify(tag)} was accepted`);
    assert.match(r.stdout, /::error::tag .* does not match vX\.Y\.Z/s, JSON.stringify(tag));
    assert.equal(readFileSync(output, 'utf8'), '', `tag ${JSON.stringify(tag)}: no output`);
  }
}));

// ---- Checksum

test('Checksum: passes for the listed tarball, fails for changed bytes and for another listed file', () => withDir(async (dir) => {
  const { dist, file } = await makeTarball(dir, manifestOf('1.2.3'));
  const sum = (await run('sha256sum', [file], { cwd: dist })).stdout;
  const env = { TARBALL: file, DIST: dist };
  writeFileSync(path.join(dist, 'SHA256SUMS'), sum);
  assert.equal((await runStep('Checksum', env)).code, 0);
  writeFileSync(path.join(dist, 'SHA256SUMS'), sum.replace(/^./, (c) => (c === '0' ? '1' : '0')));
  assert.notEqual((await runStep('Checksum', env)).code, 0, 'a wrong checksum passed');
  writeFileSync(path.join(dist, 'SHA256SUMS'), sum.replace(file, 'other.tgz'));
  assert.match((await runStep('Checksum', env)).stdout, /::error::SHA256SUMS lists 'other\.tgz'/);
}));

// ---- Package name and version

test('Package name and version: passes when the tarball holds the tag\'s version of the package', () => withDir(async (dir) => {
  const { dist, file } = await makeTarball(dir, manifestOf('1.2.3'));
  const r = await runStep('Package name and version', { PACKAGE, VERSION: '1.2.3', TARBALL: file, DIST: dist });
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(JSON.parse(readFileSync(path.join(dist, 'package.json'), 'utf8')).version, '1.2.3');
}));

test('Package name and version: fails for another version or another name in the tarball', () => withDir(async (dir) => {
  const other = await makeTarball(path.join(dir, 'a'), manifestOf('1.2.4'), 'pklnx-design-system-1.2.3.tgz');
  let r = await runStep('Package name and version', { PACKAGE, VERSION: '1.2.3', TARBALL: other.file, DIST: other.dist });
  assert.notEqual(r.code, 0, 'version 1.2.4 passed for tag v1.2.3');
  assert.match(r.stdout, /::error::the tarball holds '@pklnx\/design-system@1\.2\.4', expected @pklnx\/design-system@1\.2\.3/);
  const name = await makeTarball(path.join(dir, 'b'), manifestOf('1.2.3', { name: '@other/design-system' }));
  r = await runStep('Package name and version', { PACKAGE, VERSION: '1.2.3', TARBALL: name.file, DIST: name.dist });
  assert.notEqual(r.code, 0, 'another package name passed');
  assert.match(r.stdout, /holds '@other\/design-system@1\.2\.3'/);
}));

// ---- Publish

// Runs Package name and version (which writes $DIST/package.json), then Publish.
async function publish(dir, registry, { version = '1.2.3', dryRun = false, extra = {} } = {}) {
  const tarball = await makeTarball(dir, manifestOf(version, extra));
  const env = { PACKAGE, VERSION: version, TARBALL: tarball.file, DIST: tarball.dist };
  assert.equal((await runStep('Package name and version', env)).code, 0);
  const r = await runStep('Publish', { ...env, REGISTRY: registry, NODE_AUTH_TOKEN: TOKEN, DRY_RUN: String(dryRun) });
  return { ...r, tarball };
}

test('Publish: sends the tarball byte for byte with its integrity, as latest, and checks what the registry serves', () => withDir((dir) => withRegistry(async ({ registry, state }) => {
  const r = await publish(dir, registry);
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(state.puts.length, 1);
  const [body] = state.puts;
  const integrity = integrityOf(r.tarball.bytes);
  const attachmentName = `${PACKAGE}-1.2.3.tgz`;
  assert.deepEqual(Object.keys(body._attachments), [attachmentName]);
  const attachment = body._attachments[attachmentName];
  assert.ok(Buffer.from(attachment.data, 'base64').equals(r.tarball.bytes), 'the attachment is the tarball, byte for byte');
  assert.equal(attachment.length, r.tarball.bytes.length);
  assert.equal(attachment.content_type, 'application/octet-stream');
  assert.equal(body._id, PACKAGE);
  assert.equal(body.name, PACKAGE);
  assert.deepEqual(body['dist-tags'], { latest: '1.2.3' });
  const v = body.versions['1.2.3'];
  assert.equal(v._id, `${PACKAGE}@1.2.3`);
  assert.equal(v.dist.integrity, integrity);
  assert.equal(v.dist.shasum, createHash('sha1').update(r.tarball.bytes).digest('hex'));
  assert.equal(v.dist.tarball, `${registry}/${PACKAGE}/-/${attachmentName}`);
  assert.equal(v.private, undefined, 'no "private" in the registry document');
  assert.deepEqual(v.scripts, { prepublishOnly: GUARD }, 'the registry document keeps the scripts as packed');
  assert.equal(v.description, 'test package');
  assert.ok(state.auth.length >= 2 && state.auth.every((a) => a === `Bearer ${TOKEN}`), 'every registry request carries the token');
  assert.ok(!r.stdout.includes(TOKEN) && !r.stderr.includes(TOKEN), 'the token is not printed');
  assert.match(r.stdout, /::notice::published @pklnx\/design-system@1\.2\.3 \(sha512-.*\) to .* with dist-tag latest/);
})));

test('Publish: a version already published with the same integrity is a success without a PUT (a re-run)', () => withDir(async (dir) => {
  const tarball = await makeTarball(path.join(dir, 'probe'), manifestOf('1.2.3'));
  const doc = docWith({ '1.2.3': integrityOf(tarball.bytes) }, '1.2.3');
  await withRegistry(async ({ registry, state }) => {
    const r = await publish(dir, registry);
    assert.equal(r.code, 0, r.stdout + r.stderr);
    assert.equal(state.puts.length, 0, 'no PUT');
    assert.match(r.stdout, /::notice::@pklnx\/design-system@1\.2\.3 is already in .* with the release's integrity; nothing to do/);
  }, { doc });
}));

// Releases up to 0.4.0 packed "private": true; the step still drops it from the registry document
// and sends the tarball unchanged.
test('Publish: a tarball with "private": true is published byte for byte, and the registry document drops "private"', () => withDir((dir) => withRegistry(async ({ registry, state }) => {
  const r = await publish(dir, registry, { extra: { private: true } });
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(state.puts.length, 1);
  const [body] = state.puts;
  const [attachment] = Object.values(body._attachments);
  assert.ok(Buffer.from(attachment.data, 'base64').equals(r.tarball.bytes), 'the attachment is the tarball, byte for byte');
  assert.equal(body.versions['1.2.3'].dist.integrity, integrityOf(r.tarball.bytes));
  assert.equal(body.versions['1.2.3'].private, undefined, 'the registry document drops "private"');
  assert.equal(JSON.parse(readFileSync(path.join(r.tarball.dist, 'package.json'), 'utf8')).private, true, 'the tarball keeps it');
})));

test('Publish: a version already published with another integrity fails without a PUT', () => withDir((dir) => withRegistry(async ({ registry, state }) => {
  const r = await publish(dir, registry);
  assert.notEqual(r.code, 0);
  assert.equal(state.puts.length, 0, 'no PUT');
  assert.match(r.stdout, /::error::@pklnx\/design-system@1\.2\.3 is in .* with integrity sha512-other, not the release's sha512-/);
}, { doc: docWith({ '1.2.3': 'sha512-other' }, '1.2.3') })));

test('Publish: a dry run checks the registry but publishes nothing', () => withDir((dir) => withRegistry(async ({ registry, state }) => {
  const r = await publish(dir, registry, { dryRun: true });
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(state.puts.length, 0, 'no PUT');
  assert.equal(state.auth.length, 1, 'one GET');
  assert.match(r.stdout, /::notice::dry run: would publish @pklnx\/design-system@1\.2\.3 .* with dist-tag latest/);
})));

test('Publish: an older version than the registry\'s latest gets the dist-tag backfill, a newer one latest', () => withDir(async (dir) => {
  const doc = docWith({ '1.10.0': 'sha512-x' }, '1.10.0');
  await withRegistry(async ({ registry, state }) => {
    const r = await publish(path.join(dir, 'old'), registry, { version: '1.9.0' });
    assert.equal(r.code, 0, r.stdout + r.stderr);
    assert.deepEqual(state.puts[0]['dist-tags'], { backfill: '1.9.0' });
    const n = await publish(path.join(dir, 'new'), registry, { version: '1.10.1' });
    assert.equal(n.code, 0, n.stdout + n.stderr);
    assert.deepEqual(state.puts[1]['dist-tags'], { latest: '1.10.1' });
  }, { doc });
}));

test('Publish: a refused PUT is a success when the same tarball is in the registry afterwards (a concurrent run)', () => withDir((dir) => withRegistry(async ({ registry, state }) => {
  const r = await publish(dir, registry);
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(state.puts.length, 1);
  assert.match(r.stdout, /already in .* with the release's integrity/);
}, { mode: 'conflict' })));

test('Publish: fails when the registry serves other bytes than the release tarball', () => withDir((dir) => withRegistry(async ({ registry }) => {
  const r = await publish(dir, registry);
  assert.notEqual(r.code, 0);
  assert.match(r.stdout, /::error::the tarball .* serves differs from the release asset/);
}, { mode: 'corrupt' })));
