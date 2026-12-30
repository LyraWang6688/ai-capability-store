/**
 * Agent Toolbox — host half (agent-toolbox).
 *
 * Read-only inventory of what the agent can use on this machine, grouped into
 * five cards:
 *   MCP (incl. browser automation) / CLI / Skill / Computer Use / Connector
 *
 * Route (GET, guarded by the DSH connection):
 *   GET /plugins/agent-toolbox/snapshot -> { ok: true, snapshot }
 *
 * No configuration, no credentials, no writes. MCP tool names are probed in
 * the background and cached; everything else is read live from Host services
 * or the local filesystem.
 */
import { accessSync, constants as fsConstants, existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, delimiter, join } from 'node:path'

const ROUTE_BASE = '/plugins/agent-toolbox'
const PROBE_TTL_MS = 5 * 60 * 1000
const PROBE_FAIL_TTL_MS = 2 * 60 * 1000
const PROBE_TIMEOUT_MS = 8000
const PROBE_MAX_TOOL_NAMES = 300

/* --------------------------------- catalog -------------------------------- */

const MCP_SERVER_HINTS = {
  'chrome-devtools': '浏览器自动化：连接本机真实 Chrome（沿用登录态与标签页）',
  'playwright': '浏览器自动化：独立浏览器实例',
  'jianying': '剪映：剪辑 Agent、多轨时间线、工程读写与视频导出',
  'tencent-docs': '腾讯文档：在线文档 / 表格 / 幻灯片 / 智能表 / 流程图 / 思维导图',
  'wechat-draft': '微信公众号草稿箱：检查文章、上传、更新与读回草稿',
}

const CLI_RUNTIME = [
  { name: 'bash', description: '一次性 Shell 命令执行（跑一条命令，返回输出）' },
  { name: 'terminal_open / terminal_send / terminal_read / terminal_close', description: '持久终端会话：保持进程、交互式命令、读取输出' },
  { name: 'run_code', description: 'PTC 代码执行：用 TypeScript 编排调用其他工具的运行环境' },
]

const CLI_GROUPS = [
  {
    id: 'collab',
    title: '协作 / 开发平台',
    items: [
      { name: 'lark-cli', description: '飞书命令行：消息、文档、多维表格、电子表格、日历、任务等' },
      { name: 'gh', description: 'GitHub CLI：拉取、PR、Issue、Actions、Release' },
    ],
  },
  {
    id: 'network',
    title: '网络 / 接口',
    items: [
      { name: 'curl', description: 'HTTP 客户端：调接口、带鉴权发请求、下载与上传' },
    ],
  },
  {
    id: 'vcs',
    title: '版本控制',
    items: [
      { name: 'git', description: 'Git 版本控制：提交、分支、合并、查看历史' },
    ],
  },
  {
    id: 'data',
    title: '数据 / 文本',
    items: [
      { name: 'jq', description: 'JSON 处理：提取字段、过滤、格式化' },
      { name: 'sqlite3', description: 'SQLite 数据库命令行' },
      { name: 'rg', description: 'ripgrep：快速全文搜索' },
    ],
  },
  {
    id: 'media',
    title: '音视频 / 图片',
    items: [
      { name: 'ffmpeg', description: '音视频处理：转码、剪辑、拼接、加字幕' },
      { name: 'ffprobe', description: '音视频信息探测：时长、编码、分辨率' },
      { name: 'sips', description: 'macOS 图片处理：查看尺寸、缩放、转格式' },
    ],
  },
  {
    id: 'dev',
    title: '开发运行时',
    items: [
      { name: 'node', description: 'Node.js 运行时' },
      { name: 'npm', description: 'Node 包管理' },
      { name: 'pnpm', description: 'Node 包管理（pnpm）' },
      { name: 'npx', description: '运行 npm 包里的命令行' },
      { name: 'python3', description: 'Python 3 运行时' },
      { name: 'pip3', description: 'Python 包管理' },
      { name: 'uv', description: 'Python 包与环境管理' },
      { name: 'swift', description: 'Swift 运行时/编译器' },
    ],
  },
  {
    id: 'macos',
    title: 'macOS 系统',
    items: [
      { name: 'open', description: '用默认应用打开文件或 URL' },
      { name: 'osascript', description: 'AppleScript / JavaScript for Automation 自动化' },
      { name: 'shortcuts', description: '运行 macOS 快捷指令' },
      { name: 'screencapture', description: 'macOS 截屏' },
      { name: 'pbcopy', description: '写入系统剪贴板' },
      { name: 'pbpaste', description: '读取系统剪贴板' },
    ],
  },
  {
    id: 'remote',
    title: '远程 / 网络',
    items: [
      { name: 'ssh', description: 'SSH 远程登录与执行命令' },
      { name: 'scp', description: '通过 SSH 复制文件' },
      { name: 'rsync', description: '文件同步' },
      { name: 'tailscale', description: 'Tailscale 网络设备与连接管理' },
    ],
  },
]

