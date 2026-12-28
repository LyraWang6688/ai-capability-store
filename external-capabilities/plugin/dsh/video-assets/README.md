# AI 视频素材面板（video-assets）

DSH 右侧栏里的 AI 视频制作素材库，按项目制管理：**项目 → 母版 / 任务 → 文本、图片、音频、视频**。母版和任务素材一视同仁：都能拖入、都能引用到对话框；每个任务还带 5 个社交平台发布链接。

## 结构

- **项目**：一个大项目，例如「福宝和福莱」（以后还会有别的项目）
  - **母版**：所有任务都要参考的共用素材，例如定妆照、邯美皮鞋背景母版 v39
  - **任务**：项目里的一次具体制作，例如「这次的歌曲拍摄」
    - **素材四类**：文本（歌词、分镜、提示词…）、图片（关键帧、定妆照、背景…）、音频（歌曲、切片…）、视频（原片、样片、成片…）
    - **发布链接**：微信公众号、微信视频号、小红书、汽水音乐、抖音（每个平台一个链接）

> 「同步到飞书」尚未实现（待确认同步目标/范围后再加）。

## 入口与用法

右侧栏 tab 名：**视频素材**（guide 标题「AI 视频素材」）。首次打开自动选中最近有素材活动的项目与任务/母版；4 秒轮询同步智能体登记的新素材（顶部「刷新」可立即拉取）。

1. 顶部选 **项目**（可新建 / 重命名 / 删除；项目里还有素材时删除按钮禁用并提示数量）。
2. 中间选 **母版** 或某个 **任务**（任务可新建 / 改名 / 删除；任务里还有素材时删除按钮禁用并提示数量）。
3. 任务栏下方：**发布链接** —— 点「发布链接」打开五个平台的输入框，保存后在任务栏下方显示为可点击的链接芯片；也会写入导出的项目清单。
4. 类型筛选：全部 / **文本 / 图片 / 音频 / 视频**；状态：全部状态 / 待确认 / 已选用 / 已废弃；搜索覆盖标题、文件名、标签、备注、文本正文。
5. **拖拽导入**（母版与任务都支持）：
   - 本地文件拖进面板（文本 txt/md/srt、图片、音频、视频）；
   - **对话里的内容直接拖进面板**：选中的文本存为文本素材；媒体（文件、`text/uri-list`、`<img>/<audio>/<video>` 的 src 或链接）导入为对应素材；文本链接存为文本素材；
   - 拖入落点 = **当前选中的「母版」或任务**（页脚实时显示「添加到：项目 / 母版或任务」）。
6. **添加素材**（多选文件）与 **新建文本**（写歌词、分镜、提示词）。
7. 点素材卡片打开详情：图片 / 视频 / 音频页内预览（视频音频支持拖动进度），修改标题、状态、标签、备注、所属项目 / 任务 / 母版，复制原始路径（上传素材显示库内路径），删除素材。
8. **引用到对话框**（母版与任务素材都支持）：详情里点「引用到对话框」，或把素材卡片拖到对话框输入框；文件类引用含【素材引用 · 类型】标题 + 路径 + 项目/任务，文本素材引用含正文。
9. **导出项目清单**：把当前项目按母版 + 各任务生成 Markdown 清单（任务含发布链接；素材含路径、状态、标签、备注、文本正文）。

## Host 工具 `video_asset`

| action | 作用 |
|---|---|
| `add` | 登记本地文件（`path`），复制进托管库并保留原路径；`project` / `task` / `master: true`（母版）/ `kind`（text/image/audio/video，省略按扩展名）/ `title` / `status` / `tags` / `note` |
| `add_text` | 保存一段文本（`title` + `text`） |
| `list` | 查询：按 `project`、`task`（传 `母版` 或 `master: true` 只列母版素材）、`kind`、`status`、`query`、`limit`；返回的 projects.tasks 带 `publishLinks` |
| `update` | 按素材 `id` 改标题/状态/标签/备注/正文，或用 `project` / `task` / `master: true` 移动归属 |
| `task_update` | 设置某任务的 `publishLinks`（`wechat_mp` / `wechat_channels` / `xiaohongshu` / `qishui` / `douyin`，只改传入的键）与 `note` |

`add` / `add_text` 遇到不存在的项目名或任务名自动创建；`master: true` 或 `task: "母版"` 表示母版。状态：`pending`（待确认）/ `approved`（已选用）/ `rejected`（已废弃）。

