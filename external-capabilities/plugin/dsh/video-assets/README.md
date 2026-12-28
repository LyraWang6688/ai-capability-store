# AI 视频素材面板（video-assets）

DSH 右侧栏里的 AI 视频制作素材库：按 **项目 → 项目共用 / 节点 → 素材** 收集 **文本、图片、音频、视频**。既可以手动上传 / 拖入，也可以由智能体在生成素材后通过 Host 工具 `video_asset` 自动登记；项目共用和节点素材一视同仁，都能拖入、都能引用到对话框。

## 结构

- **项目**：一个大主题 / 资产集合，例如「福宝和福莱的定妆照」
- **项目共用**：整个项目复用、不归属单个节点的素材，例如「邯美皮鞋背景母版 v39」、角色定妆基准
- **节点**：项目里的一次具体制作，例如「这次的歌曲拍摄」；每个节点下再分四类素材
- **素材四类**：
  - **文本**：歌词、分镜、提示词、口型 prompt…
  - **图片**：关键帧、定妆照、背景母版…
  - **音频**：歌曲、切片、口型音频…
  - **视频**：OmniHuman 原片、样片、成片…

## 入口与用法

右侧栏 tab 名：**视频素材**（guide 标题「AI 视频素材」）。

1. 顶部选 **项目**（可新建 / 重命名 / 删除；项目里还有素材时不能删除）。
2. 下面选 **项目共用** 或某个 **节点**（节点可新建 / 重命名 / 删除；节点里还有素材时不能删除）。
3. 类型筛选：全部 / **文本 / 图片 / 音频 / 视频**；状态筛选：全部状态 / 待确认 / 已选用 / 已废弃；搜索覆盖标题、文件名、标签、备注、文本正文。
4. **拖拽导入**（项目共用与节点都支持）：
   - 把本地的文本(txt/md/srt) / 图片 / 音频 / 视频文件拖到面板；
   - 把**对话里的文本 / 图片 / 音频 / 视频**直接拖进面板——解析拖拽负载里的文件、`text/uri-list`、`<img>/<audio>/<video>` 的 src 或链接并导入（文本链接会存为文本）；
   - 导入会落到**当前选中的**「项目共用」或节点。
5. **添加素材**（多选文件）与 **新建文本**（面板里直接写歌词、分镜、提示词）。
6. 点素材卡片打开详情：图片 / 视频 / 音频页内预览（视频音频支持拖动进度），修改标题、状态、标签、备注、所属项目 / 节点 / 项目共用，复制原始路径，删除素材。
7. **引用到对话框**（项目共用与节点素材都支持）：
   - 详情里点「引用到对话框」→ 把一段素材引用插入当前会话输入框（可继续编辑再发送）；
   - 或直接把素材卡片**拖到对话框输入框** → 引用作为文本落入输入框；
   - 文件类素材引用含【素材引用 · 类型】标题 + 原始路径（无原始路径时为托管路径）+ 项目/节点；文本素材引用含正文。
8. **导出清单**：把当前项目按项目共用 + 各节点生成 Markdown 清单（含路径、状态、标签、备注、文本正文），用于后续拼装或交接。

面板每 4 秒轮询一次库状态，智能体新登记的素材会自动出现（顶部「刷新」可立即拉取）。

## Host 工具 `video_asset`

智能体用的模型工具，用于把生成出来的素材登记进面板：

| action | 作用 |
|---|---|
| `add` | 登记一个本地文件（`path`），复制进托管库并保留原路径；可带 `project` / `node` / `shared: true` / `kind`（`text` / `image` / `audio` / `video`，省略按扩展名推断）/ `title` / `status` / `tags` / `note` |
| `add_text` | 保存一段文本（`title` + `text`），直接入库为文本素材 |
| `list` | 查询：按 `project`、`node`（传 `项目共用` 或 `shared: true` 只列共用素材）、`kind`、`status`、`query`、`limit` 过滤 |
| `update` | 按 `id` 改 `title` / `status` / `tags` / `note` / `text`（文本素材），或用 `project` / `node` / `shared: true` 移动归属 |

