/**
 * Model Hub — host half (model-hub).
 *
 * Local model catalog with evaluations, pros/cons and scenario recommendations.
 * Read-only local environment detection plus an editable local library.
 *
 * Routes:
 *   GET  /plugins/model-hub/library -> { ok, library, detection }
 *   POST /plugins/model-hub/action  -> { ok, library, result, detection }
 *
 * Storage: <DSH_HOME>/storages/model-hub/library.json
 * No credentials are stored or returned; only presence flags are detected.
 */
import { accessSync, constants as fsConstants, existsSync, readFileSync, readdirSync } from 'node:fs'
import { copyFile, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import net from 'node:net'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'

const ROUTE_BASE = '/plugins/model-hub'
const LIBRARY_VERSION = 1
const HOME = homedir()
const DSH_HOME = process.env.DSH_HOME || join(HOME, '.dsh')
const STORAGE_DIR = join(DSH_HOME, 'storages', 'model-hub')
const LIBRARY_PATH = join(STORAGE_DIR, 'library.json')

const LOCATIONS = ['local', 'cloud']
const MODALITIES = ['text', 'image', 'audio', 'video', 'embedding', 'world3d']
const STATUSES = ['active', 'idle', 'unused']
const SCORE_KEYS = ['overall', 'quality', 'speed', 'cost', 'chinese', 'tools', 'multimodal']
const LIMITS = { name: 80, vendor: 60, platform: 60, model: 120, where: 200, description: 500, source: 120, notes: 600, listItem: 200, listItems: 8, json: 64 * 1024 }
const SEED_TIME = new Date().toISOString()

/* --------------------------------- helpers -------------------------------- */

function nowIso() {
  return new Date().toISOString()
}

function cleanText(value, max) {
  if (typeof value !== 'string') return ''
  return value.replace(/\r\n/g, '\n').trim().slice(0, max)
}

function cleanList(value, maxItems, maxItem) {
  if (!Array.isArray(value)) return []
  const out = []
  for (const item of value) {
    const text = cleanText(item, maxItem)
    if (text !== '' && !out.includes(text)) out.push(text)
    if (out.length >= maxItems) break
  }
  return out
}

function clampScore(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.round(Math.max(0, Math.min(5, n)) * 10) / 10
}

function normalizeModel(raw, fixedId) {
  const m = raw && typeof raw === 'object' ? raw : {}
  const name = cleanText(m.name, LIMITS.name)
  if (name === '') throw new Error('模型名称不能为空')
  const location = LOCATIONS.includes(m.location) ? m.location : 'cloud'
  const modality = MODALITIES.includes(m.modality) ? m.modality : 'text'
  const status = STATUSES.includes(m.status) ? m.status : 'idle'
  const scoresRaw = m.scores && typeof m.scores === 'object' ? m.scores : {}
  const scores = {}
  for (const key of SCORE_KEYS) scores[key] = clampScore(scoresRaw[key])
  const id = fixedId || cleanText(m.id, 60) || ('m_' + randomUUID().slice(0, 8))
  return {
    id,
    name,
    vendor: cleanText(m.vendor, LIMITS.vendor),
    platform: cleanText(m.platform, LIMITS.platform),
    location,
    modality,
    status,
    model: cleanText(m.model, LIMITS.model),
    where: cleanText(m.where, LIMITS.where),
    description: cleanText(m.description, LIMITS.description),
    scores,
    pros: cleanList(m.pros, LIMITS.listItems, LIMITS.listItem),
    cons: cleanList(m.cons, LIMITS.listItems, LIMITS.listItem),
    bestScenes: cleanList(m.bestScenes, LIMITS.listItems, LIMITS.listItem),
    avoidScenes: cleanList(m.avoidScenes, LIMITS.listItems, LIMITS.listItem),
    source: cleanText(m.source, LIMITS.source),
    notes: cleanText(m.notes, LIMITS.notes),
    updatedAt: typeof m.updatedAt === 'string' && m.updatedAt !== '' ? m.updatedAt : nowIso(),
  }
}

function sendJson(res, status, data) {
  const body = Buffer.from(JSON.stringify(data), 'utf8')
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': body.length })
  res.end(body)
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    let failed = false
    req.on('data', (chunk) => {
      if (failed) return
      total += chunk.length
      if (total > LIMITS.json) { failed = true; reject(new Error('请求体过大')); try { req.destroy() } catch {} ; return }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (failed) return
      try { resolve(chunks.length === 0 ? {} : JSON.parse(Buffer.concat(chunks).toString('utf8'))) }
      catch { reject(new Error('JSON 解析失败')) }
    })
    req.on('error', (error) => { if (!failed) { failed = true; reject(error) } })
  })
}

