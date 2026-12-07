# Attachments Stats

[![Release](https://img.shields.io/github/v/release/Moyf/attachments-stats?label=Release)](https://github.com/Moyf/attachments-stats/releases/latest)
[![GitHub Downloads](https://img.shields.io/github/downloads/Moyf/attachments-stats/total?label=GitHub%20Downloads)](https://github.com/Moyf/attachments-stats/releases)
[![Issues](https://img.shields.io/github/issues/Moyf/attachments-stats?label=Issues)](https://github.com/Moyf/attachments-stats/issues)
[![Stars](https://img.shields.io/github/stars/Moyf/attachments-stats?logo=github&label=Stars)](https://github.com/Moyf/attachments-stats)
[![MIT License](https://img.shields.io/github/license/Moyf/attachments-stats)](LICENSE)

English | [中文文档](README-zh.md)

See how many images you’ve selected and how much space they’ll take before downloading them in Obsidian.

## Usage

1. Open a Markdown note with remote or inline images.
2. Run Obsidian’s built-in **Download attachments for current file** command.
3. Look in the lower-left corner of the dialog for the live selection summary, such as `Selected 18/18 images (total ≈12.4 Mb)`.

The interface follows Obsidian’s language and supports English and Simplified Chinese. Other languages fall back to English wording while retaining locale-specific number formatting.

## Installation

Requires **Obsidian Desktop 1.16.1 or later**. The plugin integrates with the built-in download dialog, so a future Obsidian update may require a compatibility update.

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest GitHub release](https://github.com/Moyf/attachments-stats/releases/latest).
2. Place the three files in `<vault>/.obsidian/plugins/attachment-download-stats/`. Keep this folder name if updating an existing installation.
3. Restart Obsidian, then enable **Attachments Stats** under **Settings → Community plugins**.

## How sizes are measured

- The plugin counts embedded image data directly. For remote images it queries metadata with `HEAD` through the same Obsidian network API the downloader uses, including its normal redirect handling. It does not draw sizes from previews, which can receive a different version.
- `≈` marks a total that includes a remote estimate. A usable response must identify an image and give its full, uncompressed length. If the server declares that the response varies by request headers (`Vary`), the plugin accepts only dimensions known to match the downloader’s default request on desktop (`Accept`, `Accept-Encoding`, `Origin`, `User-Agent`). The server can still return a different size when the download starts. `Kb` and `Mb` use powers of 1024 bytes and are rounded to one decimal place.
- If only some sizes are available, the subtotal ends with `+`. Hover over or focus it to see the available and unknown counts. If none are available, the total shows **size unknown**. The plugin limits probes to 32 URLs per dialog and four requests in flight. It stops waiting for a result after four seconds and does not fetch a second image body. Obsidian handles previews and downloads as usual.

## Development

Use Node.js 20.12 or later and run `npm ci` then `npm run build`. The three plugin files are written to `dist/`. To install the build in a test vault, set `VAULT_PATH` (or copy `.env.example` to `.env` and fill in the vault path), then run `npm run build:local`.

While the dialog is open, run `app.plugins.plugins["attachment-download-stats"].getProbeDiagnostics()` in the developer console to inspect per-dialog outcome counts. Diagnostics are held in memory until the dialog closes or the plugin unloads; the returned counts omit URLs, headers, and note content.

## License

[MIT](LICENSE)
