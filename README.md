# pklnx design system

The design system of [pklnx.space](https://pklnx.space): **IBM Carbon v11 with an indigo palette as the interactive color** and the wordmark pklnx★space set in IBM Plex Mono.

This repo is the source of truth for two things:

1. **The Carbon theme for code** (`theme/`), usable in any Carbon application, with the IBM Plex fonts and a VitePress theme for the products' documentation sites, all from the same Carbon tokens.
2. **The design system on claude.ai** (`project/`), the browsable reference with tokens, component previews and assets.

## Colors

Carbon unchanged, with one brand decision: Carbon's interactive Blue is replaced by a scale derived from five colors (maintainer decision, [pklnx/design-system-legacy#90](https://github.com/pklnx/design-system-legacy/issues/90)), kept in `theme/brand.json` (`palette`):

| Color | Value | Role |
| --- | --- | --- |
| indigo | `#484aaa` | Primary on light: links, primary buttons, focus. Step 60 |
| periwinkle | `#9791f1` | Interactive color on dark: checkboxes, tabs, active borders. Step 40 |
| lavender | `#f7ebf9` | Light background tint. Step 10 |
| lilac | `#ddc2f2` | Selection and highlight on light. Step 20 |
| orchid | `#9847b4` | Second accent (visited links, tags); in this release only visited links. Not for text on dark |

- **Scale.** `scripts/build.mjs` replaces every Carbon color equal to `blueNN` or `blueNNHover` by step NN of the scale or its hover; status, syntax, AI, tag and data colors keep Carbon's values, and `notification-background-info` stays Blue. `deriveScale` in `scripts/palette.mjs` derives the scale in OKLCH: lavender, lilac, periwinkle and indigo are steps 10, 20, 40 and 60 unchanged; 30 and 50 take the lightness at the position Carbon Blue's step has between its neighbours, with chroma and hue halfway between the neighbouring anchors; 70 to 100 keep the hue of 60, with the lightness by Carbon Blue's ratio to step 60 and the chroma in proportion; a hover is its step with the lightness moved by the ratio of Carbon Blue's hover to its step (darker for 10 to 60, lighter for 70 to 100, as in Carbon). A value outside sRGB loses chroma until it fits. Result: 10 `#f7ebf9`, 20 `#ddc2f2`, 30 `#bfa9f3`, 40 `#9791f1`, 50 `#6e6dce`, 60 `#484aaa`, 70 `#353681`, 80 `#24265e`, 90 `#161740`, 100 `#0b0b27`.
- **Role overrides** (`roles`). Some tokens would land on a step too weak for their ground and take an explicit step: in G100 `link-primary` and `chat-button` step 30, `link-primary-hover` and `link-secondary` step 20 (periwinkle reaches only 4.20:1 on `layer-02`), `interactive`, `border-interactive` and `chat-avatar-user` periwinkle (step 50 is below 3:1 on `layer-02`); in White `link-inverse` step 30 and `link-inverse-hover` step 20 on `background-inverse`.
- **Visited links** are orchid. In White, `link-visited` is orchid darkened in OKLCH to the highest lightness (in steps of 0.001) that reaches 4.5:1 on selected and hovered rows (`#913fac`); on dark grounds (`link-visited` in G100, `link-inverse-visited` in White) it is orchid lifted to the lightness of step 30 (`#e292ff`); `link-inverse-visited` in G100 is orchid.
- **Contrast.** The build checks the pairs of `CONTRAST_PAIRS` (`scripts/palette.mjs`): every token the palette sets against the grounds it is drawn on, 4.5:1 for text and 3:1 for controls, in both themes, with rgba colors laid over their ground. The result is `theme/contrast-report.json`. A failing pair with a token the brand set fails the build; failing pairs of untouched Carbon values are reported and noted in `project/tokens.json`. There are four, all Carbon's: `support-warning` on `background` and `layer-01` in White, and `text-placeholder` on `field-01` in both themes.
- **Logo colours** (`logo` in `theme/brand.json`, pklnx/design-system-legacy#91). The star, the dot of the wordmark and the colour of the flat pklnx mark, is the palette's accent: indigo in White, periwinkle in G100 (the `star` token, `--pklnx-star`, `$star-white` and `$star-g100`). A palette colour is written there as its key, never as its hex; the flat product marks' colours (`marks`: orchid and indigo on light, the tile's top shade on dark), the app-icon tiles and modes (`tiles`, `modes`) and the cover's blocks (`cover`) hold the shades that are not palette colours, each written once. `scripts/logo_icons.py` (`colour()`) and `scripts/palette.mjs` (`logoColour()`) resolve them.
- **Not changed here.** The Carbon backgrounds stay White and G100. In G100 the indigo primary button is quieter than Purple was (2.44:1 against `background`; the white label holds 7.41:1).

## Package

The theme is published as `@pklnx/design-system` to GitHub Packages (`https://npm.pkg.github.com`), the main source. The same tarball, byte for byte, is attached to each [GitHub release](https://github.com/pklnx/design-system/releases) of this repository, so the integrity in a consumer's lockfile is the same for both sources (see [Releasing](#releasing)). The release asset downloads without a token. It is not on the npm registry.

Every install from `npm.pkg.github.com` needs a token, also for a public package, because GitHub's npm registry requires authentication for every install:

- in GitHub Actions, the consumer's `GITHUB_TOKEN` with `permissions: packages: read` (read access to the package; if its install gets 403, see [GitHub Packages](#github-packages));
- locally, a classic personal access token with `read:packages`;
- in a Docker build, the token as a build secret, never as a build argument or in a layer.

The releases v0.1.0 to v0.3.0, with their tags, assets and attestations, were made in pklnx/design-system-legacy (private) and stay there. Their tarballs are at `https://github.com/pklnx/design-system-legacy/releases/download/vX.Y.Z/pklnx-design-system-X.Y.Z.tgz`, and the same path under `pklnx/design-system` no longer resolves. The commands under [Verify a release](#verify-a-release) apply to releases from this repository; a tarball from before the move verifies with `--repo pklnx/design-system-legacy` in their place (access to that repository needed). Check their commits in a clone of that repository.

### Install

The consumer's `.npmrc` routes the `@pklnx` scope to GitHub Packages and takes the token from the environment; the token is never written into the file:

```ini
@pklnx:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

```sh
pnpm add @pklnx/design-system@X.Y.Z
```

If `NODE_AUTH_TOKEN` is not set, the registry refuses the install of `@pklnx/design-system` with 401. pnpm records the version and the tarball's sha512 integrity in `pnpm-lock.yaml`; a changed tarball fails `pnpm install --frozen-lockfile`.

**Never install `@pklnx/design-system` without the scope line in `.npmrc`.** The bare name then asks registry.npmjs.org, where the `@pklnx` scope is not ours.

Without a token, install the release asset by its URL:

```sh
pnpm add https://github.com/pklnx/design-system/releases/download/vX.Y.Z/pklnx-design-system-X.Y.Z.tgz
```

pnpm records the URL and the same integrity; a changed asset fails `pnpm install --frozen-lockfile`.

### Use

CSS: load it after Carbon's CSS and set the theme on `<html>`:

```html
<html class="cds--g100">  <!-- or cds--white -->
```

```js
import '@carbon/styles/css/styles.css';
import '@pklnx/design-system/theme/pklnx-carbon.css';
```

Sass (secondary; no product uses it today). The module is reached through the `sass` export condition, which Sass tooling (Vite, sass-loader, Dart Sass's `pkg:` importer) sets; a plain JS `import` of `@pklnx/design-system/theme` is not supported and fails with a resolution error:

```scss
@use '@pklnx/design-system/theme' as pklnx;
@use '@carbon/styles/scss/theme' with ($theme: pklnx.$g100);

.cds--g100 { @include pklnx.overrides-dark; }   // component tokens (button) too
.cds--white { @include pklnx.overrides-light; }
```

The logo star (the wordmark's dot) is available as `--pklnx-star`.

The VitePress theme for the products' documentation sites needs no Carbon either. In `.vitepress/theme/index.js` (or `.ts`), import it after VitePress's default theme without its fonts:

```js
import DefaultTheme from 'vitepress/theme-without-fonts'; // VitePress without Inter
import '@pklnx/design-system/theme/vitepress.css';
export default DefaultTheme;
```

- **What it does**: the VitePress colour variables get the pklnx Carbon tokens, White in light mode and G100 in `.dark`, with the indigo scale as the accent (`--vp-c-brand-1` is `link-primary`, `-2` `link-primary-hover`, `-3` `button-primary`, `-soft` `highlight`); IBM Plex Sans and Mono with Carbon's font stacks; square corners (the appearance switch, spinners and avatars stay round); Carbon's focus rings; custom blocks and GitHub alerts drawn like Carbon's low-contrast inline notification (the notification ground, a 3 px stripe and a 1 px frame in the support colour, Carbon's filled icon before the title). The theme's own variables are `--pklnx-vp-*`. The products show the product lockup as the logo (`siteTitle: false`); the nav title keeps VitePress's style.
- **Version**: written for the default theme of VitePress `2.0.0-alpha.21` with `@docsearch/css` `4.7.1` (`VITEPRESS_VERSION` and `DOCSEARCH_CSS_VERSION` in `scripts/vitepress-map.mjs`), the version pklnx/archivum's docs pin. `scripts/vitepress-theme.test.mjs` checks the file against the stylesheets of that version (`scripts/fixtures/vitepress-2.0.0-alpha.21.json`): every VitePress rule that sets a corner, an outline or a font is overridden or kept with a reason, every colour pair VitePress renders reaches 4.5:1 (3:1 for focus and boundaries) in both themes, and no rule paints brand-1 text on brand-soft (in White only 4.61:1). For another VitePress version, capture its fixture (the header of `scripts/capture-vitepress-fixture.mjs` has the commands), set `VITEPRESS_VERSION` and run `npm test`.
- **Fonts and icons**: its `@font-face` URLs are relative to the CSS file (`../project/fonts/…`); Vite emits the fonts as assets. A site that ships them also ships their licence, `@pklnx/design-system/fonts/OFL.txt`. The block icons are inline `data:` SVGs, each with its Apache-2.0 notice inside, so a minified build keeps it.

| Export | File |
| --- | --- |
| `@pklnx/design-system/theme/pklnx-carbon.css` | The theme: the tokens that differ from Carbon in either theme, set for `.cds--white` and `.cds--g100` alike, each with its theme's value |
| `@pklnx/design-system/theme` | The Sass module (`theme/_index.scss`), only under the `sass` condition |
| `@pklnx/design-system/theme/tokens.json` | Every Carbon color token for White and G100 after the customization, plus the `changed` set |
| `@pklnx/design-system/theme/vitepress.css` | The VitePress theme for the products' documentation sites (see Use) |
| `@pklnx/design-system/fonts/*` | The IBM Plex woff2 files (`project/fonts/`) and their licence `OFL.txt` |
| `@pklnx/design-system/brand/archivum/*` | Twelve files of the product archivum (marks, lockups and app icons) for its web interface and docs (#50): `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `mark-light.svg`, `mark-dark.svg`, `mark-small-light.svg`, `mark-small-dark.svg`, `lockup-light.svg`, `lockup-dark.svg` (the files `project/assets/Logos/products/archivum-*`). Brand assets, all rights reserved; their terms are in `BRAND-ASSETS.md`, which the package contains |
| `@pklnx/design-system/package.json` | The manifest |

- **Dependencies**: none. The package ships CSS, SCSS, JSON, fonts and twelve archivum brand files, so a consumer installs nothing with it. `scripts/check-pack.mjs` (`checkDependencies`) fails on any dependency, optional or bundled ones included. No install scripts; one `prepublishOnly` guard that only stops `npm publish` from a checkout.
- **Peer dependency**: `@carbon/styles` `^1.118.0`, needed for `pklnx-carbon.css` and the Sass module. It is optional (`peerDependenciesMeta`), so a docs site that only uses `vitepress.css` does not install Carbon.
- **Fonts**: the package ships the woff2 files. `pklnx-carbon.css` has no `@font-face` rules; a consumer writes its own, for example `src: url("@pklnx/design-system/fonts/IBMPlexSans-Regular.woff2") format("woff2")`. `vitepress.css` brings its own `@font-face` rules.
- **Contents**: exactly the files above plus `LICENSE`, `NOTICE`, `README.md`, `THIRD_PARTY_NOTICES.md` and `BRAND-ASSETS.md`. The only brand assets are the twelve archivum files (marks, lockups and app icons) of `./brand/archivum/*`, each listed by name in `package.json` `files`; `scripts/check-pack.mjs` enforces the list in CI and in the release.
- **License**: `SEE LICENSE IN LICENSE`: the PolyForm Strict License 1.0.0 (`LICENSE`, `NOTICE`; see [License](#license)). The third-party parts keep their licences: the token values are computed from Carbon (Apache-2.0, notices in `THIRD_PARTY_NOTICES.md`), the custom-block icons in `theme/vitepress.css` are Carbon icons (`@carbon/icons`, Apache-2.0, the notice inside each icon and in `THIRD_PARTY_NOTICES.md`), the fonts are IBM Plex (SIL Open Font License 1.1, `OFL.txt`). The VitePress and DocSearch data of the test fixture `scripts/fixtures/vitepress-2.0.0-alpha.21.json` is under the MIT License (`scripts/fixtures/NOTICE.md`) and not part of the tarball.

### Verify a release

```sh
gh release download vX.Y.Z --repo pklnx/design-system
sha256sum -c SHA256SUMS            # or on macOS: shasum -a 256 -c SHA256SUMS
gh attestation verify pklnx-design-system-X.Y.Z.tgz --repo pklnx/design-system
```

Stricter, pinned to the release workflow run on `main`:

```sh
gh attestation verify pklnx-design-system-X.Y.Z.tgz --repo pklnx/design-system \
  --signer-workflow pklnx/design-system/.github/workflows/release.yml \
  --source-ref refs/heads/main
```

The integrity in the consumer's `pnpm-lock.yaml` must equal:

```sh
echo "sha512-$(openssl dgst -sha512 -binary pklnx-design-system-X.Y.Z.tgz | openssl base64 -A)"
```

The release notes print the install commands and this integrity, too.

The release workflow runs only on `main` and creates the tag itself, on the commit it built. The attestation records the ref the workflow ran on, so `--source-ref refs/heads/main` fails for a tarball built from any other ref. When you update a consumer, also check that the release's commit is on `main`, for example `git merge-base --is-ancestor vX.Y.Z origin/main` in a clone of this repository.

### Version policy

[Semantic versioning](https://semver.org/):

- **Major**: a new Carbon major, a removed or renamed token, a removed export.
- **Minor**: new tokens or exports, changed token values.
- **Patch**: anything else.

While the version is 0.x, a breaking change bumps the minor version.

Removing an export condition counts as removing an export. In 0.3.0 `exports["./theme"]` lost its `default` condition, which pointed at the Sass file, so a plain JS `import` of `@pklnx/design-system/theme` resolved to Sass instead of failing. Only the `sass` condition remains: Sass tooling is unaffected, and a consumer that imported the module from JS (none of ours does) gets a resolution error.

In 0.4.0 the export `./theme/vitepress.css` was removed (pklnx/design-system-legacy#134): no consumer imports it.

In 0.5.0 the exports `./theme/pklnx.css`, `./theme/pklnx-fonts.css`, `./theme/pklnx-tokens.json`, `./ui` and `./ui/pklnx-ui.css` were removed, together with the `dependencies` and the React peers, and the Inter files under `./fonts/*` (#48): the maintainer returned the design system to Carbon only; no consumer imports them. The export `./theme/vitepress.css` (removed in 0.4.0, pklnx/design-system-legacy#134) is back, now generated from the Carbon tokens, because pklnx/archivum styles its docs with it. Also new in 0.5.0: the export `./brand/archivum/*` with the twelve archivum files (marks, lockups and app icons), and `BRAND-ASSETS.md` in the tarball (#50).

In 0.5.1 the terms for the archivum files in the package (`BRAND-ASSETS.md`, "In the package") also cover a container image built unchanged from archivum's published source, not only the image as distributed by pklnx.space (#58). Exports and tokens are unchanged.

### Updating a consumer

A consumer that installs from GitHub Packages gets update pull requests from Dependabot with a `registries` entry in `.github/dependabot.yml` (`type: npm-registry`, `url: https://npm.pkg.github.com`) and a Dependabot secret that holds a classic personal access token with `read:packages`; the npm entry under `updates` names that registry in its `registries` list.

pnpm's release-age delay (`minimumReleaseAge`) applies only when the registry serves publish times; this has not been checked for GitHub Packages. A consumer may exclude `@pklnx/*` from the delay.

Dependabot does not update URL dependencies. A consumer that installs by URL gets a small pull request for each release:

1. `pnpm add https://github.com/pklnx/design-system/releases/download/vX.Y.Z/pklnx-design-system-X.Y.Z.tgz`
2. Verify the release as above, including that its commit is on `main`.
3. The review checks that the integrity in `pnpm-lock.yaml` equals the integrity of the verified tarball.

### Releasing

1. Every issue of the release's milestone is closed and CI on `main` is green ([Milestones](#milestones)).
2. Bump `version` in `package.json` to the milestone title in a pull request and merge it.
3. Actions → Release → Run workflow, on `main`. Tick "dry run" first if you want to see the tarball and the notes without releasing anything.

Nobody pushes a tag: `.github/workflows/release.yml` creates the tag `vX.Y.Z` together with the release, on the `main` commit it built. It checks that it runs on `main`, that the `package.json` version is `X.Y.Z` and that neither the tag nor a release `vX.Y.Z` exists yet, then builds with `--ignore-scripts`, runs the tests and the package check, packs the tarball and writes `SHA256SUMS` and the notes (shown in the run's summary). Unless it is a dry run, it then attests the tarball, creates the tag through the API (which fails if the tag exists, so a tag pushed in the meantime is never reused), creates the release on it and publishes the tarball to GitHub Packages ([below](#github-packages)). If only the publish fails, the release stays; run Publish package by hand for the tag. A failed check stops the workflow before anything is attested or published; a run started from any other ref than `main` fails in its first step. If creating the release fails or the job is cancelled, the workflow removes the tag it created (and a draft release gh left behind), so the next run starts over; should a tag remain without a release anyway, delete it (`git push origin :refs/tags/vX.Y.Z`) before the next run; a published release and its tag are never removed. A release that exists is never replaced: running the workflow again for the same version fails, so the next release needs a version bump. The diffs in the notes, of the `exports` of `package.json` per subpath and condition ("Exports"), and of `theme/tokens.json` per theme ("Tokens"), compare against the newest `v*` tag on `main` before the released commit; while this repository has no such tag, they compare against v0.3.0 of pklnx/design-system-legacy, whose files are committed in `scripts/release-baseline/` and checked against their pinned blob SHAs on every run. Above them, "Breaking changes" lists every removed export, export condition and token ([Version policy](#version-policy)), or says that none was found; it does not detect other breaking changes. The notes fail unless the released version is newer than that previous release. If the build fails with `No tags can describe …`, a `v*` tag exists that is not on `main`: delete that stray tag (`git push origin :refs/tags/vX.Y.Z`) and run the workflow again. If it fails with `the previous release tag '…' is not vX.Y.Z`, a `v*` tag of another form (for example `v1.0.0-rc.1`) is on `main`: delete that tag the same way and run the workflow again.

What protects a release is the `main`-only check plus the permission to run the workflow: only people with write access to this repository can start it. Anyone with write access can also push to `main` or start the workflow from a branch with a changed `release.yml`; the second case shows up in the attestation, which then does not name `refs/heads/main`.

#### GitHub Packages

The last job of the release workflow, `publish`, calls `.github/workflows/publish-package.yml` with the new tag (not on a dry run). That workflow runs no repository or dependency code and checks out nothing. With `contents: read`, `attestations: read` and `packages: write` it:

1. checks that the tag matches `vX.Y.Z`;
2. downloads `pklnx-design-system-X.Y.Z.tgz` and `SHA256SUMS` from the release `vX.Y.Z` (`gh release download`) and checks the checksum;
3. verifies the attestation (`gh attestation verify … --repo pklnx/design-system --signer-workflow pklnx/design-system/.github/workflows/release.yml --source-ref refs/heads/main`);
4. checks that the tarball's `package.json` names `@pklnx/design-system` at version `X.Y.Z`;
5. publishes the tarball unchanged to `https://npm.pkg.github.com` with the job's `GITHUB_TOKEN`, then downloads it from the registry and compares it with the release asset byte for byte.

Publishing happens only through this workflow. In a checkout, the `prepublishOnly` script of `package.json` stops `npm publish` before anything is packed or sent, and prints where to look (this section); `scripts/check-pack.mjs` (`checkPublishGuard`) keeps it exact, and `scripts/publish-guard.test.mjs` runs it with npm against a stand-in registry. It does not run for `npm publish <tarball>`, for `npm pack` or on install. `--ignore-scripts` skips it, and so does a standing `ignore-scripts=true` in an npmrc or `npm_config_ignore_scripts=true`; publishing by hand is not allowed. `publishConfig` in `package.json` only sets the default registry (`https://npm.pkg.github.com`) for a plain `npm publish`; `--registry` and a `@pklnx:registry=` line override it, so it is no guard.

The step sends the request `npm publish` sends (`PUT` of the package document with the version's manifest, its `sha512` integrity and the tarball as base64 attachment) with `curl`: it publishes the release asset byte for byte (repacking would change its integrity), runs no npm and no repository code, reads the version back from the registry and compares it with the release asset, and its shell steps are tested against a stand-in registry (`scripts/publish-package.test.mjs`). Releases up to 0.4.0 packed `"private": true`; the registry's copy of their manifest leaves it out. A version that is already in the registry with the same integrity is a success with a notice, so the workflow can be run again; with another integrity it fails. A version older than the registry's `latest` gets the dist-tag `backfill` instead of `latest`.

To publish an older release by hand: Actions → Publish package → Run workflow (any branch; the workflow only reads the release), tag `vX.Y.Z`. Tick "dry run" to download and check everything without publishing; a dry run, too, needs the release `vX.Y.Z` to exist. Publishing needs the maintainer's OK, like a release.

Steps for the maintainer, in the package's settings (Packages → `design-system` → Package settings):

1. Check that the package's visibility is public. It appears to be already; making a package public cannot be undone.
2. Only if a consumer's workflow gets 403 when it installs the package with its `GITHUB_TOKEN` (`permissions: packages: read`): Manage Actions access → Add repository, choose the consumer repository (for example `pklnx/archivum`) with the role Read.

### Milestones

Releases are planned with GitHub milestones: one milestone per planned release, titled `X.Y.Z` (no `v`), with a one-sentence goal as description.

- The coordinator proposes the scope and order of a milestone; the maintainer confirms. Adding or removing an issue after that needs the maintainer's OK, except for bugs in the milestone's own work. A pull request gets the milestone of its issue.
- The title follows the [version policy](#version-policy) for the milestone's issues. If the scope changes the bump (for example a removed export slips in), the coordinator renames the milestone and tells the maintainer.
- A bug goes into the next patch milestone. Releases come from `main` without release branches, so once the first pull request of the next minor milestone is merged, open bug fixes move into that milestone.
- After the release the coordinator closes the milestone. An issue closed as not planned is removed from its milestone.

## Layout

| Path | Contents |
| --- | --- |
| `theme/brand.json` | The brand decisions: the palette (five colors with their roles), which palette color is which step of the scale, the role overrides, and the logo colors with the app-icon tiles and modes (see Colors). **Change things here.** The one source of these colors: the scripts read it, the asset READMEs name the keys instead of the values, and `scripts/brand-single-source.test.mjs` fails on a copy in a script, a source or a hand-written file under `project/` |
| `theme/pklnx-carbon.css`, `theme/_index.scss` | Generated: the tokens that differ from Carbon in either theme, the same set for both themes |
| `theme/tokens.json` | Generated: every Carbon color token for White and G100 after the customization |
| `theme/vitepress.css` | Generated by `scripts/build_vitepress.mjs`: the VitePress theme (see Package, Use) |
| `theme/contrast-report.json` | Generated: contrast check of the key pairs |
| `theme/logo-geometry.json` | Generated by `scripts/build_logo.py`: the pklnx geometry, `word` (the text, the star as its dot, viewBox), `mark` (the three plates as plain paths, viewBox) and `lockup` (the plates' transform, viewBox). The one source of the geometry: the component bundle, the site, the asset scripts and the tests read it, none keeps its own copy (`scripts/brand-single-source.test.mjs`) |
| `project/assets/Logos/products/` | Generated, none hand-made: flat marks and their small variants, lockups, favicons and app icons (SVG and PNG) of dokumentum and archivum, and the Icon Composer layers of Dokumentum's app icon (archivum, a web app, has none), with `manifest.json` and a README (the file table and the layer table for Dokumentum's `icon.json`). Twelve archivum files ship in the package (`./brand/archivum/*`). Uploaded to claude.ai and indexed in group `Logos` as `products/<file>` (see Publishing to claude.ai) |
| `.node-version` | The Node major for development and CI (workflows, `devEngines`, tests); see Building |
| `.github/workflows/`, `.github/actions/setup/` | `ci.yml` (checks on every push and pull request; on `main` it also builds and deploys the documentation site once the checks pass), `release.yml` and `publish-package.yml` (publishes a release's tarball to GitHub Packages; called by `release.yml`, or by hand); the composite action `setup` holds the Node and `npm ci` steps they share and the only pin of `actions/setup-node` |
| `.github/dependabot.yml` | Weekly version updates with a 14-day cooldown for npm, GitHub Actions (workflows and the composite action) and pip (`scripts/requirements-logo.txt`); minor and patch npm updates arrive grouped (`npm-dependencies`; there are no runtime dependencies); `react` and `react-dom` majors are ignored (see Building) |
| `scripts/build_all.mjs` | `npm run build:all`: the one entry point that runs all generation steps below, in their dependency order (see Building) |
| `scripts/build_logo.py`, `scripts/build_product_logos.py`, `scripts/build_assets.py` | The pklnx logos (wordmark, mark, lockup, favicon, avatar, app icons); the product marks, lockups and icon SVGs; pattern and social images (pklnx and products) |
| `scripts/logo_icons.py` | The module the logo scripts import (standard library only): `colour()` for the logo colours of `theme/brand.json`, the plate outlines of the pklnx mark, the shapes of the product glyphs of dokumentum and archivum (`GLYPH_PARTS`; `tray()` for archivum's tray), the flat product marks and small variants (`FLAT`, `SMALL`, `flat_mark()`), `app_icon_svg()`, the app-icon renderer (tile, highlight, shadow, rim; touch and maskable icons), and `icon_layers()`, the parts of Dokumentum's glyph as Icon Composer layers |
| `scripts/render_pngs.mjs` | Renders the product PNGs (dokumentum and archivum: favicon, PWA, touch and maskable icons, social image) with `@resvg/resvg-js` (pinned) and writes `products/manifest.json`; tested by `scripts/product-logos.test.mjs` |
| `project/design-system.json` | The asset index of the claude.ai design system, edited by hand (no script writes it): per group in `project/assets/` every file with its `blob` id (from the claude.ai upload), byte `size` and `type`. The Pages "Assets" page lists it. `scripts/design-system-index.test.mjs` walks each group directory recursively and checks, with no exemptions, that every SVG and PNG at any depth is indexed under its path below the group (`products/<file>` in `Logos`), that the only other files are text files (`README.md` at any level and `Logos/products/manifest.json`), that each `size` equals the file's size, and that each `blob` has its pin in `scripts/fixtures/claude-uploads.json` |
| `scripts/requirements-logo.txt` | The Python packages of the logo scripts, exact versions with hashes |
| `src/` | Sources: Carbon component selection (`carbon.scss`), own styles (`pklnx.css`), the claude.ai bundle entry (`components.jsx`: the brand parts and the Carbon components `Button`, `TextField` and `Icon` on `window.Pklnx`) |
| `scripts/` | Build scripts; `check-pack.mjs` (package contents) and `release-notes.mjs` with their tests (`npm test`); `workflows.test.mjs`, the rules every workflow follows; `brand-single-source.test.mjs`, which checks that every built asset and the component bundle carry the values of `theme/brand.json` and `theme/logo-geometry.json`, that the hand-written inline copies equal their sources and that no script or source keeps its own copy; `logo-usage.test.mjs`, the `LogoUsage` preview's clear-space zones against the geometry (the dot's height, a quarter of the mark's painted width) and the minimum sizes in the previews and READMEs; `logo-pklnx.test.mjs`, the pklnx geometry, the plates against the approved mask construction, the wordmark's pens, the lockup, the app icons and the flat-file rules against the reference values of the plan on pklnx/design-system-legacy#91 |
| `project/components/index.d.ts` | The TypeScript declarations of `window.Pklnx`, edited by hand. `scripts/components-types.test.mjs` fails when a name on `window.Pklnx` in `src/components.jsx` has no `export declare function` here or the other way round, on a type name declared twice, and for the `IconName` and `Status` unions against `ICONS` and `STATUS` |
| `docs/development/process.md` | The development process: roles, what no session does, tiers and risk levels, reviews and merges, cost, the agent rules, closing an issue, session start and end. Not shipped (outside `files`). `CLAUDE.md` holds the ticket flow and the code rules |
| `scripts/build-output.test.mjs` | Tests what the build scripts write: `build_site.mjs` and `build_icons.mjs` run into a temp directory (pages, previews, assets page, links, icon list), the previews against boilerplate that creeps back (style, prelude and logo script live in `preview-*` only) with the two shared scripts run against a stand-in page, the `cover` flag (the site finds the banner by its flag, never by its name; the committed flag sits on `components/Cover/preview.html`, and that folder holds the preview only, as claude.ai requires), the React of the site and the previews (one React per page: `lib/react.js` only, once per preview and before `bundle.js`, no preview loading its own, no script reading the `umd/` builds; the bundle run in `vm` with `bundle.js`, its licence headers, the single-copy check and that `react-bundle.mjs` writes nothing), `token-notes.mjs`, and the committed pklnx wordmark and pattern SVGs against `theme/logo-geometry.json`, `theme/brand.json` and `theme/tokens.json`. `build_icons.mjs [dir]` also takes an output directory |
| `scripts/palette.mjs` | The palette maths of the build (see Colors): sRGB and OKLCH, `deriveScale` (the ten steps and hovers), `visited`, the fit rule `fitLightness` (visited links), and the contrast check (`CONTRAST_PAIRS`, `contrastReport`). Not shipped. Tested by `palette.test.mjs`, which pins the derived values and runs the build's exit code in a temporary copy |
| `scripts/css-selectors.mjs` | The CSS parser, specificity and selector matching that `scripts/vitepress-theme.test.mjs` and `scripts/capture-vitepress-fixture.mjs` use |
| `scripts/build_vitepress.mjs` | The fourth step of `build:all`: writes `theme/vitepress.css` from `theme/tokens.json` and `scripts/vitepress-map.mjs`, with the font stacks of `@carbon/type` and the 20 px filled icons of `@carbon/icons` |
| `scripts/vitepress-map.mjs` | The VitePress theme: VitePress variable → Carbon token, the contrast pairs (`PAIRS`, `DOCSEARCH_PAIRS`), the overridden VitePress rules (corners, focus, custom-block stripes) and the kept ones with their reasons, `VITEPRESS_VERSION`. Read by `build_vitepress.mjs` and the tests |
| `scripts/capture-vitepress-fixture.mjs` | Run by hand, not in CI: captures `scripts/fixtures/vitepress-<version>.json` from the npm tarballs of `vitepress` and `@docsearch/css` (the commands are in its header); the tests read the fixture |
| `scripts/build.mjs` | `npm run build`, the third step of `build:all`: tokens, the Carbon theme, `project/components/bundle.css` and `bundle.js` from `src/` (React kept out), `project/tokens.json` and `tokens.css`, the third-party notices, `project/fonts/OFL.txt` and the IBM Plex woff2 files; reads `theme/brand.json` and `theme/logo-geometry.json` |
| `scripts/build_site.mjs` | `npm run site`: the documentation site into `site/` (see Documentation site) |
| `scripts/react-bundle.mjs` | Bundles `react` and `react-dom` from `node_modules` with esbuild into the one classic script that `build_site.mjs` writes to `lib/react.js` of the site and `render-previews.mjs` to `.render/lib/react.js` (build output, never committed; see Building). It returns the bundle and writes nothing itself, and fails on a second copy of React |
| `scripts/build_icons.mjs` | Writes the Carbon icons the system uses as SVG into `project/assets/Icons/` (14 icons; the star is no icon since pklnx/design-system-legacy#91) |
| `scripts/render-previews.mjs` | Run by hand, not in CI: screenshots every component preview in both themes with headless Chromium (`CHROME`, see Requirements) into `.render/`, with the `/_blob/<blob>` links of a preview pointed at the indexed files under `project/assets/` (as `build_site.mjs` does). It renders every preview, prints each failure as `fail <Name> <theme>: ...` and then exits non-zero when any render failed: Chromium fails or writes no screenshot, or the page has an uncaught error or an unhandled rejection, calls `console.error`, or fails to load a script, stylesheet or image. Console warnings do not fail a render. The page reports these itself, through console lines that Chromium writes to stderr (`--enable-logging=stderr`), so a render whose page reports nothing fails as well |
| `scripts/token-notes.mjs` | The usage note of each Carbon token for the design system page, read by `build.mjs` and the tests |
| `scripts/png.mjs` | PNG helpers (chunks, text chunks, decoding RGBA) for `render_pngs.mjs` and the tests |
| `scripts/release-baseline/` | The previous release for the release notes while this repository has no `v*` tag: `tokens-v0.3.0.json` and `package-v0.3.0.json`, byte copies of `theme/tokens.json` and `package.json` at v0.3.0 of pklnx/design-system-legacy (commit `be097d0`), pinned to their git blob SHAs in `BASELINE` of `scripts/release-notes.mjs` and checked on every run (see Releasing). `package-v0.3.0.json` is not named `package.json`, so no tool takes it for a manifest. Not shipped |
| `scripts/fixtures/` | Captured data and inputs the tests read: the VitePress `2.0.0-alpha.21` fixture `vitepress-2.0.0-alpha.21.json` with its MIT notices `NOTICE.md` (test data, not shipped), `npm pack` samples, token and `package-*.json` files for the release notes, and `claude-uploads.json`, the upload pins: per claude.ai `blob` of the index the asset's `<Group>/<name>` and the sha256 of the repository file uploaded under it (see Publishing to claude.ai) |
| `scripts/*.test.mjs` | The tests, run by `npm test` (no network, no browser). Besides the ones named above: `vitepress-theme.test.mjs` (the VitePress theme against `theme/tokens.json`, the map and the fixture: overrides, fonts, contrast pairs, the double focus ring, the brand-soft guard, the icons through Lightning CSS), `build_all.test.mjs` (the order and exit codes of `build:all`, README and CI against it), `check-pack.test.mjs` (the package contents, `exports`, the publish guard and the lockfile's root version), `license.test.mjs` (`LICENSE` byte for byte, `NOTICE`, the files of `BRAND-ASSETS.md` and no tracked file naming the removed product of pklnx/design-system-legacy#137), `issue-refs.test.mjs` (every tracked file cites this repository's issues only by the numbers in its `CITED`, older ones as `pklnx/design-system-legacy#N`), `release-notes.test.mjs`, `publish-package.test.mjs` (the shell steps of `publish-package.yml` against a stand-in registry on 127.0.0.1), `publish-guard.test.mjs` (the `prepublishOnly` guard run with npm against a stand-in registry on 127.0.0.1: a directory publish stops, a tarball publish goes through), `css-selectors.test.mjs`, `theme.test.mjs` (the generated Carbon theme against `theme/tokens.json`), `script-robustness.test.mjs` (a path with a space, a failed render, a page error or console error in a render, with a stand-in Chromium that runs the page's scripts in `vm`, the `/_blob/` links of a render, the one React a render loads, the Python script rules) and `readme.test.mjs` (this table and the list of changed tokens) |
| `project/components/` | One directory per component with `README.md` (guidelines) and `preview.html` (the live preview of the site and the design system page); `bundle.css` and `bundle.js` are generated by `scripts/build.mjs` from `src/`; `index.d.ts` is described above. The component folders (`BusinessCard`, `Button`, `CodeBlock`, `Cover`, `EmailSignature`, `Icon`, `Invoice`, `Letterhead`, `Logo`, `LogoUsage`, `Pattern`, `Prompt`, `ServiceCard`, `SiteHeader`, `SocialKit`, `StatusBadge`, `TextField`): the brand parts, the stationery and social kit, and the Carbon components `Button`, `TextField` and `Icon`, which the previews take from `window.Pklnx` (`P.Button`, `P.TextField`, `P.Icon`); `Cover` is the overview's banner (below) |
| `project/` | Content of the claude.ai design system (README, tokens, components, previews, assets, fonts) |
| `project/components/<Name>/preview.html` | One preview per component, a complete HTML page that claude.ai serves as it is. The first line is the `@dsCard` comment (`group="..."`, `subtitle="..."`, `height=N`, `width=N`, the flag `page`, and the flag `cover` on exactly one preview, the overview's banner (`cover` is this repository's own flag: the `@dsCard` grammar of the claude.ai artifact type, in its `artifact-type/reference/format.md`, has no such attribute and lists `group`, `height`, `width`, `subtitle`, `page` and `floor`; claude.ai finds the cover by its path and shows it with the flag present, checked on pklnx/design-system-legacy#51): `build_site.mjs` gives it no page of its own and no sidebar entry, and fails unless exactly one preview has it). claude.ai finds the cover by the path `components/Cover/`, so the flag stays on `components/Cover/preview.html` and that folder stays bare: no README, no `.d.ts`, and `Cover` not in the header of `bundle.js` (otherwise claude.ai treats it as an ordinary component and the system has no cover; a test checks all of it). Every other component has a README. What the previews share is not repeated in them: `project/components/preview-shared.css` (the body style) is linked in the `<head>` as `../preview-shared.css`, `preview-shared.js` (`var P = window.Pklnx, h = React.createElement;` and the mounting of every `data-logo` element) is loaded at the end of the `<body>` as `../preview-shared.js`, and Invoice and Letterhead add `preview-din5008.css` and `preview-din5008.js` (the DIN 5008 page: marks, logo, sender, address window and footer, put into the element with `data-din5008`). The site build copies these four files to the site root, where `../` from `preview/<Name>.html` leads; `scripts/render-previews.mjs` resolves them next to the component directories. They are uploaded to claude.ai with the other files under `project/` (see "Publishing to claude.ai") |

## Requirements

- **Node**: the major in `.node-version` (26), for every npm script and the tests; see Building.
- **Python 3.13**, as in CI, with the hashed packages of `scripts/requirements-logo.txt` (fontTools, brotli), for the three logo scripts only (`build_logo.py`, `build_product_logos.py`, `build_assets.py`; the module they share, `logo_icons.py`, needs the standard library only). `npm test` also runs a lint of those scripts with any `python3` (standard library only).
- **Chromium or Chrome**, only for `scripts/render-previews.mjs`, which takes its path from the `CHROME` environment variable. Nothing else, and not CI, needs a browser.
- Consumers of the package need none of this: the tarball has no install scripts and no dependencies (see Package).

## Building

Node 26, as declared in `.node-version`: the one place for the version. The workflows read it through the local action `.github/actions/setup` (`actions/setup-node` with `node-version-file`, then `npm ci --ignore-scripts`), `scripts/workflows.test.mjs` checks that nothing else names a Node version, and `devEngines` in `package.json` makes npm warn on an older Node when you work in this repository. `devEngines` (unlike `engines`) is ignored when the package is installed as a dependency, so the tarball puts no requirement on consumers ([npm docs, `devEngines`](https://docs.npmjs.com/cli/configuring-npm/package-json#devengines)).

`react` and `react-dom` stay on 18.x in `package.json` (JSON has no comments, so the reason is here): the previews on claude.ai load React 18 (`libraries` in `project/design-system.json`, from jsDelivr), and the site and `scripts/render-previews.mjs` run the same React. They do not read `node_modules/react*/umd/` (React 19 dropped it): `scripts/react-bundle.mjs` bundles `react` and `react-dom` from `node_modules` with esbuild into one classic script that sets `window.React` and `window.ReactDOM`, written on every run to `lib/react.js` of the site and to `.render/lib/react.js`, never committed; `bundle.js` reads those globals and bundles no React. Moving to 19 is a separate decision that changes `package.json` and `libraries` together (React 19 on claude.ai means carrying both files in `components/lib/`); until then `.github/dependabot.yml` ignores the React majors. `npm outdated` still lists 19 under "Latest"; "Wanted" stays 18.

`@resvg/resvg-js` (`2.6.2`, see `render_pngs.mjs` in Layout) is another exact pin among the caret ranges: it renders the committed product PNGs, `products/manifest.json` names it as the renderer, and `scripts/product-logos.test.mjs` checks that name.

`@carbon/icons` (`11.94.0`) and `lightningcss` (`1.33.0`) are exact pins for the VitePress theme. `scripts/build_vitepress.mjs` writes the icon shapes of `@carbon/icons` into the shipped `theme/vitepress.css`, so a bump changes a shipped file and is `risk: critical`. Only `scripts/vitepress-theme.test.mjs` uses `lightningcss`, to check how Vite 8's CSS minifier treats `theme/vitepress.css` (the legal comment, the escaping in `url()`); that result can change between releases of Lightning CSS. `1.33.0` is what the Vite of VitePress `2.0.0-alpha.21` resolves, so move the pin together with `VITEPRESS_VERSION` (see Package, Use).

```sh
npm ci --ignore-scripts                 # no install scripts (IBM's telemetry), as in CI; before pip: the logo scripts read the fonts from node_modules
pip install --require-hashes --only-binary :all: -r scripts/requirements-logo.txt
npm run build:all                       # every generated file, in the order below (PYTHON=/path/to/python3 selects the interpreter, default python3)
CHROME=/path/to/chromium node scripts/render-previews.mjs  # every preview in both themes into .render/ (needs a Chromium; CHROME is required, not run in CI)
npm run site                            # documentation site into site/ (node scripts/build_site.mjs <dir> builds into another directory; it empties a previous site build there first, and refuses a non-empty directory without index.html and .nojekyll, the checkout, any directory above or inside it other than site/, and a symbolic link to one of them)
```

`npm run build:all` (`scripts/build_all.mjs`) is the one place that defines the order of the generation steps. It runs these commands, in this order, and stops at the first one that fails:

```sh
python3 scripts/build_logo.py           # logos from IBM Plex Mono; writes theme/logo-geometry.json
python3 scripts/build_product_logos.py  # product marks, lockups, icon SVGs and the Dokumentum icon layers
node scripts/build.mjs                  # = npm run build: tokens, the Carbon theme, bundle.css, bundle.js; reads theme/logo-geometry.json, writes theme/tokens.json
node scripts/build_vitepress.mjs        # the VitePress theme; reads theme/tokens.json
python3 scripts/build_assets.py         # pattern, social images; reads theme/tokens.json and theme/logo-geometry.json
node scripts/render_pngs.mjs            # product icon and social PNGs, products/manifest.json; needs the social SVGs
node scripts/build_icons.mjs            # Carbon icons as SVG; reads theme/brand.json
```

Each step reads files that an earlier step wrote. The order only works because the intermediate files (`theme/logo-geometry.json`, `theme/tokens.json`, the SVGs) are committed: a step run on its own, or out of order, still finds its inputs and silently uses the committed, possibly stale, version. Running `npm run build:all` is what makes them consistent. The single steps can be run by hand in this order, for example `npm run build` after changing `theme/brand.json`, but then the later steps are not refreshed.

`requirements-logo.txt` pins fontTools and brotli with the hashes of their wheels. CI (step "Generated files are committed", Python 3.13) runs `npm run build:all` after the two install lines and fails when it changes the tree; `npm test` also fails on a PNG that was not rendered again after its SVG changed, and on a README or CI that names the steps differently from `scripts/build_all.mjs`.

## Documentation site

The same content as on claude.ai, as a static site on GitHub Pages: **https://pklnx.github.io/design-system/**

- `.github/workflows/ci.yml` builds and deploys it, only on `main` (a push, or the workflow started by hand there) and only after the `check` job of the same run is green: the `pages-build` job (`npm run build`, `npm run site`) needs `check`, and the `pages-deploy` job needs `pages-build`, so a red CI run on `main` deploys nothing. Pull requests and other branches only run the checks. The deploy job runs no repository code (GitHub Pages deployment of the uploaded artifact, the only job with `pages: write` and `id-token: write`); a newer push to `main` cancels a deploy that is still running. The Node and npm steps come from `.github/actions/setup`, and every action is pinned by SHA with its version in a comment, to the same SHA wherever it is used (`actions/checkout` has to be in every job, and `actions/download-artifact` in the two release jobs that run no repository code). Only the Node prelude exists once, in the composite action. `scripts/workflows.test.mjs` checks these rules for every workflow and fails as soon as two occurrences of an action differ.
- Overview (brand book), colors, typography, spacing and size, assets, and one page per component with its live preview and guidelines. Theme switch between G100 and White.
- Repo and site are public.


## Publishing to claude.ai

The design system lives on claude.ai as the artifact ["pklnx design system"](https://claude.ai/artifact/1nh6P45ENo8t4FD2u6FwZt), an Artifact of type "Design System" in Claude. The standalone Claude Design site (claude.ai/design) holds no copy of it ([pklnx/design-system-legacy#59](https://github.com/pklnx/design-system-legacy/issues/59)). Claude publishes it from this repo:

- Files under `project/` are uploaded as files; SVGs and PNGs at any depth under `project/assets/<Group>/` as asset uploads, named by their path below the group folder (`products/dokumentum-mark-light.svg` in `Logos`). Their IDs are in `project/design-system.json` (`assetGroups`). Text files under `project/assets/` (the READMEs, `Logos/products/manifest.json`) are published as files.
- Each upload is pinned in `scripts/fixtures/claude-uploads.json`: `{"<blob>": {"path": "<Group>/<name>", "sha256": "…"}}`. The pin hashes the file in this repo as it was uploaded, never the copy claude.ai stores or the `sha256` of its asset listing (SVGs are stored re-serialized). The pins of the 29 assets indexed before pklnx/design-system-legacy#64 rest on the content equality shown in pklnx/design-system-legacy#51 and pklnx/design-system-legacy#59 (same rendering), not on byte equality.
- When an asset changes, `npm test` fails on its `size`, its pin or both, also when `npm run build:all` regenerates it (CI's "Generated files are committed" check stays green then). The fix goes into the same PR: upload the changed file from the PR branch; put the new `blob` and `size` into the index; replace its pin (the new blob as key, the old entry removed); and run `grep -rn <old id> project/`. Only a new blob key can carry a new hash, but the test cannot tell whether a changed hash came with a real upload, so the review checks it: every changed pin has a new blob in the index and its upload ID in the PR body. After the merge, the index and any changed text files are published. A new SVG or PNG under `project/assets/<Group>/` needs an upload, its upload ID in `order` and `files` of the index and a pin; never a made-up ID. A preview that shows the asset hard-codes its blob ID as `/_blob/<id>` (for example `project/components/SocialKit/preview.html`): replace the ID there, too, wherever it appears (`grep -rn <old id> project/`). There are no exceptions besides the text files (`scripts/design-system-index.test.mjs`).
- The previews link `../preview-shared.css`, `../preview-shared.js`, `../preview-din5008.css` and `../preview-din5008.js` (`project/components/`, see "Layout"): upload these four files with the previews, next to `bundle.js` and `bundle.css`, or the previews lose their body style, `P`/`h` and logos.
- The artifact stores uploaded SVGs re-serialized (explicit closing tags, no final newline), so its byte sizes differ from the `size` values in the index, which are the sizes of the files in this repo. A different size alone does not mean an asset is stale; compare the content (after XML canonicalization, or rendered with `@resvg/resvg-js`: equal rendering, not equal bytes). PNGs are stored byte for byte: read back by ID, they equal the repo file (checked for the 12 product PNGs on pklnx/design-system-legacy#64).
- Edits made directly in the claude.ai editor do not land here automatically. Pull them back and commit them before the next build.

## License

The [PolyForm Strict License 1.0.0](LICENSE); see [NOTICE](NOTICE). In short (`LICENSE` is the binding text):

- Use for noncommercial purposes only.
- No changes to the software and no new works based on it.
- No redistribution of the software.

For other uses, [open an issue](https://github.com/pklnx/design-system/issues).

Two parts are not under that licence:

- Brand assets (the name, wordmark, mark, pattern and social images, dokumentum's marks, lockups, app icons, app icon layers and social image, and archivum's marks, lockups, app icons and social image): all rights reserved, see [BRAND-ASSETS.md](BRAND-ASSETS.md). The package contains twelve of archivum's files (marks, lockups and app icons), which may be used unchanged as archivum's marks in its web interface, documentation and container image, as distributed by pklnx.space or built unchanged from archivum's published source, as `BRAND-ASSETS.md` ("In the package") says; no other brand asset is in the package.
- Third parties: Carbon (IBM, Apache-2.0; the custom-block icons inside `theme/vitepress.css` are Carbon icons from `@carbon/icons`), its dependencies (MIT, Apache-2.0), IBM Plex (SIL Open Font License 1.1): see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), generated by `npm run build`. The VitePress and DocSearch data of the test fixture in `scripts/fixtures/` (MIT) is not in the package; its notices are in `scripts/fixtures/NOTICE.md`. Carbon and IBM are trademarks of IBM; this project is not affiliated with or endorsed by IBM.

Versions up to and including 0.3.0 were released under the MIT License, and whoever received them under it keeps those rights. Versions after 0.3.0 are licensed under the PolyForm Strict License 1.0.0.
