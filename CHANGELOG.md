# Changelog

## [0.1.1](https://github.com/Moyf/attachments-stats/releases/tag/0.1.1) - 2026-12-07

### 🐛 Fixed

- **Download size estimates**: Query remote metadata through Obsidian’s download network path, including supported `Vary` headers, so estimates target the version the downloader requests. The `≈` marker distinguishes remote estimates from exact inline sizes.

### 🚀 Added

- **Known-size subtotal**: When some selected sizes are unknown, show the known subtotal with a `+` and reveal both counts on hover or keyboard focus.
- **Local probe diagnostics**: Inspect anonymous outcome counts while the download dialog is open.

<details>
<summary>中文说明（点击展开）</summary>

### 🐛 修复

- **下载大小估算**：远程图片沿用 Obsidian 的下载请求路径，只采用可匹配的 `Vary` 条件，以下载器请求的版本为准做估算。带 `≈` 的大小含远程估算，内嵌图片仍可精确计数。

### 🚀 新增

- **已知大小小计**：部分选中图片的大小未知时，用 `+` 标注已知小计，悬停或键盘聚焦可查看两类张数。
- **本地探测诊断**：下载弹窗打开时，可查看匿名探测结果计数。

</details>

## [0.1.0](https://github.com/Moyf/attachments-stats/releases/tag/0.1.0) - 2026-12-07

### 🚀 Added

- **Live attachment stats**: See the selected image count and total size in Obsidian’s built-in attachment download dialog. If any selected size is unavailable, the count still updates.
- **Language support**: English and Simplified Chinese wording with locale-aware numbers and English fallback.

<details>
<summary>中文说明（点击展开）</summary>

### 🚀 新增

- **实时附件统计**：在 Obsidian 内置附件下载弹窗中查看已选图片张数和总大小。大小无法确认时，张数仍实时更新。
- **语言支持**：支持英文和简体中文，数字按当前地区格式显示，其他语言回退到英文。

</details>
