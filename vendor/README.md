# Vendored runtime assets

These files are embedded by `build-standalone.ps1`; the released HTML does not fetch them at runtime.

| File | Source | SHA-256 |
|---|---|---|
| `harfbuzz-subset.wasm` | harfbuzz/harfbuzzjs commit `78b9927df9447e80b11bb523cdb8ed2dcd73b3d0`, successful GitHub Actions build artifact | `6be44956ad4bc7f83383a7ac3a75c7ea739504ee5ee3e9dfbd65a849e9320242` |
| `brotli-worker-bundle.js` | `brotli@1.3.3` plus `base64-js@1.5.1`, bundled for a Worker; Browser Kitty capacity/CSP fixes applied to the wrapper | `6ce4826500bcc1f18801d6d609e25f8dba45e3ccf6fc1504158fa5325047f25b` |
| `subset-worker-core.js` | Browser Kitty Font Subsetter application worker core (introduced in v0.2.0) | `2db7ceab81fac45eafdd932dbf56170d67ce660593396fbbdc9465c0bf190b0e` |
| `joyo-kanji-2010.txt` | 2,136-code-point application data based on the 2010 Joyo Kanji Table; `𠮟` used for the Joyo entry | `1c236fce77ab1eeb0c950338d559d29cd2e4446f1627e340f60f02d79436f825` |

The HarfBuzz artifact was taken from the upstream successful build for the pinned commit rather than downloaded at app runtime.

The Brotli wrapper fixes pass the actual allocated `input length + 1024` output capacity to the encoder and remove two legacy `eval(...)` fallbacks that are unnecessary in the Worker bundle. This avoids false compression failures on short/incompressible inputs and keeps the vendored runtime compatible with the app's restrictive CSP. The wrapper exposes the existing decoder for WOFF2 inspection without loading the encoder in the inspection worker.

`joyo-kanji-2010.txt` is application character-set data, not executable third-party runtime code. The v0.5.0 build embeds it directly so presets remain available offline. The Japanese starter preset is intentionally documented as incomplete for names, variants, and non-Joyo characters.
