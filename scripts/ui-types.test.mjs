// The type declarations of the component library (pklnx/design-system-legacy#92, plan "Tests", types): TypeScript
// (the exact devDependency) checks scripts/fixtures/ui-types/consumer.tsx with `--noEmit --strict`. The
// fixture imports `@pklnx/design-system/ui` by the package's own name, so `exports` and its `types`
// condition resolve ui/index.d.ts as a consumer's TypeScript does; it uses every export with typical
// props and has one @ts-expect-error per required prop and per wrong value, which fails as "unused"
// when a declaration loses a requirement. No network; tsc reads only the fixture, ui/ and @types/react.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const FIXTURE = 'scripts/fixtures/ui-types';

test('ui-types: tsc --noEmit --strict accepts the consumer fixture, and every @ts-expect-error in it is needed', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.devDependencies.typescript, '7.0.2');
  assert.equal(JSON.parse(read('node_modules/typescript/package.json')).version, '7.0.2');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), '--noEmit', '--strict', '-p', FIXTURE], { cwd: ROOT, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.error, undefined, String(r.error));
  assert.equal(`${r.stdout}${r.stderr}`.trim(), '', 'no diagnostics');
  assert.equal(r.status, 0);
});

test('ui-types: the fixture imports every export of ui/index.js except the named icons (five of them stand for the 61)', async () => {
  const src = read(`${FIXTURE}/consumer.tsx`);
  const imported = [...src.matchAll(/^import (?:type )?\{([^}]*)\} from '@pklnx\/design-system\/ui';/gm)].flatMap((m) => m[1].split(',').map((s) => s.trim()).filter(Boolean));
  const exports = Object.keys(await import('../ui/index.js'));
  const icons = exports.filter((n) => /Icon$/.test(n) && n !== 'Icon');
  assert.deepEqual(exports.filter((n) => !icons.includes(n) && !imported.includes(n)), []);
  assert.ok(imported.filter((n) => icons.includes(n)).length >= 5);
  const expectErrors = [...src.matchAll(/@ts-expect-error/g)].length;
  assert.ok(expectErrors >= 12, `${expectErrors} @ts-expect-error lines`);
  const config = JSON.parse(read(`${FIXTURE}/tsconfig.json`));
  assert.equal(config.compilerOptions.strict, true);
  assert.equal(config.compilerOptions.moduleResolution, 'bundler', 'resolves the package exports with their conditions');
});