/* --------------------------------- seed data ------------------------------- */

function seedModels() {
  const t = SEED_TIME
  return [
    {
      id: 'deepseek-flash',
      name: 'DeepSeek deepseek-flash',
      vendor: 'DeepSeek',
      platform: 'DeepSeek 官方 API',
      location: 'cloud',
      modality: 'text',
      status: 'active',
      model: 'deepseek-flash',
      where: 'DSH 默认模型（provider: deepseek-official）',
      description: 'DSH 当前默认的 DeepSeek 官方文本模型。',
      scores: { overall: 4.2, quality: 4.2, speed: 4.4, cost: 4.5, chinese: 4.6, tools: 4.1, multimodal: 0 },
      pros: ['中文表达自然，日常对话与写作顺手', 'DSH 已默认接入，切换成本低', '速度与成本比较均衡'],
      cons: ['纯文本模型，不适合图像/音频/视频任务', '具体版本能力与价格请以 DeepSeek 官方为准'],
      bestScenes: ['DSH 日常对话', '中文写作与改写', '代码与工具调用辅助'],
      avoidScenes: ['图像生成', '语音/视频处理'],
      source: '初版参考（待核实，可编辑）',
      notes: '检测：DSH 默认模型 deepseek-official / deepseek-flash。',
      updatedAt: t,
    },
    {
      id: 'doubao-ark',
      name: '豆包（火山方舟接入点）',
      vendor: '字节跳动',
      platform: '火山方舟',
      location: 'cloud',
      modality: 'text',
      status: 'active',
      model: 'ep-20260617210135-lpxtn',
      where: 'teaming-bot 项目（DOUBAO_BASE_URL=ark.cn-beijing.volces.com/api/v3）',
      description: 'teaming-bot 项目通过火山方舟接入的豆包模型。',
      scores: { overall: 4.2, quality: 4.3, speed: 4.3, cost: 4.2, chinese: 4.5, tools: 4.0, multimodal: 0 },
      pros: ['中文交互自然，适合会议/内容分析', '火山方舟平台可扩展豆包其他模型', '已在 teaming-bot 项目中实际使用'],
      cons: ['当前只配置了一个接入点，范围有限', '其他模态需要另配对应模型'],
      bestScenes: ['teaming-bot 项目分析', '中文对话与内容整理'],
      avoidScenes: ['跨项目统一调用（尚未接入 DSH）'],
      source: '初版参考（待核实，可编辑）',
      notes: '检测：teaming-bot/.env.local 中有 DOUBAO_API_KEY 与推理接入点。',
      updatedAt: t,
    },
    {
      id: 'kimi',
      name: 'Kimi（Moonshot）',
      vendor: 'Moonshot AI',
      platform: 'Kimi / Moonshot',
      location: 'cloud',
      modality: 'text',
      status: 'idle',
      model: '待指定（KIMI_API_KEY）',
      where: '~/.zshrc 环境变量 KIMI_API_KEY',
      description: '本机 shell 配置了 Kimi API Key，尚未接入 DSH 或其它本机项目。',
      scores: { overall: 4.1, quality: 4.2, speed: 4.0, cost: 4.0, chinese: 4.5, tools: 3.8, multimodal: 0 },
      pros: ['中文写作与长文档处理较有优势（以所用具体模型为准）', '本机已有 Key，可随时接入'],
      cons: ['本机尚未在项目或 DSH 中实际使用', '具体模型版本未配置，需要确认'],
      bestScenes: ['长文档阅读与整理', '中文写作初稿'],
      avoidScenes: ['多模态任务（未配置）'],
      source: '初版参考（待核实，可编辑）',
      notes: '检测：~/.zshrc 中有非空 KIMI_API_KEY；模型名未在配置中指定。',
      updatedAt: t,
    },
    {
      id: 'bailian',
      name: '阿里云百炼（平台）',
      vendor: '阿里云',
      platform: '阿里云百炼',
      location: 'cloud',
      modality: 'text',
      status: 'idle',
      model: '平台账号（具体模型未指定）',
      where: '~/.bailian（API Key + OAuth 账号，bl CLI）',
      description: '本机已登录百炼（API Key + OAuth）。百炼提供文本、图片、音频、视频、向量等多类模型；当前未接入 DSH。',
      scores: { overall: 4.2, quality: 4.2, speed: 4.0, cost: 4.0, chinese: 4.4, tools: 4.0, multimodal: 4.0 },
      pros: ['模型覆盖广：文本、视觉、语音、图像/视频、向量等', '阿里云生态与百炼 CLI 可用', '已有 API Key 与 OAuth 账号'],
      cons: ['尚未选定具体模型接入 DSH', '需要按场景选择百炼里的对应模型'],
      bestScenes: ['多模态生成与理解', '向量检索与重排', '批量实验与模型对比'],
      avoidScenes: ['开箱即用的 DSH 默认对话（未接入）'],
      source: '初版参考（待核实，可编辑）',
      notes: '检测：~/.bailian/config.json 有 api_key，~/.bailian/oauth 有账号。平台支持向量/检索与 3D/世界等更多模态，可分别新增收录。',
      updatedAt: t,
    },
  ]
}

