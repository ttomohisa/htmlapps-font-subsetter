# Font Subsetter

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-font-subsetter/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-font-subsetter/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-font-subsetter/)

[日本語版 README](README.ja.md)

A single-HTML app for collecting the characters a web project actually uses and creating smaller WOFF2 webfonts without uploading fonts or source text to a server.

## 🚀 Live demo

### [Open Font Subsetter on GitHub Pages](https://ttomohisa.github.io/htmlapps-font-subsetter/)

GitHub Pages delivers the initial HTML. After it loads, font inspection, character collection, coverage checks, subsetting, preview, CSS generation, and ZIP export are processed locally on your device. The fonts and source files you select are not uploaded by the app.

[![Font Subsetter screenshot](assets/screenshot-en.png)](https://ttomohisa.github.io/htmlapps-font-subsetter/)

## Features

The header language button shows its target (`EN` / `JA`) with a localized accessible name and tooltip. The version is shown in Help → About this app and in the desktop footer. The footer and “Fully local processing” badge are hidden at 600 px and below. About this app includes the UTC build time and license information.

- **Collect the characters your site really uses** — Enter text directly, select Japanese presets, or add local TXT / MD / CSV / JSON / YAML / HTML / CSS / JS / TS / XML / SVG files.
- **See missing characters before export** — Coverage is checked from each font's `cmap`, with concrete missing characters and Unicode code points instead of relying on browser fallback rendering.
- **Copy a coverage report** — Keep a bounded plain-text snapshot of requested characters and each font’s status, supported/missing counts, and up to 500 missing Unicode labels. Unreadable coverage remains unknown.
- **Review font restrictions before subsetting** — Inspect OS/2 `fsType` and available license metadata. No Subsetting and Bitmap Embedding Only fonts are blocked; Restricted License fonts require an explicit rights/permission acknowledgement.
- **Subset multiple fonts together** — Process Regular / Bold / Italic and other TTF / OTF files with one shared character set while editing family, weight, style, and output filename per font.
- **Keep Variable Fonts variable** — CFF2 / `fvar`-based Variable Fonts remain variable during supported subsetting workflows.
- **Compare before and after** — Load the original font and generated WOFF2 side by side with editable preview text and a shared 16–72 px size control.
- **Export ready-to-use webfont assets** — Copy generated `@font-face` CSS with `unicode-range`, save individual WOFF2 files, or download a package containing `fonts/*.woff2`, `fonts.css`, `demo.html`, and `manifest.json`.
- **Fully local, single-HTML operation** — HarfBuzz, Brotli, Worker code, and the Joyo Kanji preset are embedded in the standalone app. Runtime CSP keeps `connect-src 'none'`.

## Quick start

### Use the web demo

Just [open the demo](https://ttomohisa.github.io/htmlapps-font-subsetter/). No installation or account is required.

### Use the downloaded single HTML

1. Download the standalone HTML from the [latest GitHub Release](https://github.com/ttomohisa/htmlapps-font-subsetter/releases/latest). The ZIP contains both HTML variants and documentation.
2. Open it in a current Chromium-based browser, Firefox, or Safari.
3. Add your fonts and source text/files. Everything is processed in the page.

`dist/index.self-extract.html` is a smaller gzip self-extracting variant. It restores the normal standalone HTML locally with `DecompressionStream` before the app starts.

### Build it yourself

1. Download or clone this repository.
2. On Windows, double-click `build-standalone.bat`.
3. Use the generated `dist/index.html` or `dist/index.self-extract.html`.

Python, Node.js, and a local web server are not required for the standard Windows build. The builder uses Windows PowerShell and the built-in `tar.exe`.

## Usage

While Help or a confirmation is open, background page scrolling is paused. On short screens, scroll inside the dialog to reach the last Help note or confirmation buttons; the header stays visible. Close, Esc, and backdrop dismissal keep their usual behavior.

1. Add one or more font files. TTF / OTF are supported as generation sources; WOFF / WOFF2 can also be added for inspection.
2. Open **Characters** and enter the text you want to keep, select presets, or add local source files.
3. Review **Font coverage** to see missing characters for each readable font and across the loaded set.
4. Check the font's `fsType` / license metadata. If a Restricted License font is legitimately authorized for your use, acknowledge that font individually.
5. Open **Output**, choose the fonts to generate, and review/edit family, weight, style, and output filename.
6. Generate the selected fonts. Processing runs one font at a time so one failure does not prevent later selected fonts from being attempted.
7. Select a successful output to compare the original font with the generated WOFF2.
8. Save individual WOFF2 files, copy the generated CSS, or download `font-subset.zip`.

If Create is unavailable, look next to the button for the reason and a shortcut to the relevant field. The comparison marks sample characters that are not included in the generated font.

### Character sources and presets

Supported source files are TXT, MD, CSV, JSON, YAML/YML, HTML/HTM, CSS, JS/MJS, TS, XML, and SVG. UTF-8, UTF-8 BOM, UTF-16LE BOM, and UTF-16BE BOM are supported. Shift_JIS is not auto-detected.

HTML / XML / SVG are parsed inertly; source code is not executed. Direct text, selected presets, and successfully read source files are merged by Unicode code point and deduplicated.

The built-in Japanese presets include printable ASCII, common Japanese symbols, Hiragana, Katakana, 2,136 Joyo Kanji, and a combined Japanese starter set. The starter set is intentionally not a guarantee for every Japanese string, so real project text should still be included for names, place names, variant forms, and non-Joyo kanji.

### Coverage and font restrictions

Coverage is read from the font's `cmap`, not from rendered fallback text. Missing characters are shown as the character plus `U+XXXX` / `U+XXXXXX`.

Choose **Copy coverage report** in Font coverage to copy the current snapshot. The report keeps complete counts, marks any truncation after 500 missing Unicode labels per font, and quotes filenames safely. It does not contain the original font bytes or source text, is not saved automatically, and is not added to the ZIP. The separate **Copy missing characters** action still copies the entire missing set.

The report button is unavailable until characters and fonts are present and inspection has finished. Clipboard access depends on the browser; a failed copy is reported without changing your work. Review clipboard contents before sharing. Coverage is based on Unicode code points and nonzero cmap glyph mappings; it is not a shaping or license guarantee.

`fsType` is treated as a technical flag stored in the font, not as an automatic legal determination that webfont use is permitted. Check the font's license / EULA as well.

### Webfont package

`font-subset.zip` contains only generated assets:

```text
font-subset.zip
├─ fonts/
│  ├─ <font-1>.woff2
│  └─ <font-2>.woff2
├─ fonts.css
├─ demo.html
└─ manifest.json
```

Original font files, entered text, and imported source-file contents are not included in the package. `fonts.css` uses relative `./fonts/...woff2` URLs, `font-display: swap`, and per-font `unicode-range` values built from requested characters that the source font actually contains.

## Publish with GitHub Pages

The repository includes a workflow that builds the fully embedded HTML and deploys `dist/` to GitHub Pages.

1. Push the repository to GitHub as `htmlapps-font-subsetter`.
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Push to `main`, or manually run **Deploy standalone app to GitHub Pages** from the Actions tab.
4. After a successful deployment, the app is available at `https://ttomohisa.github.io/htmlapps-font-subsetter/`.

Each push to `main` builds and verifies both standalone HTML files. After verification, a new version from `app.config.json` is tagged and published to GitHub Releases with both HTML files, the distribution ZIP and SHA-256 checksums. An existing release is left untouched. Pages publishes `dist/` when enabled. PR previews do not create tags or releases.

## Development and build layout

Run `node --test tests/dialog-layout.test.cjs` for modal CSS contracts and real dismissal/reopen handlers. Set `APP_HTML` to a readable or self-extract HTML path to check that variant. The canonical repository check requires Node.js 18+ and runs these tests, coverage-report tests, and header tests against source and both built variants, plus the icon tests. These checks do not simulate native layout or scrolling; verify desktop/mobile and 393 × 252 short-screen behavior in a browser. The standalone build itself still does not require Node.js.

Run `node scripts/check-header-regression.mjs` with Node.js to exercise the real app script for language detection, repeated toggles, saved-language reload, denied storage, version, and local-processing copy. Pass `dist/index.html` or `dist/index.self-extract.html` to check generated artifacts too. This source-level DOM-boundary test does not replace browser layout checks.

```text
.
├─ src/index.template.html       # Application source template
├─ app.config.json               # App metadata and release version
├─ vendor/                       # Pinned HarfBuzz/Brotli runtime + preset data
├─ test-data/                    # Generated regression fixtures
├─ tests/                        # Release/standalone regression checks
├─ build-standalone.bat          # Windows build entry point
├─ build-standalone.ps1          # Single-HTML builder
├─ assets/favicon.svg            # Canonical favicon/header icon
├─ dist/index.html               # Readable standalone release
├─ dist/index.self-extract.html  # Gzip self-extracting release
└─ .github/workflows/
   ├─ build-standalone.yml       # Pull-request build validation
   └─ deploy-pages.yml           # Automatic Pages deployment from main
```

### Build behavior

The builder:

- embeds the pinned HarfBuzz/Brotli runtime and Joyo preset data into the standalone HTML;
- gzip-compresses the larger HarfBuzz/Brotli runtime assets for smaller HTML size and expands them locally on first generation;
- records embedded-asset metadata and SHA-256 hashes;
- generates both readable and self-extracting standalone variants;
- preserves a restrictive CSP with runtime connections disabled;
- generates build/dependency/self-extract manifests in `dist/`.

Do not edit generated HTML directly. Change `src/index.template.html`, `app.config.json`, or the vendored source assets, then rebuild.

### Browser regressions

After rebuilding, run `node tests/release_filename_safety.cjs` with an existing Node.js Playwright test runtime. If that runtime is outside the repository, set `NODE_PATH` to its `node_modules` directory. To use installed Microsoft Edge on Windows:

```powershell
$env:NODE_PATH = 'C:\path\to\test-runtime\node_modules'
$env:PLAYWRIGHT_BROWSER_CHANNEL = 'msedge'
node tests/release_filename_safety.cjs
node tests/release_font_export.cjs
```

The font export regression generates two fonts in each local variant, reloads downloaded WOFF2 bytes with `FontFace`, and exports a ZIP with zero runtime network requests.

Without a channel override, the test uses Playwright's Chromium. It opens both generated files locally and checks literal punctuation filenames, output selection, Japanese/English, desktop/mobile, and zero runtime network requests.

### Coverage regression tests

With Node.js 18 or newer, run `node --test tests/coverage-report.test.cjs`. To run the same tests against a generated variant, set `FONT_COVERAGE_HTML` to its path. These tests execute the actual source functions with deterministic synthetic rectangle fonts; they do not replace the existing browser export and filename regressions. Optional fixture regeneration uses `python tests/fixtures/make_synthetic_font.py` with FontTools. Neither Node.js nor FontTools is required to run the app or its standard build.

## Privacy and runtime network protection

The generated app is designed for fully local processing:

- font bytes and source text stay in browser memory;
- original fonts and source text are not placed in the exported webfont package;
- no account, analytics, telemetry, cloud storage, CDN, or runtime API is required;
- CSP contains `connect-src 'none'`;
- HarfBuzz, Brotli, the subset Worker, and preset data are embedded in the HTML;
- only UI/language preferences are stored in `localStorage`; font files and source-file contents are not persisted there.

The GitHub Pages version still requires the initial HTML request. After the page loads, the app does not need to upload the selected files for its processing workflow. For disconnected use, use the generated standalone HTML locally where the browser/environment permits local file execution.

## Limitations

- TTF / OTF are the supported generation sources in v1.0.1. WOFF can be inspected but is not used as a generation source.
- Inspect character coverage and available font metadata in WOFF2 files. Collections and WOFF2 font data exceeding 100 MiB after decompression are not supported.
- TTC / OTC face selection is not supported.
- Shift_JIS source files are not auto-detected.
- Missing characters do not block generation; they simply cannot appear in that font's output.
- Japanese presets are practical starter sets, not complete coverage for every Japanese name, place, variant, or symbol.
- Variable Font axis pinning is not supported; supported Variable Fonts remain variable instead.
- Color-font formats and less common layout systems are best-effort and are not part of the v1.0.1 compatibility guarantee.
- `fsType` alone does not determine whether your license permits webfont use.
- Large fonts and many simultaneous inputs can consume substantial browser memory. Limits are 100 MB per font, 12 fonts, and 300 MB total font data.
- Character-source limits are 10 MB per file, 200 files, and 50 MB total source data.

## Dependencies

| Library / data | Version | License | Purpose |
| --- | --- | --- | --- |
| harfbuzzjs / HarfBuzz | commit `78b9927` | MIT / HarfBuzz permissive license | TTF/OTF subsetting |
| brotli.js | 1.3.3 | MIT | WOFF2 table compression |
| base64-js | 1.5.1 | MIT | Dependency used by the vendored Brotli bundle |
| Joyo Kanji preset data | 2010 table, 2,136 code points | application data | Japanese character preset |

The release does not fetch these dependencies at runtime. Exact hashes and provenance are recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [`vendor/README.md`](vendor/README.md).

## Test data

`test-data/` contains generated fonts and source files for coverage, multi-font, `fsType`, source-decoding, and Webfont Package regression tests. The font fixtures are purpose-built test data rather than redistributed third-party font artwork.

## Contributing

Bug reports and feature proposals are welcome through GitHub Issues. See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance.

## License

Copyright © 2026 ttomohisa

Licensed under the [MIT License](LICENSE).

## Version and licensing

In Help, open **About this app** for the version, UTC build time, full app license and source address. This works even in a saved HTML file with no connection. **Copy version info** copies only public build details. Input and filenames stay out of the clipboard. Review the separate credits and licenses for bundled software or assets.

## v1.0.5

Explain unsupported characters, hide save and preview actions when all fonts fail, and keep source file selection on a single tab stop.

## v1.0.6

Show the font count in the header after import. The add and remove buttons stay available on narrow screens and after rotation. English file counts now distinguish one file from multiple files.

## v1.0.7

The file picker now uses the same accessible name as the font selection button.

## v1.0.8

Keep all four font list and batch selection button labels visible and available to assistive technology on small screens.