const EXTRA_COMMANDS = [
  { name: 'python', description: 'Python（别名）' },
  { name: 'pip', description: 'Python 包管理（旧命令）' },
  { name: 'wget', description: 'HTTP 下载' },
  { name: 'docker', description: '容器运行与管理' },
  { name: 'deno', description: 'Deno 运行时' },
  { name: 'bun', description: 'Bun 运行时' },
  { name: 'yt-dlp', description: '音视频下载' },
  { name: 'whisper', description: '语音转写' },
  { name: 'tmux', description: '终端复用' },
  { name: 'kubectl', description: 'Kubernetes 命令行' },
  { name: 'pandoc', description: '文档格式转换' },
  { name: 'magick', description: 'ImageMagick 图片处理' },
  { name: 'tesseract', description: 'OCR 文字识别' },
  { name: 'sox', description: '音频处理' },
  { name: 'ffplay', description: '音视频播放' },
  { name: 'qlmanage', description: 'Quick Look 预览生成' },
]

const COMPUTER_USE = {
  tool: 'cua',
  description: '系统级操作 Mac 原生应用与窗口：选择应用、读取无障碍状态、截图、鼠标点击、键盘输入与拖拽。不是 MCP，也不依赖浏览器。',
  capabilities: ['getApp 选择应用', 'listWindows 列窗口', 'getState 读无障碍状态', 'screenshot 截图', 'invoke 触发控件', 'click 点击', 'pressKey 按键', 'typeText 输入文本', 'paste 粘贴', 'drag 拖拽'],
  prerequisite: 'computer-use',
}

const CONNECTORS = [
  {
    id: 'feishu',
    name: '飞书',
    description: '飞书消息与群聊、云文档、多维表格、电子表格、日历、任务、审批、云盘等。',
    packages: ['@deepseek-ai/dsh-feishu'],
    commands: ['lark-cli'],
    mcp: [],
    underlying: ['DSH 插件', 'CLI', 'Skill'],
  },
  {
    id: 'tencent-docs',
    name: '腾讯文档',
    description: '腾讯文档：在线文档、表格、幻灯片、智能文档、智能表、流程图、思维导图。',
    packages: ['@deepseek-ai/dsh-tencent-docs'],
    commands: [],
    mcp: ['tencent-docs'],
    underlying: ['MCP', 'DSH 插件'],
  },
  {
    id: 'wecom',
    name: '企业微信',
    description: '企业微信连接器（@deepseek-ai/dsh-wecom 插件）。',
    packages: ['@deepseek-ai/dsh-wecom'],
    commands: [],
    mcp: [],
    underlying: ['DSH 插件'],
  },
  {
    id: 'weixinpay',
    name: '微信支付',
    description: '微信支付连接器（@tenpay/weixinpay-dsh 插件）。',
    packages: ['@tenpay/weixinpay-dsh'],
    commands: [],
    mcp: [],
    underlying: ['DSH 插件'],
  },
  {
    id: 'wechat-draft',
    name: '公众号草稿',
    description: '微信公众号草稿箱：检查文章、上传草稿、更新草稿、读回草稿与审计。',
    packages: ['@local/wechat-draft-mcp-connector'],
    commands: [],
    mcp: ['wechat-draft'],
    underlying: ['MCP', 'DSH 插件'],
  },
  {
    id: 'jianying',
    name: '剪映',
    description: '剪映：剪辑 Agent、多轨时间线、读取工程与导出视频。',
    packages: ['@capcut/jianying-mcp'],
    commands: [],
    mcp: ['jianying'],
    underlying: ['MCP'],
  },
]

/* --------------------------------- helpers -------------------------------- */

