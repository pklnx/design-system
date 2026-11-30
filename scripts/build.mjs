// Builds everything from the Carbon packages, theme/brand.json and theme/foundation.json:
//   theme/          the Carbon theme for code (CSS and SCSS overrides, tokens as JSON) and the
//                   foundation of #4 (theme/pklnx.css, theme/pklnx-fonts.css, theme/pklnx-tokens.json)
//   ui/             the component library of #4 (scripts/ui-build.mjs): one ES module per source of src/ui/,
//                   ui/icons.js (Lucide), ui/pklnx-ui.css and ui/index.d.ts
//   project/        the files of the claude.ai Design System artifact
// Run: npm run build   (the logo is built before it: scripts/build_logo.py; npm run build:all runs every step in order)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';
import * as esbuild from 'esbuild';
import { noteFor, samples } from './token-notes.mjs';
import { blueSwap, contrastReport, deriveScale, logoColour, visited } from './palette.mjs';
import { PREFIX, foundationBridge, foundationCss, foundationFontsCss, foundationReport, foundationTokens, resolveFoundation } from './foundation.mjs';
import { UI_CSS_HEADER, UI_CSS_ORDER, dtsBlock, iconNodes, iconsModule, importProblems, pascal, projectDts, purityProblems, resolveCustomMedia, stripCssFile, uiDts } from './ui-build.mjs';

const require = createRequire(import.meta.url);
const themes = require('@carbon/themes');
const type = require('@carbon/type');
const layout = require('@carbon/layout');

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const P = (...p) => path.join(ROOT, ...p);
const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const brand = JSON.parse(fs.readFileSync(P('theme/brand.json'), 'utf8'));
const kebab = themes.formatTokenName;