function defaultLibrary() {
  return { version: LIBRARY_VERSION, updatedAt: SEED_TIME, models: seedModels() }
}

/* --------------------------------- storage --------------------------------- */

async function loadLibrary() {
  let raw
  try {
    raw = await readFile(LIBRARY_PATH, 'utf8')
  } catch (error) {
    if (error && error.code === 'ENOENT') return { library: defaultLibrary(), missing: true }
    throw new Error('读取模型库失败：' + ((error && error.message) || String(error)))
  }
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('模型库文件损坏，已拒绝读取和写入；请修复或删除后重试：' + LIBRARY_PATH)
  }
  if (!data || !Array.isArray(data.models)) {
    throw new Error('模型库格式不正确（缺少 models 数组），已拒绝读取和写入：' + LIBRARY_PATH)
  }
  return {
    library: {
      version: LIBRARY_VERSION,
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : nowIso(),
      models: data.models.filter((m) => m && typeof m === 'object' && typeof m.id === 'string' && typeof m.name === 'string'),
    },
    missing: false,
  }
}

async function writeLibrary(lib) {
  await mkdir(STORAGE_DIR, { recursive: true })
  try {
    if (existsSync(LIBRARY_PATH)) {
      const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
      const backup = LIBRARY_PATH + '.bak-' + stamp
      await copyFile(LIBRARY_PATH, backup)
      try {
        const old = readdirSync(STORAGE_DIR).filter((f) => f.startsWith('library.json.bak-')).sort()
        for (const f of old.slice(0, Math.max(0, old.length - 5))) await unlink(join(STORAGE_DIR, f))
      } catch { /* pruning old backups is best effort */ }
    }
  } catch { /* backup is best effort */ }
  const tmp = LIBRARY_PATH + '.tmp-' + randomUUID()
  await writeFile(tmp, JSON.stringify(lib, null, 2) + '\n', 'utf8')
  await rename(tmp, LIBRARY_PATH)
}

let writeChain = Promise.resolve()
function withLock(fn) {
  const run = writeChain.then(fn, fn)
  writeChain = run.then(() => undefined, () => undefined)
  return run
}

async function applyAction(body) {
  const action = String((body && body.action) || '')
  const loaded = await loadLibrary()
  const lib = loaded.library
  if (action === 'create') {
    const next = normalizeModel((body && body.model) || {}, null)
    if (lib.models.some((m) => m.id === next.id)) next.id = 'm_' + randomUUID().slice(0, 8)
    next.updatedAt = nowIso()
    lib.models.push(next)
    lib.updatedAt = nowIso()
    await writeLibrary(lib)
    return { lib, result: { model: next } }
  }
  if (action === 'update') {
    const id = String((body && body.id) || '')
    if (id === '') throw new Error('缺少模型 id')
    const idx = lib.models.findIndex((m) => m.id === id)
    if (idx < 0) throw new Error('模型不存在：' + id)
    const existing = lib.models[idx]
    const merged = Object.assign({}, existing, (body && body.model) || {})
    const next = normalizeModel(merged, id)
    next.updatedAt = nowIso()
    lib.models[idx] = next
    lib.updatedAt = nowIso()
    await writeLibrary(lib)
    return { lib, result: { model: next } }
  }
  throw new Error('unknown action: ' + action + ' (use create | update)')
}

