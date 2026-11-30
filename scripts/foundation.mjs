// The foundation tokens of pklnx/design-system-legacy#92 (plan comment 7123997126, A5 and A6): theme/foundation.json
// resolved against the palette of theme/brand.json, and the files the build writes from it.
//   - resolveFoundation(foundation, brand, scale, { unicode }): every token with its value in both
//     themes, the shared values, the type styles and the fonts
//   - FOUNDATION_PAIRS: the contrast pairs the components draw; the fit rule fits each `fit` colour
//     on the grounds of its own row (fitRow), and foundationReport checks every pair
//   - foundationCss, foundationFontsCss, foundationTokens: theme/pklnx.css, theme/pklnx-fonts.css and
//     theme/pklnx-tokens.json; foundationBridge: what project/components/bundle.css adds to tokens.css
// Pure functions, like scripts/palette.mjs; scripts/build.mjs reads the files and writes the results.
import { contrast, fitLightness, groundColour, groundTokens, hexToRgb, logoColour, over } from './palette.mjs';

// Every token name of the outputs carries the prefix, so nothing collides with Carbon's names.
export const PREFIX = 'pklnx-';
export const THEMES = ['light', 'dark'];

// The pairs, both themes: [foreground, grounds, minimum ratio]. Text 4.5:1; graphics, boundaries,
// indicators and focus 3:1 (a 3:1 need of a pair with a 4.5:1 row is covered by that row). A ground
// written `a@b` is the rgba token a laid over b. The comment names the component that draws the pair.
export const FOUNDATION_PAIRS = [
  // everything; selected segment; segment hover; message and table selection; header
  ['text', ['ground', 'surface', 'surface-raised', 'fill', 'fill-raised', 'fill-hover', 'field', 'highlight@surface', 'highlight@surface-raised', 'accent-subtle@surface', 'header@ground'], 4.5],
  // helper text, counts, dates, placeholders, menu shortcuts and section headers, a selected message row
  ['text-secondary', ['ground', 'surface', 'surface-raised', 'fill', 'field', 'highlight@surface', 'highlight@surface-raised', 'accent-subtle@surface'], 4.5],
  // links, plain and secondary button labels in all states, today in the calendar, header actions
  ['accent', ['ground', 'surface', 'surface-raised', 'fill', 'fill-hover', 'highlight@ground', 'highlight@surface', 'highlight@surface-raised', 'header@ground'], 4.5],
  // pressed secondary and plain labels
  ['accent-pressed', ['fill-hover', 'highlight@ground', 'highlight@surface', 'highlight@surface-raised'], 4.5],
  // primary and danger buttons, avatar, selected calendar day, focused date segment
  ['on-accent', ['accent', 'accent-hover', 'accent-pressed', 'danger', 'highlight@danger'], 4.5],
  // a selected row in lists, sidebar and tree
  ['on-selected', ['selected'], 4.5],
  // error text, danger menu item, danger notification
  ['danger', ['ground', 'surface', 'surface-raised', 'highlight@surface', 'highlight@surface-raised'], 4.5],
  // notifications, toasts, status text in rows
  ['success', ['ground', 'surface', 'surface-raised', 'highlight@surface'], 4.5],
  ['warning', ['ground', 'surface', 'surface-raised', 'highlight@surface'], 4.5],
  // tags
  ['tag', ['tag-fill'], 4.5],
  // fields, search field, checkbox and radio also in a hovered table row, switch off track; form controls in a
  // popover card too (surface-raised); the search field in the AppHeader (header@ground)
  ['control-border', ['ground', 'surface', 'surface-raised', 'field', 'fill', 'highlight@surface', 'header@ground'], 3],
  // checked checkbox in a selected table row, unread dot; the focused date segment and calendar button of a
  // DatePicker on its field (its other 3:1 uses are covered by its 4.5:1 row)
  ['accent', ['accent-subtle@surface', 'field'], 3],
  // switch thumb on the off track (on the on track through its 4.5:1 row)
  ['on-accent', ['control-border'], 3],
  // invalid boundary (on the field; on the search field's fill)
  ['danger', ['field', 'fill'], 3],
  // focus ring: outside on controls, inset on rows (a focused menu item lies on highlight@surface-raised)
  ['focus', ['ground', 'surface', 'surface-raised', 'fill', 'field', 'highlight@surface', 'highlight@surface-raised', 'accent-subtle@surface', 'header@ground'], 3],
  ['star', ['ground', 'surface', 'header@ground'], 3],
];

