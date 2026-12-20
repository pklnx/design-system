// The publish guard of package.json (#49), run with npm against a stand-in registry on 127.0.0.1.
// No network and no real credentials:
// - the fixture is @pklnx/publish-guard-fixture at 0.0.0-test, never @pklnx/design-system, and every
//   `npm publish` carries `--tag guard-test`, so nothing here is a releasable version;
// - every npm call reaches the stand-in by two routes that beat the fixture's real `publishConfig`:
//   `--registry <stand-in>/` on the command line and a `@pklnx:registry=` line in a temporary
//   userconfig (case 2 leaves out the flag to show that the scope line routes on its own);
// - npm runs in an environment built from nothing: PATH, a temporary HOME, userconfig, globalconfig
//   and cache, and both proxies on a closed port of 127.0.0.1 with noproxy=127.0.0.1. No inherited
//   npm_config_* (which `npm test` sets) and no NODE_AUTH_TOKEN reach npm;
// - no `--dry-run`: a dry run still sends requests to the registry.
// The stand-in logs method, URL and Host of every request, answers GET and PUT of the fixture's
// document only, and refuses a PUT to any other path. The token in the userconfig is a placeholder
// only the stand-in sees.
//
// Without the guard (the fixture's prepublishOnly set to `node -e "process.exit(0)"`), cases 1 and
// 2 fail because the stand-in receives a PUT; that counter-proof is run by hand, not here.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLISH_GUARD, PUBLISH_REGISTRY } from './check-pack.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FIXTURE = '@pklnx/publish-guard-fixture';
const FIXTURE_VERSION = '0.0.0-test';
const FIXTURE_PATH = '/@pklnx%2fpublish-guard-fixture';
const TARBALL = 'pklnx-publish-guard-fixture-0.0.0-test.tgz';
const GUARD_MESSAGE = '@pklnx/design-system is published only by the Release workflow (README, Releasing)';
const TIMEOUT = 60_000;

// Runs a command; resolves to { code, stdout, stderr }. A timeout kills only this child.
function runCommand(file, args, { env, cwd }) {
  return new Promise((resolve, reject) => {
    execFile(file, args, { env, cwd, timeout: TIMEOUT, killSignal: 'SIGKILL', encoding: 'utf8' }, (err, stdout, stderr) => {
      if (!err) return resolve({ code: 0, stdout, stderr });
      if (err.code === 'ENOENT') return reject(err);
      if (err.killed) return reject(new Error(`${file} ${args.join(' ')} timed out after ${TIMEOUT} ms\n${stdout}\n${stderr}`));
      resolve({ code: typeof err.code === 'number' ? err.code : 1, stdout, stderr });
    });
  });
}

// Whether npm runs here. Outside CI a missing npm skips the test; in CI it fails.
async function npmAvailable() {
  try {
    const r = await runCommand('npm', ['--version'], { env: { PATH: process.env.PATH }, cwd: tmpdir() });
    return r.code === 0;
  } catch (err) {
    if (err.code === 'ENOENT') return false;
    throw err;
  }
}

