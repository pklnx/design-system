// The build of the component library ui/ (pklnx/design-system-legacy#92, plan A2), as pure functions; scripts/build.mjs
// reads the sources, calls these and writes the results:
//   - UI_CSS_ORDER, resolveCustomMedia: ui/pklnx-ui.css from src/ui/*.css in a fixed order, the custom
//     media (--pklnx-compact) and (--pklnx-medium) replaced by the breakpoints of theme/foundation.json
//   - importProblems: the imports a ui/ module may have (bare: UI_BARE_IMPORTS; relative: with .js)
//   - purityProblems: every forwardRef or memo call of a ui/ module carries /* @__PURE__ */ (issue 124)
//   - iconNodes, iconsModule: ui/icons.js, the Lucide icons of src/ui/icons.list.json as data, with the
//     named components (<Name>Icon) and the by-name Icon
//   - uiDts, projectDts: ui/index.d.ts from src/ui/index.d.ts plus the icon names, and the generated block
//     of project/components/index.d.ts (the part of the declarations that is on window.Pklnx)
// No file access here.

export const UI_CSS_ORDER = ['base.css', 'Icon.css', 'Button.css', 'Card.css', 'SegmentedControl.css', 'Popover.css', 'Menu.css', 'Dialog.css', 'Field.css', 'SearchField.css', 'Select.css', 'Checkbox.css', 'RadioGroup.css', 'Switch.css'];
export const UI_BARE_IMPORTS = ['react', 'react/jsx-runtime', 'react-dom', 'react-aria-components'];
export const DTS_PACKAGE_ONLY = '// --- package only (not on window.Pklnx) ---';
export const DTS_BLOCK_START = '// --- generated from src/ui/index.d.ts ---';
export const DTS_BLOCK_END = '// --- end of the block generated from src/ui/index.d.ts ---';

// search -> Search, trash-2 -> Trash2, text-align-start -> TextAlignStart (the lucide-react export names).
export const pascal = (name) => name.split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join('');
export const iconComponentName = (name) => `${pascal(name)}Icon`;

// Replaces the custom media `(--pklnx-<breakpoint>)` in the preludes of @media rules with
// `(max-width: <value>)`; throws on a custom media without a value and on any custom media left over.
// (Outside @media, `(--x)` is part of var(--x) and stays.)
export function resolveCustomMedia(css, breakpoints) {
  return css.replace(/@media\b[^{;]*/g, (prelude) => {
    const out = prelude.replace(/\(\s*--pklnx-([a-z0-9-]+)\s*\)/g, (m, name) => {
      if (!Object.hasOwn(breakpoints, name)) throw new Error(`ui css: no breakpoint ${name} for ${m}`);
      return `(max-width: ${breakpoints[name]})`;
    });
    const left = /\(\s*--[\w-]+\s*\)/.exec(out);
    if (left) throw new Error(`ui css: custom media left over: ${left[0]}`);
    return out;
  });
}

// The module specifiers of an ES module's static imports, re-exports and dynamic imports.
export function importsOf(code) {
  const specs = [];
  for (const m of code.matchAll(/(?:^|[\s;}])(?:import|export)\s*(?:[\w*${}\s,]*?\s*from\s*)?["']([^"']+)["']/g)) specs.push(m[1]);
  for (const m of code.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) specs.push(m[1]);
  return specs;
}

// The problems of a ui/ module's imports: a bare import outside UI_BARE_IMPORTS, a relative import
// without `.js`, any other specifier.
export function importProblems(code, file) {
  const problems = [];
  for (const s of importsOf(code)) {
    if (s.startsWith('./') || s.startsWith('../')) {
      if (!s.endsWith('.js')) problems.push(`${file}: relative import without .js: ${s}`);
    } else if (!UI_BARE_IMPORTS.includes(s)) problems.push(`${file}: import of ${s} (allowed: ${UI_BARE_IMPORTS.join(', ')})`);
  }
  return problems;
}

