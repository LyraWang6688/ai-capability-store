# AI 创作工作台（ai-creation-studio）

DSH 右侧栏里的 AI 创作素材库，按项目制管理：**项目 → 母版 / 任务 → 文本、图片、音频、视频**。母版和任务素材一视同仁：都能拖入、都能引用到对话框；每个任务还带 5 个社交平台发布链接。

## 结构

- **项目**：一个大项目，例如「福宝和福莱」（以后还会有别的项目）
  - **母版**：所有任务都要参考的共用素材，例如定妆照、邯美皮鞋背景母版 v39
  - **任务**：项目里的一次具体制作，例如「这次的歌曲拍摄」
    - **素材四类**：文本（歌词、分镜、提示词…）、图片（关键帧、定妆照、背景…）、音频（歌曲、切片…）、视频（原片、样片、成片…）
    - **发布链接**：微信公众号、微信视频号、小红书、汽水音乐、抖音（每个平台一个链接）

> 「同步到飞书」尚未实现（待确认同步目标/范围后再加）。

## 入口与用法

右侧栏 tab 名：**AI 创作**（guide 与面板标题「AI 创作工作台」）。4 秒轮询同步智能体登记的新素材（顶部「刷新」可立即拉取）。

1. 顶部是**项目卡片**（封面 + 项目名 + 任务数/素材数）；**点击**项目卡片进入项目，点「切换项目」回到项目列表。可新建 / 重命名 / 删除项目（项目里还有素材时不能删）。**不会自动生成「默认项目」或「默认任务」**：库为空时显示「还没有项目」，新建项目后也需要自己点「＋ 任务」创建任务。
2. 进入项目后，**母版**展示在项目下方（固定缩略图条，整个项目通用）：点缩略图直接预览图片 / 视频或播放音频，点名称打开详情；也可拖到对话框引用。
3. **任务卡片**（封面 + 任务名 + 素材数）点击后进入**独立任务页**（顶部「← 返回项目」回到项目页）；可新建 / 改名 / 删除任务 / 填发布链接（任务里还有素材时不能删）。
4. **封面图**：项目卡片和任务卡片各有一张封面；点「设置封面 / 更换封面」从已有图片素材里选一张（可清除）。项目封面从该项目所有图片素材选，任务封面从该任务图片 + 母版图片里选；没有图片素材时显示「暂无封面」。
5. **草稿 / 定稿分区**：每个任务的素材区分为 **草稿** 和 **定稿** 两区（`status`：`pending` = 草稿，`approved` = 定稿；`rejected` 旧素材归在草稿区）。新素材默认进草稿；在素材详情「分区」里切换。
6. **发布链接**：点「发布链接」打开五个平台的输入框，保存后在任务栏下方显示为可点击的链接芯片；也会写入导出的项目清单。
7. 类型筛选：全部 / **文本 / 图片 / 音频 / 视频**；搜索覆盖标题、文件名、标签、备注、文本正文。
8. **拖拽导入**（需先点击选中任务）：
   - 本地文件拖进面板（文本 txt/md/srt、图片、音频、视频）；
   - **对话里的内容直接拖进面板**：选中的文本存为文本素材；媒体（文件、`text/uri-list`、`<img>/<audio>/<video>` 的 src 或链接）导入为对应素材；文本链接存为文本素材；
   - 拖入落点 = **当前选中的任务**（页脚实时显示「添加到：项目 / 任务」）。
9. **添加素材**（多选文件）与 **新建文本**（写歌词、分镜、提示词），需先选中任务。
10. 素材卡片交互：点图片 / 视频缩略图直接预览（弹出大图 / 播放器，可点「详情」进入详情），点音频 ♪ 直接播放（再点暂停，底部显示进度），点文字或标题打开详情：修改标题、分区（草稿/定稿）、标签、备注、所属项目 / 任务 / 母版，复制原始路径（上传素材显示库内路径），删除素材。
11. **引用到对话框**（母版与任务素材都支持）：详情里点「引用到对话框」，或把素材卡片拖到对话框输入框；文件类引用含【素材引用 · 类型】标题 + 路径 + 项目/任务，文本素材引用含正文。
12. **导出项目清单**：把当前项目按母版 + 各任务生成 Markdown 清单（任务含发布链接；素材含路径、状态、标签、备注、文本正文）。
13. **画板（白板）**：每个任务可以建**多块画板**（如「人物结构」「镜头走位」），任务页里画板区放在**定稿前面**。点画板打开大窗编辑器：自由画笔、直线、箭头、矩形、椭圆、文字（点击画布输入、双击改字）、插入项目已有图片（母版 + 本任务图片，拖动/缩放）；选择后拖动元素、Delete 删除、撤销/重做、清空；改完自动保存（约 0.9 秒）。右上「存为图片素材」把整块画板导出为 PNG，存进当前任务草稿区，方便用看图读画板内容。

## Host 工具 `ai_creation_asset`

| action | 作用 |
|---|---|
| `add` | 登记本地文件（`path`），复制进托管库并保留原路径；`project` / `task` / `master: true`（母版）/ `kind`（text/image/audio/video，省略按扩展名）/ `title` / `status` / `tags` / `note` |
| `add_text` | 保存一段文本（`title` + `text`） |
| `list` | 查询：按 `project`、`task`（传 `母版` 或 `master: true` 只列母版素材）、`kind`、`status`、`query`、`limit`；返回的 projects.tasks 带 `publishLinks` |
| `update` | 按素材 `id` 改标题/状态/标签/备注/正文，或用 `project` / `task` / `master: true` 移动归属 |
| `task_update` | 设置某任务的 `publishLinks`（`wechat_mp` / `wechat_channels` / `xiaohongshu` / `qishui` / `douyin`，只改传入的键）与 `note` |

