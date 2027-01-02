# 模型汇总台（model-hub）

DSH 右侧栏「模型台」tab（guide 与面板标题「模型汇总台」）：**一个页面直接嵌入飞书多维表格「模型库」的三个固定视图（iframe）**：

| 区块 | 视图 | 内容 |
|---|---|---|
| 本地模型 | 筛选 `位置 = 本地` | 本机部署（Ollama / LM Studio / llama.cpp 等） |
| 云端模型 | 筛选 `位置 = 云端` | API 接入（DeepSeek / 豆包 / 通义千问 / 智谱 / Kimi 等） |
| 模型评测 | 不筛选，按 `综合分` 降序 | 评分 + 优点 / 缺点 + 推荐 / 不推荐场景 |

## 数据与视图

- 多维表格：personal agent养成系（base token `ZNjDb9TrpalLuCsw0macCeVdnld`），表「模型库」`tbltzojrU0qGT8OO`（位于「模型」文件夹）
- 固定视图链接：
  - 本地模型：`https://my.feishu.cn/base/ZNjDb9TrpalLuCsw0macCeVdnld?table=tbltzojrU0qGT8OO&view=vewvHFbvZH`
  - 云端模型：`https://my.feishu.cn/base/ZNjDb9TrpalLuCsw0macCeVdnld?table=tbltzojrU0qGT8OO&view=vew6iwQwPf`
  - 模型评测：`https://my.feishu.cn/base/ZNjDb9TrpalLuCsw0macCeVdnld?table=tbltzojrU0qGT8OO&view=vewIdzFaZR`
- 字段（33 个）：模型名称、位置（本地 / 云端）、使用状态（在用 / 已接入未用 / 未接入）、模态（文本 / 图片 / 音频 / 视频 / 向量·检索 / 3D·世界）、厂商、模型类型、档位定位、核心能力、平台/运行方式、模型ID/接入点、在哪用、上下文窗口_K、最大输出token、输入价格_元每百万token、输出价格_元每百万token、高并发低延迟特点、官方定价链接、说明、备注、综合分、质量、速度、成本、中文、工具调用、多模态、优点、缺点、推荐场景、不推荐场景、评测来源、评测日期、更新时间
- 初始把原「国内大模型API选型」的 23 条导入「模型库」（`位置=云端`、`模态=文本`，原表的厂商 / 类型 / 档位 / 核心能力 / 上下文 / 价格 / 链接 / 备注都保留）；使用状态、评分、优缺点等留空待补
- 数据的新增 / 编辑都在飞书多维表格里完成；插件只展示，不写飞书

## 界面行为

- 一页纵向排 3 个区块，每个 `<iframe>` 高 520px，外层可滚动；每块标题右侧「在飞书打开 ↗」可新标签打开对应固定视图
- 顶部「刷新」会重建 3 个 iframe 重新加载；不轮询、不保存本地数据
- 飞书登录：DSH 桌面端与 Chrome 的登录态不共享；首次打开若在 iframe 里显示飞书登录页，在面板内登录一次飞书即可
- 主题：外层容器 / 标题 / 链接沿用 DSH `--dsw-*` 变量；表格内部样式由飞书决定（浅色）

## 权限与边界

- 插件自身不读取、不保存飞书数据或凭证，不调用模型 API；iframe 内容与可编辑性由用户飞书账号权限决定（飞书页面可能设置自己的 Cookie / 本地存储）
- Host 端保留 `GET /plugins/model-hub/library` 与 `POST /plugins/model-hub/action`（原本地库 / 只读检测接口，向后兼容；当前界面不再调用），仍由 DSH webServer 连接准入保护，不读取 / 展示任何密钥值

## 文件

- `client.js`：右侧栏 tab（三个嵌入视图 + 刷新 + 在飞书打开）
- `index.js`：Host 端保留的本地库 / 只读检测路由
- `locale/zh.json`、`locale/en.json`：插件详情页元信息
- `cordis.patch.yml`、`icon.svg`、`package.json`、`README.md`

## 已知限制

- iframe 依赖飞书页面允许被嵌入（2027-01-02 用 Chrome 登录态实测可正常显示）；DSH 作为独立桌面 WebView 的登录态需首次登录
- 右侧栏较窄，飞书表格内可能出现横向滚动；固定视图用 `?table=...&view=...` 锁定