// ---------------------------------------------------------------- colors
// Every Carbon color token for White (light) and G100 (dark), theme and component tokens.
const THEMES = { light: { carbon: themes.white, key: 'whiteTheme', cls: 'cds--white' }, dark: { carbon: themes.g100, key: 'g100', cls: 'cds--g100' } };
const isColor = (v) => typeof v === 'string' && /^(#|rgba?\()/i.test(v.trim());
const all = { light: {}, dark: {} };
for (const [id, t] of Object.entries(THEMES)) {
  for (const [k, v] of Object.entries(t.carbon)) if (isColor(v)) all[id][kebab(k)] = v.toLowerCase();
  for (const group of ['buttonTokens', 'notificationTokens', 'contentSwitcherTokens', 'tagTokens', 'statusTokens']) {
    for (const [k, v] of Object.entries(themes[group])) if (isColor(v[t.key])) all[id][kebab(k)] = v[t.key].toLowerCase();
  }
}

// Brand: Carbon's interactive Blue becomes the scale derived from the palette of theme/brand.json
// (scripts/palette.mjs), step for step: blueNN -> step NN, blueNNHover -> hover NN.
const scale = deriveScale(brand);
const swap = blueSwap(scale);

// The foundation of #4 (scripts/foundation.mjs), resolved here and checked with the brand pairs
// below, before any theme file is written.
const INTER = P('node_modules/@fontsource-variable/inter');
const foundation = resolveFoundation(JSON.parse(fs.readFileSync(P('theme/foundation.json'), 'utf8')), brand, scale, { unicode: JSON.parse(fs.readFileSync(path.join(INTER, 'unicode.json'), 'utf8')) });
const foundationNote = (name) => {
  const n = noteFor(name);
  if (/^Carbon token/.test(n)) throw new Error(`token-notes.mjs: no note for ${name}`);
  return n;
};
// Status, syntax, AI, tags and data colors keep their Carbon meaning. `notification-background-info` is
// the info status color, so it stays Blue; `notification-action-tertiary-inverse*` (G100) is a tertiary
// button inside an inverse notification, so it follows the buttons to the brand (pklnx/design-system-legacy#30).
const keep = /^(support-|syntax-|ai-|tag-|status-|notification-background-info)/;
const changed = { light: {}, dark: {} };
for (const id of ['light', 'dark']) {
  for (const [name, v] of Object.entries(all[id])) {
    if (keep.test(name)) continue;
    if (swap[v]) { all[id][name] = swap[v]; changed[id][name] = swap[v]; }
  }
}
// Role overrides (brand.json `roles`): tokens whose step-for-step value is too weak for their
// ground take an explicit step (pklnx/design-system-legacy#90). Only a token the swap changed can take one.
for (const id of ['light', 'dark']) {
  for (const [name, step] of Object.entries(brand.roles[id])) {
    if (!(name in changed[id])) throw new Error(`roles.${id}.${name}: not a token the brand changes`);
    if (!scale.step[step]) throw new Error(`roles.${id}.${name}: no step ${step}`);
    all[id][name] = scale.step[step]; changed[id][name] = scale.step[step];
  }
}
// Visited links: the second accent (orchid), as Carbon's own visited colour is Purple next to Blue links.
const visitedColours = visited(brand, scale);
for (const id of ['light', 'dark']) for (const [n, v] of Object.entries(visitedColours[id])) { all[id][n] = v; changed[id][n] = v; }
// The star of the logo: the dot of the wordmark, a palette colour (brand.json `logo`, pklnx/design-system-legacy#91).
const star = { light: logoColour(brand, brand.logo.light.star), dark: logoColour(brand, brand.logo.dark.star) };
for (const id of ['light', 'dark']) { all[id].star = star[id]; changed[id].star = star[id]; }

// Tokens the design system page lists (the rest stay in the bundle as plain Carbon values).
const listed = (n) => !/^(syntax-|ai-|chat-|tag-|status-)/.test(n);
const order = Object.keys(all.light).filter(listed);
// Group order on the page: by stem, Carbon's own reading order.
const stems = ['background', 'layer', 'field', 'border', 'text', 'link', 'icon', 'support', 'focus', 'interactive', 'highlight', 'button', 'notification', 'content', 'overlay', 'shadow', 'skeleton', 'toggle', 'star'];
const stemOf = (n) => stems.findIndex((s) => n === s || n.startsWith(s + '-'));
order.sort((a, b) => (stemOf(a) - stemOf(b)) || 0);

// ---------------------------------------------------------------- contrast check
// The pairs are in scripts/palette.mjs. A failing pair whose foreground or ground the brand set
// fails the build; a failing pair of untouched Carbon values is reported and noted in tokens.json.
const report = contrastReport(all, changed);
write(P('theme/contrast-report.json'), JSON.stringify(report, null, 1) + '\n');
const failing = report.filter((r) => !r.ok);
const brandFailing = failing.filter((r) => r.brand);
if (brandFailing.length) {
  console.error('contrast: brand pairs below target: ' + brandFailing.map((f) => `${f.theme} ${f.fg}/${f.ground} ${f.ratio} < ${f.min}`).join('; '));
  process.exit(1);
}
// A failing FOUNDATION_PAIRS pair fails the build like a failing brand pair (the pairs: scripts/foundation.mjs).
const foundationFailing = foundationReport(foundation).filter((r) => !r.ok);
if (foundationFailing.length) {
  console.error('contrast: foundation pairs below target: ' + foundationFailing.map((f) => `${f.theme} ${f.fg}/${f.ground} ${f.ratio} < ${f.min}`).join('; '));
  process.exit(1);
}

// ---------------------------------------------------------------- type
const sansStack = type.fontFamilies.sans;
const monoStack = type.fontFamilies.mono;
const styleOf = (key, extra = {}) => {
  const s = type.styles[key];
  const o = { fontSize: s.fontSize, lineHeight: Number(s.lineHeight.toFixed ? s.lineHeight.toFixed(5) : s.lineHeight), fontWeight: s.fontWeight };
  if (s.letterSpacing && s.letterSpacing !== 0) o.letterSpacing = s.letterSpacing;
  return Object.assign(o, extra);
};
const typeGroups = [
  { name: 'Headings', family: 'sans', styles: [
    ['heading-07', 'heading07', 'Infrastruktur, die läuft', 'Largest heading: page hero, title page. One per page.'],
    ['heading-06', 'heading06', 'Mailserver und Backups', 'Hero on sub pages, large figures.'],
    ['heading-05', 'heading05', 'Leistungen', 'Page titles.'],
    ['heading-04', 'heading04', 'Hosting für kleine Unternehmen', 'Section titles.'],
    ['heading-03', 'heading03', 'hermes.pklnx.space', 'Titles of tiles and dialogs.'],
    ['heading-compact-02', 'headingCompact02', 'Rechnung 2026-014', 'Small heading in dense areas, table headers in documents.'],
    ['heading-compact-01', 'headingCompact01', 'Leistungszeitraum', 'Smallest heading: form groups, column headers.'],
  ] },
  { name: 'Text', family: 'sans', styles: [
    ['body-02', 'body02', 'Ich betreibe Mailserver, Backups und Hosting für kleine Unternehmen in Lippstadt und Umgebung.', 'Body copy on web pages. At most 68 characters per line.'],
    ['body-01', 'body01', 'Die Sicherung läuft jede Nacht und wird 30 Tage aufbewahrt.', 'Body copy in dense areas, tile text, invoice items.'],
    ['body-compact-02', 'bodyCompact02', 'Anfrage senden', 'Single-line 16px text: large buttons, navigation.'],
    ['body-compact-01', 'bodyCompact01', 'Leistungen ansehen', 'Single-line UI text: buttons, menus, table cells.'],
    ['label-01', 'label01', 'Rechnungsnummer', 'Field labels, metadata, column labels.'],
    ['helper-text-01', 'helperText01', 'Vollständige Domain, zum Beispiel firma.de', 'Helper text below fields.'],
    ['legal-01', 'legal01', 'Steuernummer [STEUERNUMMER] · USt-IdNr. [UST-ID]', 'Small print, footers, bank details. Not below 7 pt in print.'],
  ] },
  { name: 'Code', family: 'mono', styles: [
    ['code-02', 'code02', 'restic -r s3:backup backup /srv', 'Code blocks.'],
    ['code-01', 'code01', 'hermes.pklnx.space', 'Host names, paths and commands in running text.'],
  ] },
];
const typeTokens = {
  fonts: [
    ['IBM Plex Sans', 'IBMPlexSans-Light.woff2', '300', 'plex-sans'],
    ['IBM Plex Sans', 'IBMPlexSans-Regular.woff2', '400', 'plex-sans'],
    ['IBM Plex Sans', 'IBMPlexSans-Italic.woff2', '400', 'plex-sans', 'italic'],
    ['IBM Plex Sans', 'IBMPlexSans-SemiBold.woff2', '600', 'plex-sans'],
    ['IBM Plex Mono', 'IBMPlexMono-Regular.woff2', '400', 'plex-mono'],
    ['IBM Plex Mono', 'IBMPlexMono-SemiBold.woff2', '600', 'plex-mono'],
  ].map(([family, file, weight, pkg, style]) => {
    const src = P('node_modules/@ibm', pkg, 'fonts/complete/woff2', file);
    fs.mkdirSync(P('project/fonts'), { recursive: true });
    fs.copyFileSync(src, P('project/fonts', file));
    const f = { family, file: `fonts/${file}`, weight };
    if (style) f.style = style;
    return f;
  }),
  families: { sans: sansStack.replace(/'/g, '"'), mono: monoStack.replace(/'/g, '"') },
  groups: typeGroups.map((g) => ({ name: g.name, family: g.family, styles: g.styles.map(([name, key, sample, usage]) => ({ name, ...styleOf(key), sample, usage })) })),
};
// The brand's one own style: the shell prompt heading.
typeTokens.groups[2].styles.push({ name: 'prompt', family: 'mono', fontSize: '1.75rem', lineHeight: 1.28572, fontWeight: 600, sample: '$ ls ./services', usage: 'Section headings as a shell prompt (component Prompt). The `$` in `star`.' });
// The foundation's type (#4) comes first: Inter from @fontsource-variable/inter (copied to
// project/fonts with its licence), the two families and the group `pklnx`. IBM Plex Mono is listed above.
const foundationFonts = foundation.fonts.filter((f) => f.from).map((f) => {
  fs.copyFileSync(P('node_modules', f.from), P('project/fonts', f.file));
  return { family: f.family, file: `fonts/${f.file}`, weight: f.weight, unicodeRange: f.unicodeRange };
});
typeTokens.fonts.unshift(...foundationFonts);
typeTokens.families = { ...foundation.type.families, ...typeTokens.families };
typeTokens.groups.unshift({ name: 'pklnx', family: `${PREFIX}sans`, styles: Object.entries(foundation.type.styles).map(([name, st]) => {
  const o = { name };
  if (st.family !== 'sans') o.family = `${PREFIX}${st.family}`;
  o.fontSize = st.fontSize;
  if (st.lineHeight !== undefined) o.lineHeight = st.lineHeight;
  o.fontWeight = st.fontWeight;
  if (st.letterSpacing !== '0') o.letterSpacing = st.letterSpacing;
  o.sample = samples[name];
  o.usage = foundationNote(name);
  if (!o.sample) throw new Error(`token-notes.mjs: no sample for ${name}`);
  return o;
}) });

// ---------------------------------------------------------------- spacing, size, radius
const spaceNotes = ['Hairline gaps, icon to badge.', 'Icon to text.', 'Tight groups, tag padding.', 'Vertical padding in fields.', 'Mobile page margin, padding of tiles and buttons.', 'Gap between items of a group.', 'Gap between tiles, desktop page margin.', 'Gap between groups.', 'Gap between sections on mobile.', 'Gap between sections on desktop.', 'Large section gap.', 'Top and bottom margin of the hero.', 'Largest gap, hero areas only.'];
// Each family lists the foundation's tokens (#4) first, then Carbon's.
const foundationFamily = (prefix) => Object.entries(foundation.shared).filter(([n]) => n.startsWith(PREFIX + prefix)).map(([name, value]) => ({ name, value, usage: foundationNote(name) }));
const spacing = { note: '`pklnx-space-*` are the foundation (#4; the name is the px value). Carbon\'s `spacing-01` to `spacing-13` hold for the Carbon components.', tokens: [
  ...foundationFamily('space-'),
  ...layout.spacing.map((v, i) => ({ name: `spacing-${String(i + 1).padStart(2, '0')}`, value: v, usage: spaceNotes[i] })),
] };
const sizeNotes = { XSmall: ['size-xs', 'Smallest control height: small tags.'], Small: ['size-sm', 'Compact buttons and fields in dense tables.'], Medium: ['size-md', 'Buttons and fields in forms.'], Large: ['size-lg', 'Default height for buttons and fields on the web, touch included.'], XLarge: ['size-xl', 'Large buttons in the hero.'], '2XLarge': ['size-2xl', 'Largest control height.'] };
const size = { note: '`pklnx-size-*` and `pklnx-focus-*` are the foundation (#4); `pklnx-size-header` is 54px in the compact layout (bundle.css). The Carbon control heights below hold for the Carbon components; touch targets there at least `size-lg`.', tokens: [
  ...foundationFamily('size-'), ...foundationFamily('focus-'),
  ...Object.entries(layout.sizes).map(([k, v]) => ({ name: sizeNotes[k][0], value: v, usage: sizeNotes[k][1] })),
  { name: 'icon-size-01', value: layout.iconSize01, usage: 'Icons next to text and in buttons.' },
  { name: 'icon-size-02', value: layout.iconSize02, usage: 'Icons on their own or in the header.' },
] };
const radius = { note: '`pklnx-radius-*` are the large radii of the foundation (#4). The Carbon components are square: `radius-none` for everything, rounding only for `radius-icon` and `radius-full`.', tokens: [
  ...foundationFamily('radius-'),
  { name: 'radius-none', value: '0px', usage: 'Default for everything: buttons, tiles, fields, code.' },
  { name: 'radius-icon', value: '22%', usage: 'App icon and favicon tile only.' },
  { name: 'radius-full', value: '9999px', usage: 'Avatar circle and status dot only.' },
] };

// The foundation's other families (#4): shadows per theme, the header blur, the disabled opacity.
const shadow = { note: 'Soft shadows of the foundation (#4), per theme. The Carbon components have no shadows except Carbon\'s own `shadow` colour for floating menus.', tokens: Object.keys(foundation.light).filter((n) => n.startsWith(`${PREFIX}shadow-`)).map((name) => ({ name, value: { dark: foundation.dark[name], light: foundation.light[name] }, usage: foundationNote(name) })) };
const blur = { tokens: foundationFamily('blur-') };
const opacity = { tokens: foundationFamily('opacity-') };

// ---------------------------------------------------------------- project/tokens.json
const foundationColors = Object.keys(foundation.colors.light).map((n) => PREFIX + n);
const colorTokens = [...foundationColors.map((name) => ({ name, value: { dark: foundation.dark[name], light: foundation.light[name] }, usage: foundationNote(name) })), ...order.map((name) => {
  const t = { name, value: { dark: all.dark[name], light: all.light[name] }, usage: noteFor(name) };
  const fail = failing.filter((f) => f.fg === name);
  if (fail.length) t.usage += ' Contrast below target: ' + fail.map((f) => `${f.ground} ${f.theme === 'dark' ? 'G100' : 'White'} ${f.ratio}:1`).join(', ') + ' (Carbon value, unchanged).';
  return t;
})];
const tokensJson = {
  name: brand.name,
  version: 1,
  color: { themes: [{ id: 'dark', name: 'G100 · Dark' }, { id: 'light', name: 'White · Paper' }], tokens: colorTokens },
  type: typeTokens,
  spacing,
  size,
  radius,
  shadow,
  blur,
  opacity,
  meta: { source: 'The pklnx foundation (pklnx-*, design-system #4) from github.com/pklnx/design-system, theme/foundation.json and theme/brand.json; Carbon Design System v11 (@carbon/themes ' + require('@carbon/themes/package.json').version + ', @carbon/type, @carbon/layout) with the pklnx customization of theme/brand.json. Generated by scripts/build.mjs.' },
};
write(P('project/tokens.json'), JSON.stringify(tokensJson, null, 1) + '\n');

// ---------------------------------------------------------------- project/tokens.css (as the page compiles it)
// A token without a value in a theme (Carbon's G100 has no notification-action-hover) gets no custom
// property there, rather than "undefined".
const decl = (obj) => Object.entries(obj).filter(([, v]) => v != null).map(([k, v]) => `  --${k}: ${v};`).join('\n');
const themed = (id) => Object.fromEntries([...colorTokens, ...shadow.tokens].map((t) => [t.name, t.value[id]]));
const flat = (fam) => Object.fromEntries(fam.tokens.map((t) => [t.name, t.value]));
let tcss = `/* ${brand.name} — generated from tokens.json */\n`;
tcss += `:root, [data-theme="dark"] {\n${decl(themed('dark'))}\n}\n[data-theme="light"] {\n${decl(themed('light'))}\n}\n`;
tcss += `:root {\n${decl({ ...flat(spacing), ...flat(size), ...flat(radius), ...flat(blur), ...flat(opacity), ...Object.fromEntries(Object.entries(typeTokens.families).map(([k, v]) => [`font-${k}`, v])) })}\n}\n`;
for (const g of typeTokens.groups) for (const s of g.styles) {
  const fam = s.family || g.family;
  // A style without a value for a property (the wordmark has no line height, Carbon's helper-text-01 no
  // weight) gets no declaration for it, rather than "undefined".
  const props = [['font-family', `var(--font-${fam})`], ['font-size', s.fontSize], ['line-height', s.lineHeight], ['font-weight', s.fontWeight], ['letter-spacing', s.letterSpacing || undefined]];
  tcss += `.${s.name} { ${props.filter(([, v]) => v != null).map(([k, v]) => `${k}: ${v};`).join(' ')} }\n`;
}
for (const f of typeTokens.fonts) tcss += `@font-face { font-family: "${f.family}"; src: url("${f.file}") format("woff2"); font-weight: ${f.weight}; font-style: ${f.style || 'normal'}; font-display: swap;${f.unicodeRange ? ` unicode-range: ${f.unicodeRange};` : ''} }\n`;
write(P('project/tokens.css'), tcss);

// ---------------------------------------------------------------- theme/ for code
// The tokens that differ from stock Carbon in either theme, to load after @carbon/styles.
// Both blocks set the same keys, each with its own theme's value (Carbon's where only the
// other theme changes it): the light selector includes :root, which also matches
// <html class="cds--g100">, so a key set only in the light block would leak into dark mode.
const overrideKeys = [...new Set([...Object.keys(changed.light), ...Object.keys(changed.dark)])].filter((k) => k !== 'star');
for (const id of ['light', 'dark']) for (const k of overrideKeys) if (!(k in all[id])) throw new Error(`token ${k} missing in ${id}`);
const overrides = (id) => Object.fromEntries(overrideKeys.map((k) => [k, all[id][k]]));
const overrideBlock = (id) => [...Object.entries(overrides(id)).map(([k, v]) => `  --cds-${k}: ${v};`), `  --pklnx-star: ${all[id].star};`].join('\n');
const themeCss = `/* pklnx Carbon theme: overrides on top of @carbon/styles. Load after Carbon's CSS.
   Generated by scripts/build.mjs from theme/brand.json. Do not edit. */
:root, .cds--white, [data-theme="light"] {\n${overrideBlock('light')}\n}
.cds--g100, [data-theme="dark"] {\n${overrideBlock('dark')}\n}
`;
write(P('theme/pklnx-carbon.css'), themeCss);
const scssMap = (id) => Object.entries(overrides(id)).map(([k, v]) => `  ${k}: ${v},`).join('\n');
write(P('theme/_index.scss'), `// pklnx Carbon theme for Sass. Generated by scripts/build.mjs. Do not edit.
//   @use '@carbon/styles/scss/themes';
//   @use '@pklnx/design-system/theme' as pklnx;
//   @use '@carbon/styles/scss/theme' with ($theme: pklnx.$g100);
// Component tokens (button, notification) do not follow a custom theme map in Sass:
// include pklnx.overrides-light / pklnx.overrides-dark on the element that carries the theme.
@use 'sass:map';
@use '@carbon/styles/scss/themes';

$overrides-white: (\n${scssMap('light')}\n);
$overrides-g100: (\n${scssMap('dark')}\n);

$star-white: ${star.light};
$star-g100: ${star.dark};

$white: map.merge(themes.$white, $overrides-white);
$g100: map.merge(themes.$g100, $overrides-g100);

@mixin overrides-light { @each $k, $v in $overrides-white { --cds-#{$k}: #{$v}; } --pklnx-star: #{$star-white}; }
@mixin overrides-dark { @each $k, $v in $overrides-g100 { --cds-#{$k}: #{$v}; } --pklnx-star: #{$star-g100}; }
`);
write(P('theme/tokens.json'), JSON.stringify({ light: all.light, dark: all.dark, changed }, null, 1) + '\n');
// The foundation for code (#4): the tokens as custom properties, the fonts, the tokens as data.
write(P('theme/pklnx.css'), foundationCss(foundation));
write(P('theme/pklnx-fonts.css'), foundationFontsCss(foundation));
write(P('theme/pklnx-tokens.json'), JSON.stringify(foundationTokens(foundation), null, 1) + '\n');

// ---------------------------------------------------------------- ui/ (the component library of pklnx/design-system-legacy#92, plan A2)
// One ES module per source file of src/ui/ (esbuild transform: JSX to react/jsx-runtime, no bundling, no
// minifying), ui/icons.js from lucide-react, ui/pklnx-ui.css (without the comments of the sources) and
// ui/index.d.ts. The build fails on an import a ui/ module may not have, on a forwardRef or memo call
// without /* @__PURE__ */ (issue 124) and on a file in ui/ it did not write (it removes nothing itself).
const uiOut = new Map();
const uiSources = (dir) => fs.readdirSync(P('src/ui', dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? uiSources(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const uiTransform = (code, file, banner = `// Generated by scripts/build.mjs from ${file}. Do not edit.`) => esbuild.transformSync(code, {
  loader: file.endsWith('.jsx') ? 'jsx' : 'js', jsx: 'automatic', format: 'esm', target: 'es2022', sourcefile: file, banner,
}).code;
for (const f of uiSources('').filter((f) => /\.jsx?$/.test(f))) {
  const out = f.replace(/\.jsx$/, '.js');
  uiOut.set(out, uiTransform(fs.readFileSync(P('src/ui', f), 'utf8'), `src/ui/${f}`));
}
// The icons: every name of src/ui/icons.list.json rendered with lucide-react, its shapes written as data.
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const lucide = require('lucide-react');
const lucidePkg = require('lucide-react/package.json');
const iconList = JSON.parse(fs.readFileSync(P('src/ui/icons.list.json'), 'utf8'));
if (new Set(iconList).size !== iconList.length) throw new Error('src/ui/icons.list.json: a name is listed twice');
const iconShapesUi = Object.fromEntries(iconList.map((name) => {
  const C = lucide[pascal(name)];
  if (!C) throw new Error(`src/ui/icons.list.json: lucide-react ${lucidePkg.version} has no icon ${name}`);
  return [name, iconNodes(renderToStaticMarkup(React.createElement(C)), name)];
}));
// No banner: the file starts with the licence (its legal comment names the generator).
uiOut.set('icons.js', uiTransform(iconsModule(iconList, iconShapesUi, { license: fs.readFileSync(P('node_modules/lucide-react/LICENSE'), 'utf8'), version: lucidePkg.version }), 'src/ui/icons.list.json', ''));
const uiProblems = [...uiOut].flatMap(([f, code]) => [...importProblems(code, `ui/${f}`), ...purityProblems(code, `ui/${f}`)]);
if (uiProblems.length) throw new Error(uiProblems.join('\n'));
// The styles, in UI_CSS_ORDER; every src/ui/*.css is listed there.
const uiCssFiles = uiSources('').filter((f) => f.endsWith('.css')).sort();
if (JSON.stringify(uiCssFiles) !== JSON.stringify([...UI_CSS_ORDER].sort())) throw new Error(`src/ui: the CSS files ${uiCssFiles.join(', ')} are not UI_CSS_ORDER (scripts/ui-build.mjs)`);
// Each file without its comments (stripped first, so text in a comment never reaches the custom media).
const uiCss = UI_CSS_HEADER
  + UI_CSS_ORDER.map((f) => resolveCustomMedia(stripCssFile(f, fs.readFileSync(P('src/ui', f), 'utf8')), foundation.breakpoints).trim()).join('\n\n') + '\n';
if (/<\/style/i.test(uiCss)) throw new Error('ui/pklnx-ui.css contains </style');
uiOut.set('pklnx-ui.css', uiCss);
const uiDtsSource = fs.readFileSync(P('src/ui/index.d.ts'), 'utf8');
uiOut.set('index.d.ts', uiDts(uiDtsSource, iconList));
const uiWalk = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? uiWalk(path.join(dir, e.name)) : [path.relative(P('ui'), path.join(dir, e.name))])) : []);
const uiStale = uiWalk(P('ui')).filter((f) => !uiOut.has(f));
if (uiStale.length) throw new Error(`ui/ holds files the build does not write: ${uiStale.join(', ')}. Remove them (git rm) and run the build again.`);
for (const [f, text] of uiOut) write(P('ui', f), text);
write(P('project/components/index.d.ts'), projectDts(fs.readFileSync(P('project/components/index.d.ts'), 'utf8'), dtsBlock(uiDtsSource, iconList)));

// ---------------------------------------------------------------- project/components/bundle.css
const carbonCss = sass.compile(P('src/carbon.scss'), { loadPaths: [P('node_modules')], style: 'compressed', silenceDeprecations: ['if-function', 'mixed-decls', 'global-builtin', 'import'], quietDeps: true }).css;
const bridge = order.map((n) => `--cds-${n}:var(--${n})`).join(';');
const rest = (id) => Object.entries(all[id]).filter(([n]) => !listed(n)).map(([n, v]) => `--cds-${n}:${v}`).join(';');
const pkCss = fs.readFileSync(P('src/pklnx.css'), 'utf8');
// The block colours of the cover (brand.json `logo.cover`, pklnx/design-system-legacy#91) as --pk-cover-<block>: the
// preview names the variables, the values stay in brand.json.
const cover = (id) => Object.entries(brand.logo.cover[id]).map(([k, v]) => `;--pk-cover-${k}:${logoColour(brand, v)}`).join('');
let bundleCss = `/* ${brand.name}: Carbon components with the pklnx theme. Colors come from tokens.css through the bridge below.
   Generated by scripts/build.mjs, do not edit. Carbon (c) IBM Corp., Apache-2.0. */
:root,[data-theme]{${bridge};--cds-font-family:var(--font-sans)}
${foundationBridge(foundation)}
:root,[data-theme="dark"]{color-scheme:dark;--cds-color-scheme:dark;${rest('dark')}${cover('dark')}}
[data-theme="light"]{color-scheme:light;--cds-color-scheme:light;${rest('light')}${cover('light')}}
${carbonCss}
${pkCss}
${uiCss}`;
if (/<\/style/i.test(bundleCss)) throw new Error('bundle.css contains </style');
write(P('project/components/bundle.css'), bundleCss);

// ---------------------------------------------------------------- project/components/bundle.js
const geo = JSON.parse(fs.readFileSync(P('theme/logo-geometry.json'), 'utf8'));
const globals = {
  name: 'globals',
  setup(b) {
    b.onResolve({ filter: /^(react|react-dom|react-dom\/client|react\/jsx-runtime)$/ }, (a) => ({ path: a.path, namespace: 'g' }));
    b.onLoad({ filter: /.*/, namespace: 'g' }, (a) => {
      if (a.path === 'react') return { contents: 'module.exports = window.React', loader: 'js' };
      if (a.path.startsWith('react-dom')) return { contents: 'module.exports = window.ReactDOM', loader: 'js' };
      return { contents: 'var R = window.React; function j(t, p, k) { var q = Object.assign({}, p); if (k !== undefined) q.key = k; return R.createElement(t, q); } module.exports = { jsx: j, jsxs: j, Fragment: R.Fragment };', loader: 'js' };
    });
  },
};
const built = await esbuild.build({
  entryPoints: [P('src/components.jsx')], bundle: true, format: 'iife', write: false, minify: true, target: 'es2019', metafile: true,
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', __PKLNX_LOGO__: JSON.stringify(geo) }, plugins: [globals], legalComments: 'none',
});
let js = built.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '\\x3C!--');
// The names on window.Pklnx: the library of #4 (from ui/), the brand parts, and the Carbon components that
// keep a Carbon* name where a new component took theirs (pklnx/design-system-legacy#92, A4; they go with #5).
const comps = ['Logo', 'Button', 'Card', 'SegmentedControl', 'AppearanceSwitch', 'Popover', 'DialogTrigger', 'Dialog', 'MenuTrigger', 'Menu', 'MenuItem', 'MenuSection', 'MenuSeparator', 'TextField', 'SearchField', 'Select', 'SelectItem', 'Checkbox', 'RadioGroup', 'Radio', 'Switch', 'List', 'ListItem', 'ListSection', 'Tabs', 'TabList', 'Tab', 'TabPanel', 'NavigationSidebar', 'NavigationSection', 'NavigationLink', 'AccountSwitcher', 'Avatar', 'AppHeader', 'TagGroup', 'Tag', 'Notification', 'ToastRegion', 'createToastQueue', 'ProgressBar', 'Spinner', 'Skeleton', 'SkeletonShape', 'Table', 'TableHeader', 'TableColumn', 'TableBody', 'TableRow', 'TableCell', 'DatePicker', 'Tree', 'TreeItem', 'Icon', 'I18nProvider', 'Prompt', 'StatusBadge', 'ServiceCard', 'CodeBlock', 'SiteHeader', 'CarbonButton', 'CarbonTextField', 'CarbonIcon'];
const header = `/* @ds-bundle: ${JSON.stringify({ format: 4, namespace: 'Pklnx', components: comps.map((name) => ({ name })) })} */\n/* ${brand.name}. Carbon React (c) IBM Corp., Apache-2.0. React Aria Components (c) Adobe, Apache-2.0. Lucide icons (c) Lucide Icons and Contributors, ISC; the Feather-derived ones (c) Cole Bemis, MIT. Notices: THIRD_PARTY_NOTICES.txt. Generated by scripts/build.mjs. */\n`;
write(P('project/components/bundle.js'), header + js);


// ---------------------------------------------------------------- third-party notices
// Every package that ends up in bundle.js, bundle.css, tokens or icon files, with its license text.
// lucide-react is named here because its icons reach ui/icons.js and bundle.js as data, not as a module
// of the metafile (as with @carbon/icons-react); React Aria's packages come from the metafile.
const shipped = new Set(['@carbon/styles', '@carbon/themes', '@carbon/colors', '@carbon/type', '@carbon/layout', '@carbon/icons-react', 'lucide-react']);
for (const f of Object.keys(built.metafile.inputs)) {
  const m = /node_modules\/((@[^/]+\/)?[^/]+)/.exec(f);
  if (m && !/^react(-dom)?$/.test(m[1])) shipped.add(m[1]);
}
const licenseText = (dir) => {
  const f = fs.readdirSync(dir).find((n) => /^(licen[cs]e|copying)(\.md|\.txt)?$/i.test(n));
  return f ? fs.readFileSync(path.join(dir, f), 'utf8').trim() : null;
};
let notices = `# Third-party notices\n\nThe pklnx design system ships code, styles, icons and fonts from the projects below.\nGenerated by scripts/build.mjs from the installed packages. Do not edit.\n\n`;
notices += `| Package | Version | License | Used in |\n| --- | --- | --- | --- |\n`;
const rows = [...shipped].sort().map((n) => { const j = require(P('node_modules', n, 'package.json')); return { n, v: j.version, l: j.license, dir: P('node_modules', n) }; });
const usedIn = (n) => n === '@carbon/styles' ? 'bundle.css' : /^@carbon\/(themes|colors|type|layout)$/.test(n) ? 'tokens, theme' + (n === '@carbon/layout' ? ', bundle.js' : '') : n === '@carbon/icons-react' ? 'bundle.js, assets/Icons'
  : n === 'lucide-react' ? 'ui/icons.js (icon data), bundle.js' : n === 'react-aria-components' || n === '@internationalized/date' ? 'bundle.js; ui/ (a dependency of the package, installed by the consumer)' : 'bundle.js';
for (const r of rows) notices += `| ${r.n} | ${r.v} | ${r.l} | ${usedIn(r.n)} |\n`;
notices += `| IBM Plex Sans, IBM Plex Mono (@ibm/plex-sans, @ibm/plex-mono) | ${require(P('node_modules/@ibm/plex-sans/package.json')).version}, ${require(P('node_modules/@ibm/plex-mono/package.json')).version} | OFL-1.1 | project/fonts, logo outlines |\n`;
const inter = JSON.parse(fs.readFileSync(path.join(INTER, 'package.json'), 'utf8'));
if (inter.license !== 'OFL-1.1') throw new Error(`@fontsource-variable/inter: licence ${inter.license}, expected OFL-1.1`);
notices += `| Inter (${inter.name}) | ${inter.version} | ${inter.license} | project/fonts (${foundationFonts.map((f) => f.file.replace(/^fonts\//, '')).join(', ')}, Inter-OFL.txt), theme/pklnx-fonts.css |\n\n`;
const noticeFiles = rows.map((r) => { const f = fs.readdirSync(r.dir).find((n) => /^notice(\.md|\.txt)?$/i.test(n)); return f ? { r, text: fs.readFileSync(path.join(r.dir, f), 'utf8').trim() } : null; }).filter(Boolean);
notices += `Carbon packages are used unmodified; the pklnx theme overrides Carbon tokens through CSS custom properties and does not change Carbon source files. NOTICE files of the packages are reproduced below${noticeFiles.length ? '' : ' (none present)'}.\n\n`;
for (const { r, text } of noticeFiles) notices += `## NOTICE: ${r.n} ${r.v}\n\n\`\`\`\n${text}\n\`\`\`\n\n`;
const seen = new Map();
for (const r of rows) {
  const t = licenseText(r.dir) || `${r.l} (no license file in the package)`;
  const key = t.replace(/\s+/g, ' ');
  if (!seen.has(key)) seen.set(key, { text: t, pkgs: [] });
  seen.get(key).pkgs.push(`${r.n} ${r.v}`);
}
for (const { text, pkgs } of seen.values()) notices += `## ${pkgs.join(', ')}\n\n\`\`\`\n${text}\n\`\`\`\n\n`;
const ofl = fs.readFileSync(P('node_modules/@ibm/plex-sans/fonts/complete/woff2/license.txt'), 'utf8').trim();
notices += `## IBM Plex Sans, IBM Plex Mono\n\n\`\`\`\n${ofl}\n\`\`\`\n`;
const interOfl = fs.readFileSync(path.join(INTER, 'LICENSE'), 'utf8').trim();
notices += `\n## Inter\n\n\`\`\`\n${interOfl}\n\`\`\`\n`;
write(P('THIRD_PARTY_NOTICES.md'), notices);
write(P('project/THIRD_PARTY_NOTICES.txt'), notices);
write(P('project/fonts/OFL.txt'), ofl + '\n');
write(P('project/fonts/Inter-OFL.txt'), interOfl + '\n');
console.log('notices', rows.length, 'packages,', seen.size, 'license texts');

console.log('colors listed', order.length, 'changed', Object.keys(changed.light).length, '/', Object.keys(changed.dark).length);
console.log('contrast failing', failing.map((f) => `${f.theme} ${f.fg}/${f.ground} ${f.ratio}`).join('; ') || 'none');
console.log('bundle.css', bundleCss.length, 'bundle.js', (header + js).length);