function sendJson(res, status, data) {
  const body = Buffer.from(JSON.stringify(data), 'utf8')
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': body.length })
  res.end(body)
}

function getService(ctx, name) {
  try {
    if (typeof ctx.get === 'function') return ctx.get(name)
    return ctx[name]
  } catch {
    return undefined
  }
}

function whichSync(cmd) {
  const paths = String(process.env.PATH || '').split(delimiter).filter(Boolean)
  const home = homedir()
  for (const extra of ['/opt/homebrew/bin', '/usr/local/bin', join(home, '.local', 'bin'), join(home, '.npm-global', 'bin')]) {
    if (!paths.includes(extra)) paths.push(extra)
  }
  for (const dir of paths) {
    const full = join(dir, cmd)
    try {
      accessSync(full, fsConstants.X_OK)
      return full
    } catch { /* keep looking */ }
  }
  return ''
}

function displayVersion(raw) {
  const value = String(raw || '')
  if (value.startsWith('link:')) return '本地 link'
  if (value.startsWith('file:')) {
    const m = /(\d+\.\d+\.\d+(?:-[\w.]+)?)/.exec(value)
    return m ? m[1] + '（本地包）' : '本地安装包'
  }
  return value
}

let profileCache = null

/**
 * Find the active profile directory. The Host process does not always inherit
 * DSH_PROFILE_DIR (its cwd is the profile dir in DSH Desktop), so try the env
 * var, the Host cwd, then the default ~/.dsh/profiles/<name> locations.
 */
function resolveProfile() {
  if (profileCache && Date.now() - profileCache.at < 5000) return profileCache
  const candidates = []
  if (process.env.DSH_PROFILE_DIR) candidates.push(process.env.DSH_PROFILE_DIR)
  try {
    const cwd = process.cwd()
    if (cwd && !candidates.includes(cwd)) candidates.push(cwd)
  } catch { /* cwd unavailable */ }
  const homeBase = join(homedir(), '.dsh')
  if (process.env.DSH_PROFILE) candidates.push(join(homeBase, 'profiles', process.env.DSH_PROFILE))
  candidates.push(join(homeBase, 'profiles', 'desktop'))
  let found = { dir: '', deps: new Map() }
  for (const dir of candidates) {
    try {
      const explicit = dir === process.env.DSH_PROFILE_DIR
      if (!explicit && !existsSync(join(dir, 'cordis.patch.yml'))) continue
      const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
      const table = pkg && pkg.dependencies ? pkg.dependencies : null
      if (!table || Object.keys(table).length === 0) continue
      const deps = new Map()
      for (const name of Object.keys(table)) deps.set(name, String(table[name]))
      found = { dir, deps }
      break
    } catch { /* try the next candidate */ }
  }
  profileCache = { at: Date.now(), dir: found.dir, deps: found.deps }
  return profileCache
}

/* ------------------------------- MCP probing ------------------------------ */

const probeCache = new Map()
const probeInflight = new Map()

function cacheFresh(rec) {
  if (!rec) return false
  const ttl = rec.ok ? PROBE_TTL_MS : PROBE_FAIL_TTL_MS
  return Date.now() - rec.at < ttl
}

function kickProbe(ctx, name) {
  const running = probeInflight.get(name)
  if (running) return running
  const manager = getService(ctx, 'mcpManager')
  if (!manager || typeof manager.probe !== 'function') return undefined
  let signal
  try { signal = AbortSignal.timeout(PROBE_TIMEOUT_MS + 1000) } catch { /* signal optional */ }
  const options = signal
    ? { timeoutMs: PROBE_TIMEOUT_MS, maxToolNames: PROBE_MAX_TOOL_NAMES, signal }
    : { timeoutMs: PROBE_TIMEOUT_MS, maxToolNames: PROBE_MAX_TOOL_NAMES }
  const job = Promise.resolve()
    .then(() => manager.probe(name, options))
    .then((result) => {
      const rec = result && result.ok === true
        ? {
            at: Date.now(),
            ok: true,
            toolNames: Array.isArray(result.toolNames) ? result.toolNames.slice() : [],
            truncated: !!result.truncated,
            serverInfo: result.serverInfo || null,
            durationMs: result.durationMs,
          }
        : {
            at: Date.now(),
            ok: false,
            error: String((result && result.message) || 'probe failed'),
            stage: result && result.stage,
            durationMs: result && result.durationMs,
          }
      probeCache.set(name, rec)
      return rec
    })
    .catch((error) => {
      const rec = { at: Date.now(), ok: false, error: String((error && error.message) || error) }
      probeCache.set(name, rec)
      return rec
    })
    .finally(() => { probeInflight.delete(name) })
  probeInflight.set(name, job)
  return job
}

