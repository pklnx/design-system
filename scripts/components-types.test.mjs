// The declarations project/components/index.d.ts must track src/components.jsx (pklnx/design-system-legacy#28).
// The public API of the bundle is the object assigned to `window.Pklnx` at the end of components.jsx;
// the declarations are `export declare function <Name>`. The Carbon part is hand-written; the part of
// the component library (#4) is the block that scripts/build.mjs generates from src/ui/index.d.ts
// between its markers. These tests compare the two lists and fail on a name that exists on one side
// only, and on a type name declared twice (the Carbon types that collided with the library's, such as
// ButtonProps, carry the Carbon prefix). The same is checked for the icon names and the status names,
// which are string unions in the declarations and object keys or lists in the sources.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DTS_BLOCK_END, DTS_BLOCK_START, dtsBlock } from './ui-build.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

const sortedUnique = (list) => [...new Set(list)].sort();
const names = (text) => text.split(',').map((s) => s.trim()).filter(Boolean);

// The names of the object literal in `window.Pklnx = Object.assign(window.Pklnx || {}, { A, B })`.
function windowExports(jsx) {
  const m = /window\.Pklnx\s*=\s*Object\.assign\(\s*window\.Pklnx \|\| \{\}\s*,\s*\{([^}]*)\}\s*\)/.exec(jsx);
  assert.ok(m, 'components.jsx: no `window.Pklnx = Object.assign(window.Pklnx || {}, { ... })` found');
  return names(m[1]);
}

// `export function Name` in the source.
const exportedFunctions = (jsx) => [...jsx.matchAll(/^export function (\w+)/gm)].map((m) => m[1]);

// The names components.jsx imports from the component library: `import { A, B } from '../ui/index.js';`.
const libraryImports = (jsx) => names(/^import \{([^}]*)\} from '\.\.\/ui\/index\.js';/m.exec(jsx)?.[1] ?? '');

// Every top-level type, interface, function and const name the declarations declare, with repeats.
const declaredNames = (dts) => [...dts.matchAll(/^export (?:declare )?(?:interface|type|function|const) (\w+)/gm)].map((m) => m[1]);

// `export declare function Name` in the declarations.
const declaredFunctions = (dts) => [...dts.matchAll(/^export declare function (\w+)/gm)].map((m) => m[1]);

// The members of `export type <Name> = 'a' | 'b';`.
function unionMembers(dts, typeName) {
  const m = new RegExp(`^export type ${typeName} = ([^;]*);`, 'm').exec(dts);
  assert.ok(m, `index.d.ts: no \`export type ${typeName} = ...;\``);
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
}