`add` / `add_text` 遇到不存在的项目名或任务名自动创建；`master: true` 或 `task: "母版"` 表示母版。

## Host 工具 `ai_creation_board`

| action | 作用 |
|---|---|
| `list` | 按 `project` / `task` 列出画板元数据（id、标题、元素数、更新时间） |
| `get` | 读一块画板（含 `elements`；image 元素会附带解析到的素材信息 `images`） |
| `create` | 在任务里新建一块空画板（`project`、`task`、`title`） |
| `add` | 往画板追加元素（`boardId` + `elements`） |
| `update` | 替换画板全部元素 / 改标题（`boardId` + `elements` / `title`） |
| `delete` | 删除画板（`boardId`） |

画板逻辑尺寸 1600×1000（左上角为原点）。元素格式：`stroke {type:"stroke", points:[[x,y],…], color, width}`；`line` / `arrow {type:"line"|"arrow", x1,y1,x2,y2, color, width}`；`rect` / `ellipse {type:"rect"|"ellipse", x,y,w,h, color, fill?, width}`；`text {type:"text", x,y,text, color, size}`；`image {type:"image", assetId,x,y,w,h}`（assetId 必须是同项目图片素材）。智能体可以读用户画的内容，也可以往画板上画箭头/框/文字/贴图来和用户确认分镜与人物结构。

例子：

```json
{ "action": "create", "project": "福宝和福莱", "task": "棉鞋之歌", "title": "B镜头蹦跶走位" }
{ "action": "add", "boardId": "b_xxxxxxxxxx", "elements": [ { "type": "arrow", "x1": 200, "y1": 520, "x2": 420, "y2": 600, "color": "#e5484d", "width": 6 }, { "type": "text", "x": 200, "y": 460, "text": "福宝侧身 后腿蹬地 四脚小跳", "size": 32 } ] }
```不会自动生成默认项目或默认任务：省略 `project` 时用第一个项目（没有则报错）；省略 `task` 时用第一个任务（项目还没有任务时需传 `task` 或 `master: true`）。`status` 同时用于任务内分区：`pending`（草稿，新素材默认）/ `approved`（定稿）/ `rejected`（已废弃，UI 归入草稿区）。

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
| `GET /plugins/ai-creation-studio/library` | 读取整个库（projects / tasks / assets，素材带 `storedPath`） |
| `POST /plugins/ai-creation-studio/action` | `project.create/rename/setCover/delete`、`task.create/rename/update/setCover/delete`（`task.update` 可改 `publishLinks`、`note`、`name`）、`asset.update/delete`、`text.create/update` |
| `POST /plugins/ai-creation-studio/upload?projectId=…&taskId=…&filename=…` | 原始字节流上传；`taskId=__shared__` 表示母版 |
| `GET /plugins/ai-creation-studio/media?assetId=…` | 返回库内文件（只按 assetId；支持 HTTP Range / 206、HEAD、416） |
| `GET /plugins/ai-creation-studio/boards?taskId=…` / `?boardId=…` | 列画板元数据 / 读单块画板（含元素） |
| `POST /plugins/ai-creation-studio/boards` | `create` / `save`（带 `baseUpdatedAt` 乐观锁）/ `add` / `update` / `rename` / `delete` |

## 数据与权限

- 数据目录：`<DSH_HOME>/storages/video-assets/`（沿用原存储目录，升级不丢数据；默认 `~/.dsh/storages/video-assets/`）：`library.json`（projects / tasks / assets；项目与任务含 `coverAssetId`，任务含 `publishLinks`）+ `boards.json`（画板：每块含 id / projectId / taskId / title / width / height / elements / updatedAt）+ `files/`（素材副本 `<assetId>.<ext>`）。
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
- 画板是单机版的：没有多人实时协同；用户与智能体同时改同一块画板时，保存用 `baseUpdatedAt` 乐观锁拒绝覆盖（界面显示「画板已被更新，请先刷新画板再改」）。删除任务 / 项目后其画板数据留在 boards.json 中但不再显示（不会自动清理）。
- 不自动扫描本地目录、不带云同步 / 多人协作 / 视频剪辑 / AI 自动打标签。

## 安装（发布后）

```bash
dsh plugin --profile desktop add @lyra_wang/dsh-ai-creation-studio
```

## 文件

- `index.js` — Host：存储（library.json + boards.json + files/）、画板路由、`ai_creation_asset` 与 `ai_creation_board` 两个工具、图片尺寸与 ffprobe 时长探测、数据迁移。
- `client.js` — Client：右侧栏 tab 面板，中英 locale，主题 token 样式，任务发布链接弹窗，卡片拖拽与引用输入框，未保存确认 / Esc 关闭，任务画板区与大窗画板编辑器（SVG 画板 / 自动保存 / 导出 PNG → 任务草稿）。
- `locale/zh.json`、`locale/en.json` — 插件元信息。
- `cordis.patch.yml` — `id: ai-creation-studio` 插入插件。
- `icon.svg` — 插件图标。