function shapeProbe(name, rec) {
  if (!rec) return { tools: [], toolsState: 'pending', toolsError: '', truncated: false, serverInfo: null }
  if (rec.ok) {
    return {
      tools: (rec.toolNames || []).map((n) => 'mcp__' + name + '__' + n),
      toolsState: 'ok',
      toolsError: '',
      truncated: !!rec.truncated,
      serverInfo: rec.serverInfo || null,
    }
  }
  return { tools: [], toolsState: 'failed', toolsError: rec.error || 'probe failed', truncated: false, serverInfo: null }
}

function stateDetailOf(status) {
  if (!status || typeof status !== 'object') return ''
  if (typeof status.lastError === 'string' && status.lastError !== '') return status.lastError
  return ''
}

async function buildMcp(ctx, forceProbe) {
  const manager = getService(ctx, 'mcpManager')
  if (!manager || typeof manager.list !== 'function') return { servers: [], warning: 'mcpManager service unavailable' }
  let views = []
  try {
    views = manager.list() || []
  } catch (error) {
    return { servers: [], warning: 'mcpManager: ' + String((error && error.message) || error) }
  }
  const servers = []
  const names = new Set()
  for (const view of views) {
    const name = String(view.name || '')
    if (name === '') continue
    names.add(name)
    const status = view.status || {}
    const state = String(status.state || 'unknown')
    const rec = probeCache.get(name)
    let shaped = { tools: [], toolsState: 'pending', toolsError: '', truncated: false, serverInfo: null }
    if (state !== 'connected') {
      shaped = { tools: [], toolsState: state === 'disabled' ? 'disabled' : 'offline', toolsError: '', truncated: false, serverInfo: null }
    } else if (!forceProbe && cacheFresh(rec)) {
      shaped = shapeProbe(name, rec)
    } else {
      void kickProbe(ctx, name)
      if (rec) {
        shaped = shapeProbe(name, rec)
        shaped.toolsState = 'refreshing'
      }
    }
    servers.push({
      name,
      configured: !!view.configured,
      state,
      stateDetail: stateDetailOf(status),
      toolCount: typeof status.toolCount === 'number' ? status.toolCount : null,
      hint: MCP_SERVER_HINTS[name] || '',
      tools: shaped.tools,
      toolsState: shaped.toolsState,
      toolsError: shaped.toolsError,
      truncated: shaped.truncated,
      serverInfo: shaped.serverInfo,
    })
  }
  for (const cachedName of Array.from(probeCache.keys())) {
    if (!names.has(cachedName)) probeCache.delete(cachedName)
  }
  servers.sort((a, b) => a.name.localeCompare(b.name))
  return { servers, warning: '' }
}

/* ---------------------------------- CLI ----------------------------------- */

function buildCli() {
  const commands = []
  for (const group of CLI_GROUPS) {
    for (const item of group.items) {
      const found = whichSync(item.name)
      commands.push({
        name: item.name,
        group: group.title,
        groupId: group.id,
        description: item.description,
        path: found,
        available: found !== '',
      })
    }
  }
  const extra = []
  for (const item of EXTRA_COMMANDS) {
    if (commands.some((c) => c.name === item.name)) continue
    const found = whichSync(item.name)
    if (found !== '') {
      extra.push({
        name: item.name,
        group: '其它本机命令',
        groupId: 'extra',
        description: item.description,
        path: found,
        available: true,
      })
    }
  }
  return { runtime: CLI_RUNTIME, commands: commands.concat(extra) }
}

/* --------------------------------- skills --------------------------------- */