// The forwardRef and memo calls of a ui/ module without a /* @__PURE__ */ annotation (issue 124). A
// component made at the top level by such a call is a call expression with possible side effects to a
// bundler, so it stays in every bundle that imports anything from its module; with the annotation the
// bundler drops it when it is unused. The sources carry the annotation (`export const X = /* @__PURE__ */
// forwardRef(...)`) and esbuild's transform keeps it; the build fails on a call without it.
export function purityProblems(code, file) {
  const problems = [];
  for (const m of code.matchAll(/(\/\*\s*[#@]__PURE__\s*\*\/\s*)?\b((?:React\.)?(?:forwardRef|memo))\s*\(/g)) {
    if (!m[1]) problems.push(`${file}: ${m[2]}(...) without /* @__PURE__ */, so bundlers keep the component when it is unused`);
  }
  return problems;
}

// The root attributes every Lucide icon of lucide-react has (rendered with its defaults). A change in
// a lucide-react release fails the build instead of silently changing how the icons are drawn.
const LUCIDE_ROOT = { xmlns: 'http://www.w3.org/2000/svg', width: '24', height: '24', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };
const SHAPES = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse']);
const ATTRS = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'width', 'height', 'points']);
const attrsOf = (text) => Object.fromEntries([...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));

// The child elements of a rendered Lucide <svg> as [tag, attributes] pairs; throws on anything the
// library's SvgIcon would not draw the same way. A shape may be filled with currentColor (the dot of
// key-round); every attribute name is also its React prop name.
export function iconNodes(svg, name = 'icon') {
  const root = /^<svg\b([^>]*)>([\s\S]*)<\/svg>$/.exec(svg.trim());
  if (!root) throw new Error(`${name}: not one <svg> element`);
  const rootAttrs = attrsOf(root[1]);
  for (const [k, v] of Object.entries(LUCIDE_ROOT)) if (rootAttrs[k] !== v) throw new Error(`${name}: <svg ${k}="${rootAttrs[k]}">, expected "${v}"`);
  const extra = Object.keys(rootAttrs).filter((k) => !(k in LUCIDE_ROOT) && k !== 'class');
  if (extra.length) throw new Error(`${name}: unexpected <svg> attributes ${extra.join(', ')}`);
  const nodes = [];
  const rest = root[2].replace(/<(\w+)\b([^>]*?)\s*(?:\/>|><\/\1>)/g, (m, tag, attrs) => {
    if (!SHAPES.has(tag)) throw new Error(`${name}: unexpected element <${tag}>`);
    const a = attrsOf(attrs);
    for (const k of Object.keys(a)) if (!ATTRS.has(k) && !(k === 'fill' && a[k] === 'currentColor')) throw new Error(`${name}: unexpected attribute ${k}="${a[k]}" on <${tag}>`);
    nodes.push([tag, a]);
    return '';
  });
  if (rest.trim() !== '' || nodes.length === 0) throw new Error(`${name}: could not read the shapes (left: ${rest.trim().slice(0, 40)})`);
  return nodes;
}

// The source of ui/icons.js (before the esbuild transform): the licence as a legal comment, the shapes
// as data, one function component per icon and the by-name Icon.
export function iconsModule(list, nodesByName, { license, version }) {
  if (/\*\//.test(license)) throw new Error('the Lucide licence text contains */');
  const v = (name) => `$${name.replace(/-/g, '_')}`;
  let s = `/*! Lucide icons from lucide-react ${version}, drawn as data (design-system #4). Generated by scripts/build.mjs from src/ui/icons.list.json. Do not edit.\nThe licence of lucide-react:\n\n${license.trim()}\n*/\n`;
  s += `import { jsx } from 'react/jsx-runtime';\nimport { SvgIcon } from './internal/SvgIcon.js';\n\n`;
  for (const name of list) s += `const ${v(name)} = ${JSON.stringify(nodesByName[name])};\n`;
  s += '\n';
  for (const name of list) s += `export function ${iconComponentName(name)}(props) {\n  return jsx(SvgIcon, { ...props, nodes: ${v(name)} });\n}\n`;
  s += `\nconst ICONS = {\n${list.map((name) => `  ${JSON.stringify(name)}: ${v(name)},`).join('\n')}\n};\n\n`;
  s += `// The icon of \`name\`, or nothing for a name that is not in the list. It holds every icon; apps import the named ones.\nexport function Icon({ name, ...props }) {\n  const nodes = Object.hasOwn(ICONS, name) ? ICONS[name] : null;\n  return nodes ? jsx(SvgIcon, { ...props, nodes }) : null;\n}\n`;
  return s;
}

// src/ui/index.d.ts split at the package-only marker: [the part that is also on window.Pklnx, the rest].
export function splitDts(src) {
  const parts = src.split(DTS_PACKAGE_ONLY);
  if (parts.length !== 2) throw new Error(`src/ui/index.d.ts: expected the marker "${DTS_PACKAGE_ONLY}" once, found it ${parts.length - 1} times`);
  return parts;
}

export const iconNameType = (list) => `/** The names of the Lucide icons (src/ui/icons.list.json). */\nexport type IconName = ${list.map((n) => `'${n}'`).join(' | ')};\n`;

// ui/index.d.ts: src/ui/index.d.ts, then IconName and the named icons.
export function uiDts(src, list) {
  splitDts(src);
  return `${src.trimEnd()}\n\n// --- generated from src/ui/icons.list.json ---\n${iconNameType(list)}${list.map((n) => `export declare const ${iconComponentName(n)}: (props: NamedIconProps) => React.ReactElement;\n`).join('')}`;
}

// The block project/components/index.d.ts carries between the markers: the shared part of
// src/ui/index.d.ts without its imports and its header comment, and IconName.
export function dtsBlock(src, list) {
  const [shared] = splitDts(src);
  const body = shared.split('\n').filter((l) => !/^import\b/.test(l)).join('\n').replace(/^\/\*\*[^\n]*\*\/\n/, '').trim();
  return `${DTS_BLOCK_START}\n${body}\n\n${iconNameType(list)}${DTS_BLOCK_END}\n`;
}

// project/components/index.d.ts with the block replaced (or appended when there is none yet).
export function projectDts(current, block) {
  const start = current.indexOf(DTS_BLOCK_START);
  const end = current.indexOf(DTS_BLOCK_END);
  if (start < 0 && end < 0) return `${current.trimEnd()}\n\n${block}`;
  if (start < 0 || end < start) throw new Error('project/components/index.d.ts: broken generated block markers');
  return current.slice(0, start) + block + current.slice(end + DTS_BLOCK_END.length + 1);
}