// The keys of `const <name> = { ... };` in the source (top-level object literal of simple keys).
function objectKeys(jsx, name) {
  const m = new RegExp(`^const ${name} = \\{([\\s\\S]*?)^\\};`, 'm').exec(jsx);
  assert.ok(m, `components.jsx: no \`const ${name} = { ... };\``);
  return [...m[1].matchAll(/(?:^|,)\s*(?:'([^']+)'|([A-Za-z_]\w*))\s*:/g)].map((x) => x[1] || x[2]);
}

const jsx = read('src/components.jsx');
const dts = read('project/components/index.d.ts');

test('index.d.ts declares exactly the names components.jsx puts on window.Pklnx', () => {
  const source = sortedUnique(windowExports(jsx));
  const declared = sortedUnique(declaredFunctions(dts));
  assert.ok(source.length > 0);
  assert.deepEqual(
    declared.filter((n) => !source.includes(n)),
    [],
    'declared in index.d.ts but not exported by components.jsx',
  );
  assert.deepEqual(
    source.filter((n) => !declared.includes(n)),
    [],
    'exported by components.jsx but not declared in index.d.ts',
  );
});

test('every `export function` of components.jsx and every name it imports from ui/ is on window.Pklnx, and no name is listed twice', () => {
  assert.ok(libraryImports(jsx).includes('Button'), 'components.jsx imports the library');
  assert.deepEqual(sortedUnique([...exportedFunctions(jsx), ...libraryImports(jsx)]), sortedUnique(windowExports(jsx)));
  assert.deepEqual(exportedFunctions(jsx).filter((n) => libraryImports(jsx).includes(n)), [], 'no Carbon component has the name of a library component');
  assert.equal(new Set(windowExports(jsx)).size, windowExports(jsx).length);
  assert.equal(new Set(declaredFunctions(dts)).size, declaredFunctions(dts).length);
});

// A component (a capitalized name) declares its props; a function that is no component (createToastQueue of
// #4 part 6) declares its options as `<Name>Options`, the name capitalized.
test('every declared component has a Props interface or type of the same name, every other function an Options one', () => {
  const functions = declaredFunctions(dts).filter((n) => /^[a-z]/.test(n));
  assert.deepEqual(functions, ['createToastQueue'], 'the functions on window.Pklnx that are no component');
  for (const name of declaredFunctions(dts)) {
    const type = /^[a-z]/.test(name) ? `${name[0].toUpperCase()}${name.slice(1)}Options` : `${name}Props`;
    assert.match(dts, new RegExp(`^export (interface|type) ${type}\\b`, 'm'), `${name}: no \`export interface ${type}\``);
  }
});

test('no type, interface, function or const name is declared twice in index.d.ts', () => {
  const all = declaredNames(dts);
  assert.ok(all.includes('CarbonButtonProps') && all.includes('ButtonProps'), 'both parts are read');
  assert.deepEqual(all.filter((n, i) => all.indexOf(n) !== i), []);
  assert.deepEqual(declaredNames('export interface AProps {}\nexport type AProps = {};\nexport declare function A(p: AProps): R;'), ['AProps', 'AProps', 'A']);
});

// The library's part is generated from src/ui/index.d.ts and src/ui/icons.list.json (scripts/ui-build.mjs).
test('the generated block of index.d.ts is the shared part of src/ui/index.d.ts and the library icon names', () => {
  const start = dts.indexOf(DTS_BLOCK_START);
  const end = dts.indexOf(DTS_BLOCK_END);
  assert.ok(start > 0 && end > start, 'one block');
  assert.equal(dts.indexOf(DTS_BLOCK_START, start + 1), -1, 'only one block');
  const icons = JSON.parse(read('src/ui/icons.list.json'));
  assert.equal(dts.slice(start, end + DTS_BLOCK_END.length + 1), dtsBlock(read('src/ui/index.d.ts'), icons));
  assert.deepEqual(unionMembers(dts, 'IconName'), icons);
});

// The star is no icon since pklnx/design-system-legacy#91 (only the wordmark's dot): CarbonIconName is exactly ICONS, and CarbonIcon
// has no branch of its own for a name outside ICONS. The library's IconName has no star either.
test('CarbonIconName in index.d.ts is the key set of ICONS in components.jsx, without star', () => {
  assert.deepEqual(sortedUnique(unionMembers(dts, 'CarbonIconName')), sortedUnique(objectKeys(jsx, 'ICONS')));
  assert.ok(!unionMembers(dts, 'CarbonIconName').includes('star'), 'CarbonIconName has no star');
  assert.ok(!unionMembers(dts, 'IconName').includes('star'), 'IconName has no star');
  assert.doesNotMatch(jsx, /name === ['"]star['"]/, 'CarbonIcon has no star branch');
});

test('Status in index.d.ts is the key set of STATUS in components.jsx', () => {
  assert.deepEqual(sortedUnique(unionMembers(dts, 'Status')), sortedUnique(objectKeys(jsx, 'STATUS')));
});

// The parsers themselves, on small inputs: a mutation test needs them to see a one-sided change.
test('the parsers read the shapes of components.jsx and index.d.ts', () => {
  assert.deepEqual(windowExports('window.Pklnx = Object.assign(window.Pklnx || {}, { A, B });'), ['A', 'B']);
  assert.deepEqual(exportedFunctions('export function A() {}\nfunction b() {}\nexport function C() {}'), ['A', 'C']);
  assert.deepEqual(libraryImports("import React from 'react';\nimport { A, B } from '../ui/index.js';"), ['A', 'B']);
  assert.deepEqual(declaredFunctions('export declare function A(p: P): R;\nexport interface AProps {}'), ['A']);
  assert.deepEqual(unionMembers("export type T = 'a' | 'b-c';", 'T'), ['a', 'b-c']);
  assert.deepEqual(objectKeys("const K = {\n  a: A, 'b-c': B,\n  d: D,\n};", 'K'), ['a', 'b-c', 'd']);
  assert.throws(() => windowExports('nothing'), /no `window\.Pklnx/);
});