// The stand-in registry. `log` holds { method, url, host } of every request.
async function startRegistry() {
  const log = [];
  const puts = [];
  const server = createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      log.push({ method: req.method, url: req.url, host: req.headers.host });
      if (req.method === 'GET' && req.url === FIXTURE_PATH) {
        res.writeHead(404, { 'content-type': 'application/json' }).end('{"error":"Not found"}');
        return;
      }
      if (req.method === 'PUT') {
        if (req.url !== FIXTURE_PATH) {
          res.writeHead(403, { 'content-type': 'application/json' }).end(`{"error":"the stand-in refuses PUT ${req.url}"}`);
          return;
        }
        puts.push(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        res.writeHead(200, { 'content-type': 'application/json' }).end('{}');
        return;
      }
      res.writeHead(404, { 'content-type': 'application/json' }).end('{"error":"Not found"}');
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}/`,
    host: `127.0.0.1:${port}`,
    port,
    log,
    puts,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

// A port on 127.0.0.1 that nothing listens on: opened and closed again at once.
async function closedPort() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

test('the publish guard stops npm publish from a directory and lets npm publish <tarball> through', { timeout: 6 * TIMEOUT }, async (t) => {
  if (!(await npmAvailable())) {
    if (process.env.CI) assert.fail('npm is not on PATH; the publish guard test cannot run in CI without it');
    t.skip('npm is not on PATH');
    return;
  }
  const base = mkdtempSync(path.join(tmpdir(), 'publish-guard-test-'));
  const registry = await startRegistry();
  try {
    const proxyPort = await closedPort();
    const dir = (name) => {
      const d = path.join(base, name);
      mkdirSync(d);
      return d;
    };
    const fixture = dir('fixture');
    writeFileSync(path.join(fixture, 'package.json'), JSON.stringify({
      name: FIXTURE,
      version: FIXTURE_VERSION,
      description: 'fixture of scripts/publish-guard.test.mjs',
      publishConfig: { registry: PUBLISH_REGISTRY },
      scripts: { prepublishOnly: PUBLISH_GUARD },
    }, null, 2) + '\n');
    writeFileSync(path.join(fixture, 'index.txt'), 'fixture\n');
    const userconfig = path.join(dir('userconfig'), 'npmrc');
    writeFileSync(userconfig, `@pklnx:registry=${registry.url}\n//${registry.host}/:_authToken=test-token\n`);
    const globalconfig = path.join(dir('globalconfig'), 'npmrc');
    writeFileSync(globalconfig, '');
    const packDir = dir('pack');
    const env = {
      PATH: process.env.PATH,
      HOME: dir('home'),
      npm_config_userconfig: userconfig,
      npm_config_globalconfig: globalconfig,
      npm_config_cache: dir('cache'),
      npm_config_proxy: `http://127.0.0.1:${proxyPort}`,
      npm_config_https_proxy: `http://127.0.0.1:${proxyPort}`,
      npm_config_noproxy: '127.0.0.1',
      npm_config_update_notifier: 'false',
      npm_config_audit: 'false',
      npm_config_fund: 'false',
    };
    assert.deepEqual(Object.keys(env).filter((k) => /^npm_config_/i.test(k) || k === 'NODE_AUTH_TOKEN').sort(), [
      'npm_config_audit', 'npm_config_cache', 'npm_config_fund', 'npm_config_globalconfig', 'npm_config_https_proxy',
      'npm_config_noproxy', 'npm_config_proxy', 'npm_config_update_notifier', 'npm_config_userconfig',
    ], 'only the listed npm settings reach npm, and no token');
    const npm = (args) => runCommand('npm', args, { env, cwd: fixture });
    const putsSince = (n) => registry.log.slice(n).filter((r) => r.method === 'PUT');
    const output = (r) => `exit ${r.code}\nstdout:\n${r.stdout}\nstderr:\n${r.stderr}`;

    // Each case is a subtest, so every case reports on its own (in the counter-proof, cases 1 and 2
    // both fail). Case 4 depends on the tarball of case 3.

    // 1 and 2. A directory publish: the guard stops it before anything is sent, with --registry and
    // with the scope line of the userconfig as the only route.
    for (const [n, args] of [[1, ['--registry', registry.url]], [2, []]]) {
      await t.test(`case ${n}: npm publish of the directory stops at the guard${n === 2 ? ' (scope line only)' : ''}`, async () => {
        const mark = registry.log.length;
        const r = await npm(['publish', '--tag', 'guard-test', ...args]);
        assert.deepEqual(putsSince(mark), [], `case ${n}: the stand-in received no PUT\n${output(r)}`);
        assert.notEqual(r.code, 0, `case ${n}: npm publish of the directory succeeded\n${output(r)}`);
        assert.ok(r.stderr.includes(GUARD_MESSAGE), `case ${n}: the guard message\n${output(r)}`);
      });
    }

    // 3. npm pack --ignore-scripts writes the tarball.
    await t.test('case 3: npm pack --ignore-scripts writes the tarball', async () => {
      const r = await npm(['pack', '--ignore-scripts', '--pack-destination', packDir, '--registry', registry.url]);
      assert.equal(r.code, 0, `case 3: npm pack\n${output(r)}`);
      assert.deepEqual(readdirSync(packDir), [TARBALL]);
    });

    // 4. Publishing the tarball runs no script: exactly one PUT of the fixture reaches the stand-in.
    await t.test('case 4: npm publish <tarball> runs no script and sends exactly one PUT', async () => {
      const mark = registry.log.length;
      const before = registry.puts.length;
      const r = await npm(['publish', path.join(packDir, TARBALL), '--tag', 'guard-test', '--registry', registry.url]);
      assert.equal(r.code, 0, `case 4: npm publish of the tarball\n${output(r)}`);
      assert.ok(!r.stderr.includes(GUARD_MESSAGE), `case 4: no guard message\n${output(r)}`);
      assert.deepEqual(putsSince(mark).map((p) => p.url), [FIXTURE_PATH], 'case 4: exactly one PUT, of the fixture');
      const doc = registry.puts.at(-1);
      assert.equal(registry.puts.length, before + 1);
      assert.equal(doc.name, FIXTURE);
      assert.deepEqual(doc['dist-tags'], { 'guard-test': FIXTURE_VERSION });
      assert.deepEqual(Object.keys(doc.versions), [FIXTURE_VERSION]);
    });

    // 5. The guard string itself, through sh -c: exit 1 with the message.
    await t.test('case 5: the guard string through sh -c exits 1 with the message', async () => {
      const r = await runCommand('sh', ['-c', PUBLISH_GUARD], { env: { PATH: process.env.PATH }, cwd: base });
      assert.equal(r.code, 1, `case 5: the guard through sh -c\n${output(r)}`);
      assert.ok(r.stderr.includes(GUARD_MESSAGE), `case 5: the guard message\n${output(r)}`);
    });

    // 6. Every request reached the stand-in itself and asked for the fixture or an npm endpoint.
    await t.test('case 6: every request reached the stand-in and asked for the fixture', () => {
      t.diagnostic(`stand-in log: ${registry.log.map((q) => `${q.method} ${q.url} (Host ${q.host})`).join(', ')}`);
      assert.ok(registry.log.length > 0, 'the stand-in logged the requests of case 4');
      for (const req of registry.log) {
        assert.equal(req.host, registry.host, `a request with another Host: ${JSON.stringify(req)}`);
        assert.ok(req.url === FIXTURE_PATH || (req.method === 'GET' && req.url.startsWith('/-/')), `an unexpected request: ${JSON.stringify(req)}`);
      }
    });
  } finally {
    await registry.close();
    rmSync(base, { recursive: true, force: true });
  }
});

// The guard message points at README "Releasing"; its subsection "GitHub Packages" explains the guard.
test('the guard message names README, Releasing, and that section explains prepublishOnly', () => {
  assert.ok(PUBLISH_GUARD.includes('README, Releasing'));
  const readme = readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const releasing = /^### Releasing\n([\s\S]*?)(?=^### |^## |(?![\s\S]))/m.exec(readme)?.[1];
  assert.ok(releasing, 'README has the section ### Releasing');
  const packages = /^#### GitHub Packages\n([\s\S]*?)(?=^#### |(?![\s\S]))/m.exec(releasing)?.[1];
  assert.ok(packages, 'Releasing has the subsection #### GitHub Packages');
  assert.ok(packages.includes('`prepublishOnly`'), 'GitHub Packages names prepublishOnly');
});
