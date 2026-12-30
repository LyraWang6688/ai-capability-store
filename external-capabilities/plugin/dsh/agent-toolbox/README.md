# 智能体工具箱（agent-toolbox）

DSH 右侧栏「工具箱」tab：把本机智能体可用的工具按 **5 张卡片**盘点，点卡片查看该分类的具体工具。

## 5 类卡片

| 卡片 | 内容 | 分类说明 |
|---|---|---|
| **MCP**（含浏览器自动化） | 本机 mcpManager 里的 MCP 服务器；每个服务器可展开具体工具名 mcp__<server>__<tool> | 凡通过 MCP 协议接入的外部服务器都归这一类，包括 Chrome DevTools、Playwright 等浏览器自动化服务器 |
| **CLI** | ① 终端 / Shell 运行环境：bash、terminal_open / terminal_send / terminal_read / terminal_close、run_code；② 本机命令：curl、git、gh、jq、sqlite3、ffmpeg、lark-cli、node / npm / pnpm / npx、python3 / pip3 / uv 等（按 PATH 实时检测是否可用与路径） | 终端是「运行环境」、curl 是「具体命令」，同属 CLI，分两组展示 |
| **Skill** | DSH 运行时技能目录里的全部技能：名称、简介、来源与路径 | 告诉智能体「怎么做」的操作指南 |
| **Computer Use** | cua 系统级桌面操控工具：选择应用、列窗口、读无障碍状态、截图、点击、键盘输入等能力 | 不是 MCP；操作 Mac 原生应用与窗口，使用前需按 computer-use 技能操作 |
| **Connector** | 飞书、腾讯文档、企业微信、微信支付、公众号草稿、剪映；显示安装包、本机证据与底层形态 | 账号 / 应用型连接器；有的底层是 MCP（标注「底层：MCP」），有的走 DSH 插件或 CLI；同一服务也可能同时出现在 MCP 卡片里 |

「分类说明」按钮给出上述规则、MCP 与 Connector 的重叠说明，以及未列入卡片的 DSH 内置底座工具（文件、联网、任务编排、子智能体等）与界面类插件。

## 入口与用法

- 右侧栏 tab 名：**工具箱**（guide 与面板标题「智能体工具箱」）。
- 首页 5 张分类卡片：显示图标、标题、实时数量与一句话说明；点击进入该分类清单。
- 分类页：顶部「← 返回」、分类规则、搜索框（按名称 / 说明 / 路径 / 工具名过滤）；列表按子分组展示。
- MCP 服务器显示连接状态（已连接 / 连接中 / 待授权 / 失败 / 未启用等）与工具数量；点击「查看 N 个工具」展开 mcp__<server>__<tool> 工具名。
- 面板每 8 秒静默刷新，顶部「刷新」可立即拉取；底部显示更新时间。

## 数据来源（全部只读）

- **MCP**：Host 服务 mcpManager.list() 读取服务器与连接状态；工具名通过 mcpManager.probe(name) 后台探测并缓存（成功 5 分钟、失败 2 分钟）。只对已连接（connected）的服务器探测；未连接的服务器不探测；点顶部「刷新」或工具失败后的「重试探测」会强制重新探测（refresh=1）。
- **Skill**：Host 服务 skills.list({ cwd }) 实时读取（cwd 取自当前会话的 sessions / workingDirectory，因此包含项目级技能）。
- **CLI**：扫描本机 PATH 判断命令是否存在（不执行任何命令）。
- **Connector**：读取当前 profile 的 package.json 依赖（依次找 DSH_PROFILE_DIR、Host 进程 cwd（DSH Desktop 下即 profile 目录）、~/.dsh/profiles/<DSH_PROFILE|desktop>）、本机命令与 MCP 服务器名；不读取任何凭据。
- **Computer Use**：能力清单为静态说明（工具 cua 由宿主提供）。

## 权限与边界

- 只读盘点：Host 路由只有 GET /plugins/agent-toolbox/snapshot（查询参数 sessionId 用于取当前会话工作目录，refresh=1 强制重新探测 MCP 工具名），由 DSH webServer 的连接准入保护（未登录请求返回 401）。
- 不写文件、不改配置、不安装/启停插件、不执行外部命令；MCP 工具名通过 mcpManager.probe 按 TTL 连接本机已配置的 MCP 服务器获取（成功 5 分钟、失败 2 分钟；未连接的服务器不探测；手动刷新可强制重探）。
- 客户端：每 8 秒静默刷新（失败时提示显示的是上次数据），手动刷新用 AbortController 取消旧请求、15 秒超时；首页在首包返回前显示加载中，不显示假的 0 计数。
- 不注册 agent 工具；只提供右侧栏界面与只读路由。
- 数据都在本机 Host 进程内读取；快照经同源 fetch 返回当前浏览器页面。