// Colour tokens in no pair, with the reason. Not colour tokens, and exempt for the same kind of
// reason: the shadows (decorative depth), skeleton shapes (aria-hidden), disabled states (WCAG
// exempts them), and fill and fill-raised as the grounds of the segmented control (the selected
// segment's cue is weight 600 and shadow-control, not colour).
export const FOUNDATION_EXEMPT = {
  separator: 'decorative hairline between rows and at the header edge; it carries no information',
  scrim: 'decorative dimming behind dialogs and sheets; the dialog carries its own grounds',
};

// The row a `fit` colour is fitted on: the row with the colour as foreground and the highest minimum
// (its other rows are lower needs on other grounds, checked by foundationReport).
export function fitRow(name, pairs = FOUNDATION_PAIRS) {
  const rows = pairs.filter(([fg]) => fg === name);
  if (!rows.length) throw new Error(`foundation: ${name} is fitted but has no FOUNDATION_PAIRS row`);
  const top = Math.max(...rows.map((r) => r[2]));
  const own = rows.filter((r) => r[2] === top);
  if (own.length !== 1) throw new Error(`foundation: ${name} has ${own.length} rows at ${top}:1; merge them`);
  return own[0];
}

const HEX = /^#[0-9a-f]{6}$/;
const RGBA = /^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/i;
const rgba = (hex, alpha) => `rgba(${hexToRgb(hex).map((c) => Math.round(c * 255)).join(', ')}, ${alpha})`;