async function buildSkills(ctx, cwd) {
  const service = getService(ctx, 'skills')
  if (!service || typeof service.list !== 'function') return { skills: [], warning: 'skills service unavailable' }
  try {
    const options = {}
    if (typeof cwd === 'string' && cwd !== '') options.cwd = cwd
    try { options.signal = AbortSignal.timeout(4000) } catch { /* timeout optional */ }
    const list = await service.list(options)
    const skills = (Array.isArray(list) ? list : [])
      .map((s) => {
        const base = s && s.resourceBase
        const path = (base && base.kind === 'directory' && base.path) || (s && s.path) || ''
        const inv = (s && s.invocation) || {}
        return {
          name: String((s && s.name) || ''),
          description: String((s && s.description) || ''),
          whenToUse: String((s && s.whenToUse) || ''),
          source: String((s && s.source) || ''),
          provider: String((s && s.provider) || ''),
          path: String(path),
          modelInvocable: !!inv.modelInvocable,
          userInvocable: !!inv.userInvocable,
        }
      })
      .filter((s) => s.name !== '')
      .sort((a, b) => a.name.localeCompare(b.name))
    return { skills, warning: '' }
  } catch (error) {
    return { skills: [], warning: 'skills: ' + String((error && error.message) || error) }
  }
}

/* -------------------------------- connectors ------------------------------ */

function buildConnectors(mcpServers) {
  const { deps } = resolveProfile()
  return CONNECTORS.map((c) => {
    const packages = []
    for (const name of c.packages) {
      if (deps.has(name)) packages.push({ name, version: displayVersion(deps.get(name)) })
    }
    const mcpHits = []
    for (const serverName of c.mcp) {
      const found = mcpServers.find((s) => s.name === serverName)
      if (found) mcpHits.push({ name: found.name, state: found.state })
    }
    const evidence = []
    for (const cmd of c.commands) {
      const found = whichSync(cmd)
      if (found !== '') evidence.push(cmd + ' · ' + found)
    }
    const installed = packages.length > 0 || mcpHits.length > 0 || evidence.length > 0
    return {
      id: c.id,
      name: c.name,
      description: c.description,
      installed,
      underlying: c.underlying.slice(),
      packages,
      evidence,
      mcpServers: mcpHits,
    }
  })
}

/* -------------------------------- snapshot -------------------------------- */

function sessionCwd(ctx, sessionId) {
  if (!sessionId) return ''
  try {
    const sessions = getService(ctx, 'sessions')
    const session = sessions && typeof sessions.get === 'function' ? sessions.get(sessionId) : undefined
    if (!session) return ''
    const wd = getService(ctx, 'workingDirectory')
    if (wd && typeof wd.get === 'function') {
      try {
        const value = wd.get(session)
        if (typeof value === 'string' && value !== '') return value
      } catch { /* fall back to the session header */ }
    }
    if (session.header && typeof session.header.cwd === 'string') return session.header.cwd
  } catch { /* session lookup is best effort */ }
  return ''
}

async function buildSnapshot(ctx, options) {
  const opts = options || {}
  const warnings = []
  const profile = resolveProfile()
  const cwd = sessionCwd(ctx, opts.sessionId)
  const mcpResult = await buildMcp(ctx, !!opts.forceProbe)
  if (mcpResult.warning !== '') warnings.push(mcpResult.warning)
  const skillResult = await buildSkills(ctx, cwd)
  if (skillResult.warning !== '') warnings.push(skillResult.warning)
  const cli = buildCli()
  const connectors = buildConnectors(mcpResult.servers)
  return {
    generatedAt: new Date().toISOString(),
    profile: process.env.DSH_PROFILE || (profile.dir ? basename(profile.dir) : ''),
    mcp: mcpResult.servers,
    cli,
    skills: skillResult.skills,
    computerUse: COMPUTER_USE,
    connectors,
    warnings,
  }
}

/* --------------------------------- plugin --------------------------------- */

export const inject = ['webServer']

export function apply(ctx) {
  const snapshotHandler = async (req, res) => {
    if (req.method !== 'GET') { sendJson(res, 405, { ok: false, message: 'method not allowed' }); return }
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1')
      const sessionId = String(url.searchParams.get('sessionId') || '')
      const forceProbe = url.searchParams.get('refresh') === '1'
      const snapshot = await buildSnapshot(ctx, { sessionId, forceProbe })
      sendJson(res, 200, { ok: true, snapshot })
    } catch (error) {
      ctx.logger?.warn?.('agent-toolbox: snapshot failed: ' + ((error && error.message) || String(error)))
      sendJson(res, 500, { ok: false, message: (error && error.message) || String(error) })
    }
  }

  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE_BASE + '/snapshot', handler: snapshotHandler }), 'agent-toolbox: snapshot route')
}