例子：

```json
{ "action": "add", "path": "/abs/新背景_定稿_v39.png", "project": "福宝和福莱", "master": true, "title": "邯美皮鞋背景母版 v39", "status": "approved" }
{ "action": "add", "path": "/abs/2A_冷风.mp4", "project": "福宝和福莱", "task": "这次的歌曲拍摄", "title": "2A 冷风", "status": "pending" }
{ "action": "add_text", "project": "福宝和福莱", "task": "这次的歌曲拍摄", "title": "歌词定稿", "text": "冷风嗖嗖往嘴里灌……" }
{ "action": "task_update", "project": "福宝和福莱", "task": "这次的歌曲拍摄", "publishLinks": { "douyin": "https://v.douyin.com/…", "xiaohongshu": "https://…" } }
```

## Host 路由（同源，走 DSH 连接鉴权）

| 路由 | 说明 |
|---|---|
| `GET /plugins/video-assets/library` | 读取整个库（projects / tasks / assets，素材带 `storedPath`） |
| `POST /plugins/video-assets/action` | `project.create/rename/delete`、`task.create/rename/update/delete`（`task.update` 可改 `publishLinks`、`note`、`name`）、`asset.update/delete`、`text.create/update` |
| `POST /plugins/video-assets/upload?projectId=…&taskId=…&filename=…` | 原始字节流上传；`taskId=__shared__` 表示母版 |
| `GET /plugins/video-assets/media?assetId=…` | 返回库内文件（只按 assetId；支持 HTTP Range / 206、HEAD、416） |

## 数据与权限

- 数据目录：`<DSH_HOME>/storages/video-assets/`（默认 `~/.dsh/storages/video-assets/`）：`library.json`（projects / tasks / assets；任务含 `publishLinks`）+ `files/`（素材副本 `<assetId>.<ext>`）。
- 素材入库时复制进 `files/`，`originalPath` 保留来源路径；上传素材的路径显示为库内路径。
- 不联网、不需要账号或 API Key；只读写本插件自己的数据目录；不追加会话事件、不读写其他插件状态。
- 上传上限 2 GB；扩展名白名单（文本 txt/md/markdown/srt；图片 png/jpg/jpeg/webp/gif/bmp/svg/tif/tiff/avif；音频 wav/mp3/m4a/aac/flac/ogg/opus/aiff；视频 mp4/mov/m4v/webm/mkv/avi/mpg/mpeg）；文本上限 300,000 字符；发布链接每平台上限 2048 字符。
- 删除项目 / 任务前要求清空其素材；删除素材同时删除库内副本；引用只通过 slot 标准 `inputActions` 写入当前会话输入框草稿，不自动发送。
- 数据兼容：早期 0.1.0 开发版使用 `nodes` / `nodeId`，读取时自动迁移为 `tasks` / `taskId`。

## 已知限制

- 音频 / 视频时长依赖本机 `ffprobe`；不可用时仍可入库与预览，只不显示时长。
- 从对话拖入依赖浏览器拖拽负载：同源 / blob / 数据 URL 可导入；跨域拒绝读取的远程 URL 会提示失败并建议先保存到本地再拖入/选择文件。
- 「引用到对话框」与拖卡片到输入框需要面板拿到 `inputActions`；拿不到时提示打开对话视图后重试。拖卡片到输入框依赖宿主 composer 接收 text/plain 拖放。
- 「同步到飞书」尚未实现。
- 不自动扫描本地目录、不带云同步 / 多人协作 / 视频剪辑 / AI 自动打标签。

## 安装（发布后）

```bash
dsh plugin --profile desktop add @lyra_wang/dsh-video-assets
```

## 文件

- `index.js` — Host：存储（library.json + files/）、四条路由、`video_asset` 工具（add / add_text / list / update / task_update）、图片尺寸与 ffprobe 时长探测、数据迁移。
- `client.js` — Client：右侧栏 tab 面板，中英 locale，主题 token 样式，任务发布链接弹窗，卡片拖拽与引用输入框，未保存确认 / Esc 关闭等。
- `locale/zh.json`、`locale/en.json` — 插件元信息。
- `cordis.patch.yml` — `id: dsh-video-assets` 插入插件。
- `icon.svg` — 插件图标。
