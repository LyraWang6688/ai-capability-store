# file-quote-to-input

在 DSH 的**文档预览头部**加一个「引用到输入框」按钮：把右侧当前打开的文件文字，作为一条引用放进当前会话的输入框。

## 做什么

- 按钮出现在 `sidebar.right.tab.document.actions`（文档预览工具栏，仅文本类预览的头部）
- 点击后分页读全这个文件的文本（`ctx.remote.workspaceFiles.read`，循环到 `eof`）
- 通过 `inputActions.insertQuote(text, summary)` 把全文作为引用插入**当前会话输入框**（可继续编辑，不会自动发送）
- 摘要显示：`引用 <文件名>` / 绝对路径 / 行数 / 前 200 字预览

## 安装

在 DSH 插件页按 npm 包名安装：`@lyra_wang/dsh-file-quote-to-input`（需要 DSH 桌面端）。

## 限制

- 只对文档预览能渲染的**文本类**文件生效（Markdown / 代码 / 纯文本）；二进制文件不在这个 slot 上
- 读的是当前会话 workspaceFiles 能读到的路径（由文档预览给出 `absolutePath`）
- 单个文件逐页读全，最多 200 页（防止无限循环）；超大文件不建议引用
- 依赖 DSH 的 slot/props：`sidebar.right.tab.document.actions` 的 owner `absolutePath`、SessionStandardProps 的 `inputActions` / `sessionId`

## 验证（2026-12-16，DSH 桌面端）

在 DSH 窗口的右侧文档预览（`60岁爸爸-字幕-纯文本.txt`）头部看到了「引用到输入框」按钮。