// The foundation resolved:
//   colors.light / colors.dark  short name -> hex or rgba()
//   light / dark                full name (pklnx-…) -> value: colours and shadows
//   shared                      full name -> value of every theme-independent custom property
//   compact / coarse            full name -> value under (max-width: compact) / (pointer: coarse)
//   reducedMotion               full name -> value under prefers-reduced-motion: reduce
//   type                        { families, styles: { full name: style } }
//   fonts                       [{ family, file, weight, style, unicodeRange?, from? }]
//   breakpoints                 { compact, medium }
//   fits                        theme -> short name -> { base, row, value }, for the tests
export function resolveFoundation(foundation, brand, scale, { unicode = {}, pairs = FOUNDATION_PAIRS } = {}) {
  const specs = foundation.colors;
  const colors = { light: {}, dark: {} };
  const fits = { light: {}, dark: {} };
  const busy = new Set();
  const value = (theme, name) => {
    if (Object.hasOwn(colors[theme], name)) return colors[theme][name];
    if (!Object.hasOwn(specs, name)) throw new Error(`foundation: no colour ${name}`);
    if (!Object.hasOwn(specs[name], theme)) throw new Error(`foundation: ${name} has no ${theme} value`);
    const key = `${theme} ${name}`;
    if (busy.has(key)) throw new Error(`foundation: ${name} (${theme}) depends on itself`);
    busy.add(key);
    const v = evaluate(theme, name, specs[name][theme]);
    busy.delete(key);
    colors[theme][name] = v;
    return v;
  };
  const colour = (theme, s) => {
    if (typeof s !== 'string') throw new Error(`foundation: not a colour reference: ${JSON.stringify(s)}`);
    if (HEX.test(s)) return s;
    const m = RGBA.exec(s);
    if (m) return `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${Number(m[4])})`;
    let r;
    if ((r = /^(step|hover):(\d+)$/.exec(s))) {
      const v = scale[r[1]][r[2]];
      if (!v) throw new Error(`foundation: no scale ${s}`);
      return v;
    }
    if ((r = /^token:(.+)$/.exec(s))) return value(theme, r[1]);
    if (s === 'logo:star') return logoColour(brand, brand.logo[theme].star);
    if (Object.hasOwn(brand.palette, s)) return brand.palette[s].hex.toLowerCase();
    throw new Error(`foundation: unknown colour ${s} (a #rrggbb grey, rgba(), a palette key, step:NN, hover:NN, token:<name> or logo:star)`);
  };
  const ground = (theme, g) => groundColour(Object.fromEntries(groundTokens(g).map((t) => [t, value(theme, t)])), g);
  const evaluate = (theme, name, spec) => {
    if (typeof spec === 'string') return colour(theme, spec);
    if (spec && Object.hasOwn(spec, 'fit')) {
      const base = colour(theme, spec.fit);
      if (!HEX.test(base)) throw new Error(`foundation: ${name} fits ${base}, not a hex colour`);
      const row = fitRow(name, pairs);
      const v = fitLightness(base, row[1].map((g) => ground(theme, g)), row[2], theme);
      fits[theme][name] = { base, row, value: v };
      return v;
    }
    if (spec && Object.hasOwn(spec, 'alpha')) {
      const c = colour(theme, spec.colour);
      if (!HEX.test(c)) throw new Error(`foundation: ${name}: ${c} is not a hex colour`);
      const a = rgba(c, spec.alpha);
      return spec.over ? over(a, colour(theme, spec.over)) : a;
    }
    throw new Error(`foundation: ${name} (${theme}): unknown value ${JSON.stringify(spec)}`);
  };
  for (const theme of THEMES) for (const name of Object.keys(specs)) value(theme, name);
  // In the order of foundation.json, not in the order the references resolved them.
  for (const theme of THEMES) colors[theme] = Object.fromEntries(Object.keys(specs).map((n) => [n, colors[theme][n]]));

  const full = (n) => PREFIX + n;
  const out = { colors, fits, light: {}, dark: {}, shared: {}, compact: {}, coarse: {}, reducedMotion: {} };
  for (const theme of THEMES) {
    for (const n of Object.keys(specs)) out[theme][full(n)] = colors[theme][n];
    for (const [n, v] of Object.entries(foundation.shadow)) out[theme][full(n)] = v[theme];
  }
  for (const fam of ['radius', 'spacing', 'size', 'blur', 'opacity', 'motion']) {
    for (const [n, v] of Object.entries(foundation[fam])) {
      if (typeof v === 'string') { out.shared[full(n)] = v; continue; }
      out.shared[full(n)] = v.value;
      if (v.compact) out.compact[full(n)] = v.compact;
    }
  }
  for (const n of Object.keys(foundation.motion)) if (n.startsWith('duration-')) out.reducedMotion[full(n)] = '0ms';

  const families = foundation.type.families;
  for (const k of Object.keys(families)) out.shared[`${PREFIX}font-${k}`] = families[k];
  const styles = {};
  const PROPS = [['size', 'font-size', 'fontSize'], ['line', 'line-height', 'lineHeight'], ['weight', 'font-weight', 'fontWeight'], ['tracking', 'letter-spacing', 'letterSpacing']];
  for (const [n, s] of Object.entries(foundation.type.styles)) {
    if (!Object.hasOwn(families, s.family)) throw new Error(`foundation: style ${n}: no family ${s.family}`);
    const name = full(n);
    const style = { family: s.family };
    out.shared[`${name}-font-family`] = `var(--${PREFIX}font-${s.family})`;
    for (const [k, css, js] of PROPS) {
      if (s[k] === undefined) continue;
      style[js] = s[k];
      out.shared[`${name}-${css}`] = String(s[k]);
    }
    if (s.numeric) { style.fontVariantNumeric = s.numeric; out.shared[`${name}-font-variant-numeric`] = s.numeric; }
    for (const media of ['compact', 'coarse']) {
      if (!s[media]) continue;
      style[media] = {};
      for (const [k, css, js] of PROPS) if (s[media][k] !== undefined) { style[media][js] = s[media][k]; out[media][`${name}-${css}`] = String(s[media][k]); }
    }
    for (const [variant, v] of Object.entries(s.variants || {})) {
      style.variants = style.variants || {};
      style.variants[variant] = {};
      for (const [k, css, js] of PROPS) if (v[k] !== undefined) { style.variants[variant][js] = v[k]; out.shared[`${name}-${css}-${variant}`] = String(v[k]); }
    }
    styles[name] = style;
  }
  out.type = { families: Object.fromEntries(Object.entries(families).map(([k, v]) => [full(k), v])), styles };
  out.fonts = foundation.type.fonts.map((f) => {
    const face = { family: f.family, file: f.file, weight: f.weight, style: 'normal' };
    if (f.subset) {
      if (!unicode[f.subset]) throw new Error(`foundation: ${f.file}: no unicode range for ${f.subset}`);
      face.unicodeRange = unicode[f.subset];
    }
    if (f.from) face.from = f.from;
    return face;
  });
  out.breakpoints = { ...foundation.breakpoints };
  return out;
}

// One entry per theme, pair and ground, as contrastReport of palette.mjs: { theme, fg, ground, ratio, min, ok }.
export function foundationReport(resolved, pairs = FOUNDATION_PAIRS) {
  const report = [];
  for (const theme of ['dark', 'light']) for (const [fg, grounds, min] of pairs) for (const g of grounds) {
    const all = resolved.colors[theme];
    if (!Object.hasOwn(all, fg)) throw new Error(`foundation: no colour ${fg}`);
    const ground = groundColour(all, g);
    const r = contrast(over(all[fg], ground), ground);
    report.push({ theme, fg, ground: g, ratio: Math.round(r * 100) / 100, min, ok: r >= min });
  }
  return report;
}

// ---------------------------------------------------------------- the generated files