/* ------------------------------ local detection --------------------------- */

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
  for (const extra of ['/opt/homebrew/bin', '/usr/local/bin', join(HOME, '.local', 'bin'), join(HOME, '.npm-global', 'bin')]) {
    if (!paths.includes(extra)) paths.push(extra)
  }
  for (const dir of paths) {
    try {
      accessSync(join(dir, cmd), fsConstants.X_OK)
      return true
    } catch { /* keep looking */ }
  }
  return false
}

function readTextSafe(path) {
  try { return readFileSync(path, 'utf8') } catch { return '' }
}

function nonEmptyAssignment(text, name) {
  const re = new RegExp('(?:^|\\n)\\s*(?:export\\s+)?' + name + '\\s*=\\s*(.*)')
  const m = re.exec(text)
  if (!m) return false
  const value = m[1].trim().replace(/^["']|["']$/g, '')
  return value !== ''
}

function assignmentValue(text, name) {
  const re = new RegExp('(?:^|\\n)\\s*(?:export\\s+)?' + name + '\\s*=\\s*(.*)')
  const m = re.exec(text)
  if (!m) return ''
  return m[1].trim().replace(/^["']|["']$/g, '')
}

function probePort(port, timeoutMs = 300) {
  return new Promise((resolve) => {
    let settled = false
    const socket = net.createConnection({ host: '127.0.0.1', port })
    const finish = (value) => {
      if (settled) return
      settled = true
      try { socket.destroy() } catch {}
      resolve(value)
    }
    socket.setTimeout(timeoutMs)
    socket.once('connect', () => finish(true))
    socket.once('timeout', () => finish(false))
    socket.once('error', () => finish(false))
  })
}

async function detectDefaultModel(ctx) {
  try {
    const svc = getService(ctx, 'agentDefaultModel')
    if (svc && typeof svc.currentSelection === 'function') {
      const sel = await svc.currentSelection()
      if (sel && typeof sel === 'object') {
        const provider = typeof sel.provider === 'string' ? sel.provider : (sel.provider && (sel.provider.id || sel.provider.provider)) ? String(sel.provider.id || sel.provider.provider) : ''
        const model = typeof sel.model === 'string' ? sel.model : (sel.model && (sel.model.id || sel.model.model)) ? String(sel.model.id || sel.model.model) : ''
        if (provider !== '' || model !== '') return { provider, model }
      }
    }
  } catch { /* fall back to the profile patch */ }
  try {
    const dir = process.env.DSH_PROFILE_DIR || process.cwd()
    const txt = readTextSafe(join(dir, 'cordis.patch.yml'))
    const m = /- id: agent-default-model[\s\S]*?provider:\s*([^\s#]+)[\s\S]*?model:\s*([^\s#]+)/.exec(txt)
    if (m) return { provider: m[1], model: m[2] }
  } catch { /* ignore */ }
  return null
}

let detectCache = null

async function detectLocal(ctx) {
  if (detectCache && Date.now() - detectCache.at < 20000) return detectCache.value
  const defaultModel = await detectDefaultModel(ctx)
  const zsh = readTextSafe(join(HOME, '.zshrc')) + '\n' + readTextSafe(join(HOME, '.zprofile'))
  const dshCreds = readTextSafe(join(DSH_HOME, '.credentials.yaml'))
  const deepseekDsh = /(^|\n)\s{2}DEEPSEEK_API_KEY\s*:/.test(dshCreds)
  const deepseekShell = nonEmptyAssignment(zsh, 'DEEPSEEK_API_KEY')
  const kimiShell = nonEmptyAssignment(zsh, 'KIMI_API_KEY')

  let bailianKey = false
  let bailianOauth = 0
  try {
    const b = JSON.parse(readTextSafe(join(HOME, '.bailian', 'config.json')) || '{}')
    bailianKey = typeof b.api_key === 'string' && b.api_key.trim() !== ''
  } catch { /* ignore */ }
  try { bailianOauth = readdirSync(join(HOME, '.bailian', 'oauth')).filter((f) => !f.startsWith('.')).length } catch { /* ignore */ }

  const teamEnv = readTextSafe(join(HOME, 'Documents', 'workplace', 'teaming-bot', '.env.local'))
  const doubaoKey = nonEmptyAssignment(teamEnv, 'DOUBAO_API_KEY')
  const doubaoModel = assignmentValue(teamEnv, 'DOUBAO_MODEL')
  let doubaoHost = ''
  try { doubaoHost = new URL(assignmentValue(teamEnv, 'DOUBAO_BASE_URL')).host } catch { /* ignore */ }

  const [ollamaPort, lmStudioPort] = await Promise.all([probePort(11434), probePort(1234)])
  const ollamaCli = whichSync('ollama')
  const lmStudioCli = whichSync('lmstudio') || whichSync('lms')
  const llamaCli = whichSync('llama-cli') || whichSync('llama-cpp')

  const providers = [
    { id: 'deepseek', name: 'DeepSeek', connected: deepseekDsh || deepseekShell || (defaultModel && String(defaultModel.provider || '').includes('deepseek')), sources: [deepseekDsh ? 'DSH 凭证' : '', deepseekShell ? '~/.zshrc' : '', defaultModel && String(defaultModel.provider || '').includes('deepseek') ? 'DSH 默认 provider' : ''].filter(Boolean) },
    { id: 'kimi', name: 'Kimi（Moonshot）', connected: kimiShell, sources: [kimiShell ? '~/.zshrc KIMI_API_KEY' : ''].filter(Boolean) },
    { id: 'bailian', name: '阿里云百炼', connected: bailianKey || bailianOauth > 0, sources: [bailianKey ? '~/.bailian api_key' : '', bailianOauth > 0 ? ('~/.bailian/oauth ×' + bailianOauth) : ''].filter(Boolean) },
    { id: 'doubao', name: '火山方舟（豆包）', connected: doubaoKey, sources: [doubaoKey ? ('teaming-bot/.env.local DOUBAO_API_KEY' + (doubaoModel ? ' · ' + doubaoModel : '') + (doubaoHost ? ' · ' + doubaoHost : '')) : ''].filter(Boolean) },
  ]

  const value = {
    checkedAt: nowIso(),
    defaultModel,
    providers,
    localServers: { ollama: ollamaPort || ollamaCli, lmStudio: lmStudioPort || lmStudioCli, llamaCpp: llamaCli },
    localModelFound: !!(ollamaPort || ollamaCli || lmStudioPort || lmStudioCli || llamaCli),
  }
  detectCache = { at: Date.now(), value }
  return value
}

/* --------------------------------- plugin --------------------------------- */

export const inject = ['webServer']

export function apply(ctx) {
  const libraryHandler = async (req, res) => {
    if (req.method !== 'GET') { sendJson(res, 405, { ok: false, message: 'method not allowed' }); return }
    try {
      const loaded = await loadLibrary()
      const library = loaded.library
      const detection = await detectLocal(ctx)
      sendJson(res, 200, { ok: true, library, detection })
    } catch (error) {
      ctx.logger?.warn?.('model-hub: read failed: ' + ((error && error.message) || String(error)))
      sendJson(res, 500, { ok: false, message: (error && error.message) || String(error) })
    }
  }

  const actionHandler = async (req, res) => {
    if (req.method !== 'POST') { sendJson(res, 405, { ok: false, message: 'method not allowed' }); return }
    try {
      const body = await readJsonBody(req)
      const out = await withLock(() => applyAction(body))
      const detection = await detectLocal(ctx)
      sendJson(res, 200, { ok: true, library: out.lib, result: out.result, detection })
    } catch (error) {
      ctx.logger?.warn?.('model-hub: action failed: ' + ((error && error.message) || String(error)))
      sendJson(res, 400, { ok: false, message: (error && error.message) || String(error) })
    }
  }

  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE_BASE + '/library', handler: libraryHandler }), 'model-hub: library route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE_BASE + '/action', handler: actionHandler }), 'model-hub: action route')
}
