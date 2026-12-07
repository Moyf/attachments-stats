# Attachments Stats

[![Release](https://img.shields.io/github/v/release/Moyf/attachments-stats?label=Release)](https://github.com/Moyf/attachments-stats/releases/latest)
[![GitHub Downloads](https://img.shields.io/github/downloads/Moyf/attachments-stats/total?label=GitHub%20Downloads)](https://github.com/Moyf/attachments-stats/releases)
[![Issues](https://img.shields.io/github/issues/Moyf/attachments-stats?label=Issues)](https://github.com/Moyf/attachments-stats/issues)
[![Stars](https://img.shields.io/github/stars/Moyf/attachments-stats?logo=github&label=Stars)](https://github.com/Moyf/attachments-stats/stargazers)
[![MIT License](https://img.shields.io/github/license/Moyf/attachments-stats)](LICENSE)

English | [中文文档](README-zh.md)

See how many images you’ve selected and how much space they’ll take before downloading them in Obsidian.

## Usage

1. Open a Markdown note with remote or inline images.
2. Run Obsidian’s built-in **Download attachments for current file** command.
3. Look in the lower-left corner of the dialog for the live selection summary, such as `Selected 18/18 images (total 12.4 Mb)`.

The interface follows Obsidian’s language and supports English and Simplified Chinese. Other languages fall back to English wording while retaining locale-specific number formatting.

## Installation

Requires **Obsidian Desktop 1.16.1 or later**. The plugin integrates with the built-in download dialog, so a future Obsidian update may require a compatibility update.

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest GitHub release](https://github.com/Moyf/attachments-stats/releases/latest).
2. Place the three files in `<vault>/.obsidian/plugins/attachment-download-stats/`. Keep this folder name if updating an existing installation.
3. Restart Obsidian, then enable **Attachments Stats** under **Settings → Community plugins**.

## How sizes are measured

- The plugin uses the embedded image data or the original image’s full decoded byte count when the browser makes it available. `Kb` and `Mb` are calculated in powers of 1024 bytes and shown with up to one decimal place.
- When that data is missing, the plugin may send a metadata-only HTTP `HEAD` request to the selected image’s original URL, including its query string. It doesn’t follow redirects or add cookies or authorization headers. Probes are limited to 32 URLs per dialog, four concurrent requests, and four seconds per request.
- If the size of any selected image can’t be confirmed, the total shows **size unknown**; the selection count still updates. The plugin doesn’t download an additional image body to compute the total. Obsidian handles previews and downloads as usual.

## Development

Use Node.js 20.12 or later and run `npm ci` then `npm run build`. The three plugin files are written to `dist/`. To install the build in a test vault, set `VAULT_PATH` (or copy `.env.example` to `.env` and fill in the vault path), then run `npm run build:local`.

## License

[MIT](LICENSE)