const decls = (obj, indent = '  ') => Object.entries(obj).map(([k, v]) => `${indent}--${k}: ${v};`).join('\n');
const compactQuery = (r) => `(max-width: ${r.breakpoints.compact})`;
export const COARSE_QUERY = '(pointer: coarse)';

// The CSS of a type class: every property through the style's custom properties.
function typeClass(name, style) {
  const p = [`font-family: var(--${name}-font-family)`, `font-size: var(--${name}-font-size)`];
  if (style.lineHeight !== undefined) p.push(`line-height: var(--${name}-line-height)`);
  p.push(`font-weight: var(--${name}-font-weight)`);
  if (style.letterSpacing !== undefined) p.push(`letter-spacing: var(--${name}-letter-spacing)`);
  if (style.fontVariantNumeric) p.push(`font-variant-numeric: var(--${name}-font-variant-numeric)`);
  return `.${name} {\n${p.map((d) => `  ${d};`).join('\n')}\n}`;
}

// theme/pklnx.css (A6): shared values, then light (also the default), dark when the system asks for
// it and no data-theme="light" is set, dark forced by data-theme="dark"; the compact, coarse and
// reduced-motion values; the type classes. No @layer, so a consumer can import it into one.
export function foundationCss(r) {
  const theme = (id) => `  color-scheme: ${id};\n${decls(r[id])}`;
  return `/* pklnx foundation tokens (design-system #4): every token as a --pklnx-* custom property.
   Light by default, dark when the system asks for it, data-theme="light" or "dark" on <html> or any
   element forces a theme. Load theme/pklnx-fonts.css for Inter and IBM Plex Mono.
   Generated by scripts/build.mjs from theme/foundation.json and theme/brand.json. Do not edit. */
:root {
${decls(r.shared)}
}
:root, [data-theme="light"] {
${theme('light')}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
${theme('dark').replace(/^/gm, '  ')}
  }
}
[data-theme="dark"] {
${theme('dark')}
}
@media ${compactQuery(r)} {
  :root {
${decls(r.compact, '    ')}
  }
}
@media ${COARSE_QUERY} {
  :root {
${decls(r.coarse, '    ')}
  }
}
@media (prefers-reduced-motion: reduce) {
  :root {
${decls(r.reducedMotion, '    ')}
  }
}
${Object.entries(r.type.styles).map(([n, s]) => typeClass(n, s)).join('\n')}
`;
}

// theme/pklnx-fonts.css: @font-face for every font of the foundation, the URLs relative to the CSS file.
export function foundationFontsCss(r, base = '../project/fonts/') {
  const face = (f) => `@font-face {
  font-family: "${f.family}";
  font-style: ${f.style};
  font-weight: ${f.weight};
  font-display: swap;
  src: url("${base}${f.file}") format("woff2");${f.unicodeRange ? `\n  unicode-range: ${f.unicodeRange};` : ''}
}`;
  return `/* pklnx foundation fonts (design-system #4): Inter (variable, latin and latin-ext) and IBM Plex Mono.
   Inter and IBM Plex Mono: SIL Open Font License 1.1 (fonts/Inter-OFL.txt, fonts/OFL.txt, THIRD_PARTY_NOTICES.md).
   Generated by scripts/build.mjs from theme/foundation.json. Do not edit. */
${r.fonts.map(face).join('\n')}
`;
}

// theme/pklnx-tokens.json: the resolved tokens as data.
export function foundationTokens(r) {
  return {
    light: r.light, dark: r.dark, shared: r.shared, compact: r.compact, coarse: r.coarse, reducedMotion: r.reducedMotion,
    type: r.type, breakpoints: r.breakpoints,
  };
}

// What project/components/bundle.css adds for the claude.ai previews: the custom properties that
// tokens.json has no family for (motion, the per-style type values, the --pklnx-font-* names), with
// their compact, coarse and reduced-motion values. Colours, shadows, radii, spacing, sizes, blur and
// opacity come from tokens.css under the same names.
export function foundationBridge(r) {
  const own = Object.fromEntries(Object.entries(r.shared).filter(([k]) => /^pklnx-(duration-|ease$|font-)/.test(k) || Object.keys(r.type.styles).some((s) => k.startsWith(`${s}-`))));
  for (const k of Object.keys(r.type.families)) own[`${PREFIX}font-${k.slice(PREFIX.length)}`] = `var(--font-${k})`;
  const flat = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';');
  return `:root{${flat(own)}}`
    + `@media ${compactQuery(r)}{:root{${flat(r.compact)}}}`
    + `@media ${COARSE_QUERY}{:root{${flat(r.coarse)}}}`
    + `@media (prefers-reduced-motion:reduce){:root{${flat(r.reducedMotion)}}}`;
}
