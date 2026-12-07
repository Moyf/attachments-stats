# Attachments Stats

[English](README.md) | 简体中文

在 Obsidian 下载图片前，先看已选张数和总大小。

## 用法

1. 打开一篇包含远程图片或内嵌图片的 Markdown 笔记。
2. 在命令面板运行 Obsidian 内置的 **下载当前文件的附件**（**Download attachments for current file**）。
3. 在弹窗左下角查看实时统计，例如 `已选 18/18 张（共 ≈12.4 Mb）`。

插件随 Obsidian 界面语言切换，支持简体中文和英文。其他语言回退到英文文案，数字继续按当前地区格式显示。

## 安装

需要 **Obsidian 桌面版 1.16.1 或以上**。插件依赖内置下载弹窗的结构；未来 Obsidian 更新后可能需要适配。

1. 从 [GitHub 最新版本](https://github.com/Moyf/attachments-stats/releases/latest) 下载 `main.js`、`manifest.json` 和 `styles.css`。
2. 将三个文件放到 `<库>/.obsidian/plugins/attachment-download-stats/`。更新已有安装时，沿用原目录名。
3. 重启 Obsidian，再到 **设置 → 第三方插件**启用 **Attachments Stats**。

## 大小统计和网络请求

- 内嵌图片直接按数据计数；远程图片使用与 Obsidian 原生下载相同的网络 API 发出 `HEAD`，沿用其重定向行为。预览可能收到不同版本，所以不采用预览的字节数。
- 总计带 `≈` 表示含远程图片的估算。只有图片响应给出完整且未经过 HTTP 压缩的长度时才采用。如果服务器声明响应随请求头变化（`Vary`），仅接受经验证与桌面原生下载默认请求匹配的字段（`Accept`、`Accept-Encoding`、`Origin`、`User-Agent`）。开始下载时服务器仍可能返回不同大小。`Kb` 和 `Mb` 按 1024 字节进位，最多显示一位小数。
- 只有部分图片取得大小时，小计末尾加 `+`。悬停或用键盘聚焦可查看有大小和未知的张数。如果都未取得，总计显示**大小未知**。每个弹窗最多探测 32 个 URL，同时最多 4 个请求，每个结果最多等待 4 秒。统计不会再下载一遍图片，预览和下载仍由 Obsidian 处理。

## 开发

使用 Node.js 20.12 或以上，运行 `npm ci` 和 `npm run build`，三个插件文件会生成到 `dist/`。如需复制到测试库，设置 `VAULT_PATH`（或复制 `.env.example` 为 `.env` 并填写库路径），再运行 `npm run build:local`。

弹窗打开时，可在开发者控制台执行 `app.plugins.plugins["attachment-download-stats"].getProbeDiagnostics()` 查看每个弹窗的探测分类计数。诊断仅在内存中保留至弹窗关闭或插件卸载；返回结果不包含 URL、请求头或笔记内容。

## 许可证

[MIT](LICENSE)