`add` / `add_text` 遇到不存在的项目名或节点名会自动创建；`shared: true` 或 `node: "项目共用"` 表示登记为项目共用素材。状态枚举：`pending`（待确认）/ `approved`（已选用）/ `rejected`（已废弃）。

例子：

```json
{ "action": "add", "path": "/abs/path/新背景_定稿_v39.png", "project": "棉鞋歌 MV", "shared": true, "kind": "image", "title": "邯美皮鞋背景母版 v39", "status": "approved" }
{ "action": "add", "path": "/abs/path/2A_冷风.mp4", "project": "棉鞋歌 MV", "node": "这次的歌曲拍摄", "title": "2A 冷风 口型", "status": "pending" }
{ "action": "add_text", "project": "棉鞋歌 MV", "node": "这次的歌曲拍摄", "title": "歌词定稿", "text": "冷风嗖嗖往嘴里灌……" }
```

## Host 路由（同源，走 DSH 连接鉴权）

| 路由 | 说明 |
|---|---|
| `GET /plugins/video-assets/library` | 读取整个库（projects / nodes / assets，资产带 `storedPath`） |
| `POST /plugins/video-assets/action` | JSON 变更：`project.create` / `project.rename` / `project.delete`、`node.create` / `node.rename` / `node.delete`、`asset.update` / `asset.delete`、`text.create` / `text.update` |
| `POST /plugins/video-assets/upload?projectId=…&nodeId=…&filename=…` | 原始文件字节流上传；`nodeId=__shared__` 表示项目共用 |
| `GET /plugins/video-assets/media?assetId=…` | 返回库内文件（仅按 assetId，不接受路径；支持 HTTP Range / 206、HEAD、416） |

## 数据与权限

- 数据目录：`<DSH_HOME>/storages/video-assets/`（默认 `~/.dsh/storages/video-assets/`）：`library.json`（索引）+ `files/`（文件副本，命名为 `<assetId>.<ext>`）。
- 入库时把文件**复制**进 `files/`，并把来源路径记在 `originalPath`（「复制路径」复制原始路径）——临时目录被清理也不影响库内素材。
- 不联网、不需要账号或 API Key；只读写本插件自己的数据目录；不追加会话事件、不读写其他插件状态。
- 上传上限 2 GB；类型按扩展名白名单识别（文本 txt/md/markdown/srt；图片 png/jpg/jpeg/webp/gif/bmp/svg/tif/tiff/avif；音频 wav/mp3/m4a/aac/flac/ogg/opus/aiff；视频 mp4/mov/m4v/webm/mkv/avi/mpg/mpeg）；文本正文上限 300,000 字符。
- 删除项目 / 节点前必须先清空其素材（防止误删牵连）；删除素材同时删除库内副本。

## 已知限制

- 音频 / 视频时长依赖本机 `ffprobe`；不可用时仍可入库与预览，只是卡片不显示时长。
- 从对话拖入依赖浏览器拖拽负载：同源 / blob / URL 媒体与文本可导入；若浏览器因跨域拒绝读取远程 URL 会提示「拖入的媒体导入失败」；此时可先保存到本地再拖入/选择文件。
- 「引用到对话框」需要当前右侧栏面板可拿到输入框动作（`inputActions`）；拿不到时会提示打开对话视图后重试。
- 不自动扫描本地目录、不带云同步 / 多人协作 / 视频剪辑 / AI 自动打标签（后续需要再加）。

## 安装（发布后）

```bash
dsh plugin --profile desktop add @lyra_wang/dsh-video-assets
```

本地开发时可以把该目录作为 `link:` 依赖装进 profile，再由 `plugin_manager` 加入 bundles 后重载。

## 文件

- `index.js` — Host 半：存储（library.json + files/）、四条路由、`video_asset` 工具、图片尺寸 / ffprobe 时长探测。
- `client.js` — Client 半：右侧栏 tab 面板（注册 `sidebar.right.pane.tab` / `.title` + `sidebarRightTabs` guide），中英 locale，主题 token 样式，卡片拖拽与引用输入框。
- `locale/zh.json`、`locale/en.json` — 插件元信息（`meta.title` / `meta.description`）。
- `cordis.patch.yml` — 以 `id: dsh-video-assets` 插入插件。
- `icon.svg` — 插件图标。
