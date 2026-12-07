# Attachments Stats

[English](README.md) | 简体中文

在 Obsidian 下载图片前，先看已选张数和总大小。

## 用法

1. 打开一篇包含远程图片或内嵌图片的 Markdown 笔记。
2. 在命令面板运行 Obsidian 内置的 **下载当前文件的附件**（**Download attachments for current file**）。
3. 在弹窗左下角查看实时统计，例如 `已选 18/18 张（共 12.4 Mb）`。

插件随 Obsidian 界面语言切换，支持简体中文和英文。其他语言回退到英文文案，数字继续按当前地区格式显示。

## 安装

需要 **Obsidian 桌面版 1.16.1 或以上**。插件依赖内置下载弹窗的结构；未来 Obsidian 更新后可能需要适配。

1. 从 [GitHub 最新版本](https://github.com/Moyf/attachments-stats/releases/latest) 下载 `main.js`、`manifest.json` 和 `styles.css`。
2. 将三个文件放到 `<库>/.obsidian/plugins/attachment-download-stats/`。更新已有安装时，沿用原目录名。
3. 重启 Obsidian，再到 **设置 → 第三方插件**启用 **Attachments Stats**。

## 大小统计和网络请求

- 优先使用内嵌图片的数据，或浏览器可提供的完整原图解码后字节数。`Kb` 和 `Mb` 按 1024 字节进位，最多显示一位小数。
- 无法取得这些数据时，插件可能向所选图片的原始 HTTP URL（含查询参数）发送仅查询元数据的 `HEAD` 请求。不跟随重定向，也不附加 Cookie 或认证头。每次打开弹窗最多探测 32 个 URL，同时最多 4 个，每个请求限时 4 秒。
- 只要有一张选中图片无法确认大小，总计就显示**大小未知**，张数仍实时更新。插件不会为了统计再下载图片内容；预览和下载仍由 Obsidian 处理。

## 开发

使用 Node.js 20.12 或以上，运行 `npm ci` 和 `npm run build`，三个插件文件会生成到 `dist/`。如需复制到测试库，设置 `VAULT_PATH`（或复制 `.env.example` 为 `.env` 并填写库路径），再运行 `npm run build:local`。

## 许可证

[MIT](LICENSE)
