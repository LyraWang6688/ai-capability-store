/**
 * Host half of the AI Creation Studio panel (ai-creation-studio).
 *
 * Hierarchy: project -> task -> asset (image | script | audio | video).
 * Data lives in <DSH_HOME>/storages/video-assets/: library.json + files/ (copies).
 *
 * Routes (all behind the host connection auth, same as pending-queue):
 *   GET  /plugins/ai-creation-studio/library         -> { ok, library }
 *   POST /plugins/ai-creation-studio/action          -> JSON mutations, returns { ok, library, result }
 *   POST /plugins/ai-creation-studio/upload?projectId=..&taskId=..&filename=..  -> raw body upload
 *   GET  /plugins/ai-creation-studio/media?assetId=.. -> stored file, supports Range
 *   GET  /plugins/ai-creation-studio/boards?taskId=.. | ?boardId=.. -> board list / one board
 *   POST /plugins/ai-creation-studio/boards            -> create | save | rename | delete (many boards per task)
 *
 * Agent tools: ai_creation_asset (add | add_text | list | update | task_update) and
 *              ai_creation_board (list | get | create | add | update | delete).
 */
import { execFile } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { copyFile, mkdir, open, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, extname, join } from 'node:path'

const ROUTE_BASE = '/plugins/ai-creation-studio'
const STORE_DIR = join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'storages', 'video-assets')
const LIBRARY_FILE = join(STORE_DIR, 'library.json')
const BOARDS_FILE = join(STORE_DIR, 'boards.json')
const FILES_DIR = join(STORE_DIR, 'files')

const KINDS = ['text', 'image', 'audio', 'video']
const STATUSES = ['pending', 'approved', 'rejected']
const PLATFORMS = ['wechat_mp', 'wechat_channels', 'xiaohongshu', 'qishui', 'douyin']
const LIMITS = {
  projectName: 80,
  taskName: 80,
  title: 200,
  filename: 240,
  link: 2048,
  note: 2000,
  tag: 40,
  tags: 30,
  script: 300000,
  sessionId: 128,
  path: 4096,
  upload: 2 * 1024 * 1024 * 1024,
  json: 3 * 1024 * 1024,
}

const EXT_KIND = new Map()
for (const ext of ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.svg', '.tif', '.tiff', '.avif']) EXT_KIND.set(ext, 'image')
for (const ext of ['.wav', '.mp3', '.m4a', '.aac', '.flac', '.ogg', '.opus', '.aiff', '.aif']) EXT_KIND.set(ext, 'audio')
for (const ext of ['.mp4', '.mov', '.m4v', '.webm', '.mkv', '.avi', '.mpg', '.mpeg']) EXT_KIND.set(ext, 'video')
for (const ext of ['.txt', '.md', '.markdown', '.srt']) EXT_KIND.set(ext, 'text')

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.bmp': 'image/bmp', '.svg': 'image/svg+xml', '.tif': 'image/tiff', '.tiff': 'image/tiff', '.avif': 'image/avif',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.flac': 'audio/flac',
  '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.aiff': 'audio/aiff', '.aif': 'audio/aiff',
  '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.m4v': 'video/x-m4v', '.webm': 'video/webm',
  '.mkv': 'video/x-matroska', '.avi': 'video/x-msvideo', '.mpg': 'video/mpeg', '.mpeg': 'video/mpeg',
}

/* -------------------------------- helpers -------------------------------- */

function nowIso() { return new Date().toISOString() }
function newId(prefix) { return prefix + '_' + randomUUID().replace(/-/g, '').slice(0, 10) }
function cleanText(value, max) {
  if (typeof value !== 'string') return ''
  return value.replace(/\r\n/g, '\n').trim().slice(0, max)
}
function cleanTitle(value, fallback) {
  const t = cleanText(value, LIMITS.title)
  return t || fallback
}
function cleanTags(value) {
  let list = []
  if (Array.isArray(value)) list = value
  else if (typeof value === 'string') list = value.split(/[,，、\n]/)
  const out = []
  for (const raw of list) {
    const tag = cleanText(String(raw), LIMITS.tag)
    if (tag !== '' && !out.includes(tag)) out.push(tag)
    if (out.length >= LIMITS.tags) break
  }
  return out
}
function cleanStatus(value) { return STATUSES.includes(value) ? value : 'pending' }
function cleanKind(value) { return KINDS.includes(value) ? value : '' }
function cleanRef(value, max) { return cleanText(value, max || 160) }
function extOf(filename) { return extname(String(filename || '')).toLowerCase() }
function kindOf(filename) { return EXT_KIND.get(extOf(filename)) || '' }
function mimeOf(filename) { return MIME[extOf(filename)] || 'application/octet-stream' }
function safeExt(filename) { const ext = extOf(filename); return /^\.[a-z0-9]{1,8}$/.test(ext) ? ext : '.bin' }

function makeProject(name) {
  const ts = nowIso()
  return { id: newId('p'), name, note: '', coverAssetId: '', createdAt: ts, updatedAt: ts }
}
function emptyLinks() { return { wechat_mp: '', wechat_channels: '', xiaohongshu: '', qishui: '', douyin: '' } }
function normalizeLinks(value) {
  const out = emptyLinks()
  if (value && typeof value === 'object') {
    for (const key of PLATFORMS) out[key] = cleanText(typeof value[key] === 'string' ? value[key] : '', LIMITS.link)
  }
  return out
}
function makeTask(projectId, name) {
  const ts = nowIso()
  return { id: newId('n'), projectId, name, note: '', coverAssetId: '', publishLinks: emptyLinks(), createdAt: ts, updatedAt: ts }
}
function emptyLibrary() {
  return { version: 1, projects: [], tasks: [], assets: [], updatedAt: nowIso() }
}
/** '' / '__shared__' / 'shared' / '母版' all mean the project-level shared bucket. */
function isSharedRef(value) {
  if (value === null || value === undefined) return false
  const key = String(value).trim().toLowerCase()
  return key === '' || key === '__shared__' || key === 'shared' || key === 'project' || key === '母版' || key === '共用'
}

/** Cover = an existing image asset of the same project (master or task image). Empty clears it. */
function setCoverRef(lib, owner, assetId, projectId) {
  const id = cleanRef(assetId, 160)
  if (id !== '') {
    const asset = lib.assets.find((a) => a.id === id)
    if (!asset) throw new Error('封面素材不存在')
    if (asset.kind !== 'image') throw new Error('封面只能选图片素材')
    if (asset.projectId !== projectId) throw new Error('封面只能选本项目的图片素材')
  }
  owner.coverAssetId = id
  owner.updatedAt = nowIso()
}

/** Drop references whose image was deleted or moved to another project. */
function pruneCovers(lib) {
  const byId = new Map(lib.assets.map((a) => [a.id, a]))
  for (const project of lib.projects) {
    const id = project.coverAssetId
    if (id) {
      const asset = byId.get(id)
      if (!asset || asset.kind !== 'image' || asset.projectId !== project.id) project.coverAssetId = ''
    }
  }
  for (const task of lib.tasks) {
    const id = task.coverAssetId
    if (id) {
      const asset = byId.get(id)
      if (!asset || asset.kind !== 'image' || asset.projectId !== task.projectId) task.coverAssetId = ''
    }
  }
}

function normalizeLibrary(raw) {
  const lib = raw && typeof raw === 'object' ? raw : {}
  lib.version = 1
  lib.projects = Array.isArray(lib.projects) ? lib.projects.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string') : []
  // 0.1.0 pre-release data used nodes/nodeId; migrate transparently to tasks/taskId.
  if (!Array.isArray(lib.tasks) && Array.isArray(lib.nodes)) lib.tasks = lib.nodes
  if (Array.isArray(lib.nodes)) delete lib.nodes
  lib.tasks = Array.isArray(lib.tasks) ? lib.tasks.filter((n) => n && typeof n.id === 'string' && typeof n.projectId === 'string' && typeof n.name === 'string') : []
  lib.assets = Array.isArray(lib.assets) ? lib.assets.filter((a) => a && typeof a.id === 'string') : []
  for (const task of lib.tasks) {
    if (typeof task.note !== 'string') task.note = ''
    if (typeof task.coverAssetId !== 'string') task.coverAssetId = ''
    task.publishLinks = normalizeLinks(task.publishLinks)
  }
  for (const asset of lib.assets) {
    if (typeof asset.taskId !== 'string') asset.taskId = typeof asset.nodeId === 'string' ? asset.nodeId : ''
    if ('nodeId' in asset) delete asset.nodeId
  }
  const projectIds = new Set(lib.projects.map((p) => p.id))
  lib.tasks = lib.tasks.filter((n) => projectIds.has(n.projectId))
  for (const asset of lib.assets) {
    if (!projectIds.has(asset.projectId) && lib.projects.length > 0) asset.projectId = lib.projects[0].id
    const tasks = lib.tasks.filter((n) => n.projectId === asset.projectId)
    if (typeof asset.taskId !== 'string') asset.taskId = ''
    if (asset.taskId !== '' && !tasks.some((n) => n.id === asset.taskId)) asset.taskId = ''
    if (!Array.isArray(asset.tags)) asset.tags = []
    if (!STATUSES.includes(asset.status)) asset.status = 'pending'
    if (typeof asset.note !== 'string') asset.note = ''
    if (typeof asset.title !== 'string') asset.title = asset.filename || '未命名素材'
  }
  for (const project of lib.projects) {
    if (typeof project.coverAssetId !== 'string') project.coverAssetId = ''
  }
  pruneCovers(lib)
  return lib
}

/* ------------------------------- persistence ------------------------------ */

let writeChain = Promise.resolve()
/** Serialize read-modify-write so two writes never overwrite each other. */
function withLock(fn) {
  const next = writeChain.then(fn, fn)
  writeChain = next.then(() => {}, () => {})
  return next
}
async function ensureStore() { await mkdir(FILES_DIR, { recursive: true }) }

async function readLibrary() {
  await ensureStore()
  let text
  try {
    text = await readFile(LIBRARY_FILE, 'utf8')
  } catch (error) {
    if (error && error.code === 'ENOENT') return emptyLibrary()
    throw error
  }
  try {
    return normalizeLibrary(JSON.parse(text))
  } catch (error) {
    throw new Error('素材库文件损坏，无法解析：' + error.message)
  }
}
async function writeLibrary(lib) {
  await ensureStore()
  lib.updatedAt = nowIso()
  const tmp = LIBRARY_FILE + '.' + process.pid + '.' + randomUUID().slice(0, 8) + '.tmp'
  await writeFile(tmp, JSON.stringify(lib, null, 2), 'utf8')
  await rename(tmp, LIBRARY_FILE)
}

/* --------------------------------- boards -------------------------------- */
/** Per-task whiteboards: free-form vector elements kept in boards.json (not in library.json, so the 4s asset poll stays light). */
const BOARD_KINDS = ['stroke', 'line', 'arrow', 'rect', 'ellipse', 'text', 'image']
const BOARD_LIMITS = { elements: 4000, points: 4000, text: 4000, title: 120, size: 8000 }

function emptyBoards() { return { version: 1, boards: [], updatedAt: nowIso() } }
function boardClamp(value, lo, hi, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(hi, Math.max(lo, n))
}
function boardColor(value, fallback) {
  const s = typeof value === 'string' ? value.trim() : ''
  return /^[#a-zA-Z0-9(),. %-]{1,40}$/.test(s) ? s : fallback
}
function normalizeBoardElement(raw) {
  const e = raw && typeof raw === 'object' ? raw : {}
  const type = String(e.type || '')
  if (!BOARD_KINDS.includes(type)) return null
  const id = /^[A-Za-z0-9_-]{1,40}$/.test(String(e.id || '')) ? String(e.id) : 'e_' + randomUUID().slice(0, 8)
  const color = boardColor(e.color, '')
  if (type === 'stroke') {
    const points = []
    for (const p of Array.isArray(e.points) ? e.points.slice(0, BOARD_LIMITS.points) : []) {
      if (!Array.isArray(p) || p.length < 2) continue
      points.push([boardClamp(p[0], -4000, 12000, 0), boardClamp(p[1], -4000, 12000, 0)])
    }
    if (points.length < 2) return null
    return { id, type, points, color: color || '#e5484d', width: boardClamp(e.width, 1, 40, 4) }
  }
  if (type === 'line' || type === 'arrow') {
    return { id, type,
      x1: boardClamp(e.x1, -4000, 12000, 0), y1: boardClamp(e.y1, -4000, 12000, 0),
      x2: boardClamp(e.x2, -4000, 12000, 0), y2: boardClamp(e.y2, -4000, 12000, 0),
      color: color || '#e5484d', width: boardClamp(e.width, 1, 40, 4) }
  }
  if (type === 'rect' || type === 'ellipse') {
    return { id, type,
      x: boardClamp(e.x, -4000, 12000, 0), y: boardClamp(e.y, -4000, 12000, 0),
      w: boardClamp(e.w, 1, BOARD_LIMITS.size, 120), h: boardClamp(e.h, 1, BOARD_LIMITS.size, 80),
      color: color || '#e5484d', fill: boardColor(e.fill, ''), width: boardClamp(e.width, 1, 40, 4) }
  }
  if (type === 'text') {
    const text = cleanText(e.text, BOARD_LIMITS.text)
    if (text === '') return null
    return { id, type, x: boardClamp(e.x, -4000, 12000, 0), y: boardClamp(e.y, -4000, 12000, 0), text, color: color || '#1f2328', size: boardClamp(e.size, 10, 160, 30) }
  }
  const assetId = String(e.assetId || '')
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(assetId)) return null
  return { id, type, assetId,
    x: boardClamp(e.x, -4000, 12000, 0), y: boardClamp(e.y, -4000, 12000, 0),
    w: boardClamp(e.w, 10, BOARD_LIMITS.size, 400), h: boardClamp(e.h, 10, BOARD_LIMITS.size, 400) }
}
function normalizeBoardElements(list, keepIds) {
  const out = []
  const seen = new Set(keepIds || [])
  for (const raw of Array.isArray(list) ? list.slice(0, BOARD_LIMITS.elements) : []) {
    const el = normalizeBoardElement(raw)
    if (!el) continue
    if (seen.has(el.id)) el.id = 'e_' + randomUUID().slice(0, 8)
    seen.add(el.id)
    out.push(el)
  }
  return out
}
function normalizeBoard(raw) {
  const b = raw && typeof raw === 'object' ? raw : {}
  const ts = nowIso()
  return {
    id: /^[A-Za-z0-9_-]{1,40}$/.test(String(b.id || '')) ? String(b.id) : newId('b'),
    projectId: String(b.projectId || ''),
    taskId: String(b.taskId || ''),
    title: cleanText(b.title, BOARD_LIMITS.title) || '未命名画板',
    width: boardClamp(b.width, 320, 4000, 1600),
    height: boardClamp(b.height, 320, 4000, 1000),
    elements: normalizeBoardElements(b.elements),
    createdAt: typeof b.createdAt === 'string' ? b.createdAt : ts,
    updatedAt: typeof b.updatedAt === 'string' ? b.updatedAt : ts,
  }
}
function normalizeBoards(raw) {
  const store = raw && typeof raw === 'object' ? raw : {}
  const out = emptyBoards()
  out.updatedAt = typeof store.updatedAt === 'string' ? store.updatedAt : out.updatedAt
  const seen = new Set()
  for (const rawBoard of Array.isArray(store.boards) ? store.boards : []) {
    const board = normalizeBoard(rawBoard)
    if (seen.has(board.id)) board.id = newId('b')
    seen.add(board.id)
    out.boards.push(board)
  }
  return out
}
function boardMeta(board) {
  return { id: board.id, projectId: board.projectId, taskId: board.taskId, title: board.title,
    width: board.width, height: board.height, elementCount: Array.isArray(board.elements) ? board.elements.length : 0,
    createdAt: board.createdAt, updatedAt: board.updatedAt }
}
async function readBoards() {
  await ensureStore()
  let text
  try { text = await readFile(BOARDS_FILE, 'utf8') } catch (error) { if (error && error.code === 'ENOENT') return emptyBoards(); throw error }
  try { return normalizeBoards(JSON.parse(text)) } catch (error) { throw new Error('画板文件损坏，无法解析：' + error.message) }
}
async function writeBoards(store) {
  await ensureStore()
  store.updatedAt = nowIso()
  const tmp = BOARDS_FILE + '.' + process.pid + '.' + randomUUID().slice(0, 8) + '.tmp'
  await writeFile(tmp, JSON.stringify(store, null, 2), 'utf8')
  await rename(tmp, BOARDS_FILE)
}
function boardWithAssets(board, lib) {
  const byId = new Map(lib.assets.map((a) => [a.id, a]))
  const images = {}
  for (const el of board.elements) {
    if (el.type !== 'image' || images[el.assetId]) continue
    const asset = byId.get(el.assetId)
    images[el.assetId] = asset ? { id: asset.id, title: asset.title, filename: asset.filename, kind: asset.kind, project: assetProjectName(lib, asset), task: asset.taskId ? assetNodeName(lib, asset) : '母版', width: asset.width || 0, height: asset.height || 0, originalPath: asset.originalPath || '' } : null
  }
  return { ...board, images }
}
async function applyBoardAction(body) {
  const action = String((body && body.action) || '')
  const store = await readBoards()
  let result = null
  const findBoard = () => {
    const board = store.boards.find((b) => b.id === String(body.boardId || ''))
    if (!board) throw new Error('画板不存在')
    return board
  }
  if (action === 'create') {
    const lib = await readLibrary()
    const project = findProject(lib, body.projectId)
    if (!project) throw new Error('项目不存在')
    const task = findTask(lib, project.id, body.taskId)
    if (!task) throw new Error('任务不存在')
    const ts = nowIso()
    const board = { id: newId('b'), projectId: project.id, taskId: task.id,
      title: cleanText(body.title, BOARD_LIMITS.title) || '未命名画板',
      width: 1600, height: 1000, elements: [], createdAt: ts, updatedAt: ts }
    store.boards.push(board)
    result = { board: boardMeta(board) }
  } else if (action === 'save') {
    const board = findBoard()
    if (body.baseUpdatedAt && body.baseUpdatedAt !== board.updatedAt) throw new Error('画板已被更新，请先刷新画板再改')
    if (body.title !== undefined) { const title = cleanText(body.title, BOARD_LIMITS.title); if (title !== '') board.title = title }
    if (Array.isArray(body.elements)) board.elements = normalizeBoardElements(body.elements)
    board.updatedAt = nowIso()
    result = { board: boardMeta(board) }
  } else if (action === 'add') {
    const board = findBoard()
    const existingIds = board.elements.map((el) => el.id)
    const added = normalizeBoardElements(body.elements, existingIds)
    const room = Math.max(0, BOARD_LIMITS.elements - board.elements.length)
    board.elements = board.elements.concat(added.slice(0, room))
    board.updatedAt = nowIso()
    result = { board: boardMeta(board), added: Math.min(added.length, room) }
  } else if (action === 'update') {
    const board = findBoard()
    if (body.title !== undefined) { const title = cleanText(body.title, BOARD_LIMITS.title); if (title !== '') board.title = title }
    if (Array.isArray(body.elements)) board.elements = normalizeBoardElements(body.elements)
    board.updatedAt = nowIso()
    result = { board: boardMeta(board) }
  } else if (action === 'rename') {
    const board = findBoard()
    const title = cleanText(body.title, BOARD_LIMITS.title)
    if (title === '') throw new Error('画板名不能为空')
    board.title = title
    board.updatedAt = nowIso()
    result = { board: boardMeta(board) }
  } else if (action === 'delete') {
    const index = store.boards.findIndex((b) => b.id === String(body.boardId || ''))
    if (index < 0) throw new Error('画板不存在')
    const [board] = store.boards.splice(index, 1)
    result = { deleted: board.id }
  } else {
    throw new Error('未知画板 action：' + action)
  }
  await writeBoards(store)
  return { result }
}

function publicLibrary(lib) {
  return {
    version: lib.version,
    updatedAt: lib.updatedAt,
    projects: lib.projects,
    tasks: lib.tasks,
    assets: lib.assets.map((asset) => asset.storedFile
      ? { ...asset, storedPath: join(FILES_DIR, asset.storedFile) }
      : { ...asset }),
  }
}

/* -------------------------------- lookups --------------------------------- */

function findProject(lib, ref) {
  const key = cleanRef(ref)
  if (key === '') return lib.projects[0] || null
  return lib.projects.find((p) => p.id === key || p.name === key) || null
}
function tasksOf(lib, projectId) { return lib.tasks.filter((n) => n.projectId === projectId) }
function findTask(lib, projectId, ref) {
  const list = tasksOf(lib, projectId)
  const key = cleanRef(ref)
  if (key === '') return list[0] || null
  return list.find((n) => n.id === key || n.name === key) || null
}
function ensureProject(lib, ref) {
  const key = cleanRef(ref)
  if (key === '') {
    const first = lib.projects[0] || null
    if (!first) throw new Error('还没有项目，请先指定项目名称')
    return first
  }
  const existing = findProject(lib, key)
  if (existing) return existing
  const project = makeProject(key)
  lib.projects.push(project)
  return project
}
function ensureTask(lib, project, ref) {
  const key = cleanRef(ref)
  if (key === '') {
    const first = tasksOf(lib, project.id)[0] || null
    if (!first) throw new Error('这个项目还没有任务，请指定任务名称（或 master:true 放到母版）')
    return first
  }
  const existing = findTask(lib, project.id, key)
  if (existing) return existing
  const task = makeTask(project.id, key)
  lib.tasks.push(task)
  return task
}
function assertUniqueProject(lib, name, ignoreId) {
  if (lib.projects.some((p) => p.id !== ignoreId && p.name === name)) throw new Error('已有同名项目：' + name)
}
function assertUniqueTask(lib, projectId, name, ignoreId) {
  if (lib.tasks.some((n) => n.projectId === projectId && n.id !== ignoreId && n.name === name)) throw new Error('这个项目里已有同名任务：' + name)
}

/* ------------------------------ file metadata ----------------------------- */

function parseImageSize(buf) {
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
  }
  if (buf.length > 10 && buf.subarray(0, 3).toString('ascii') === 'GIF') {
    return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) }
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i += 1; continue }
      const marker = buf[i + 1]
      if (marker === 0xff) { i += 1; continue }
      if (marker >= 0xd0 && marker <= 0xd9) { i += 2; continue }
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) }
      }
      const len = buf.readUInt16BE(i + 2)
      if (len < 2) break
      i += 2 + len
    }
  }
  if (buf.length > 30 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    const fourcc = buf.subarray(12, 16).toString('ascii')
    if (fourcc === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff }
    if (fourcc === 'VP8L') {
      const b0 = buf[21], b1 = buf[22], b2 = buf[23], b3 = buf[24]
      return {
        width: 1 + (((b1 & 0x3f) << 8) | b0),
        height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
      }
    }
    if (fourcc === 'VP8X') {
      const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16))
      const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16))
      return { width, height }
    }
  }
  return null
}
async function imageDims(path) {
  try {
    const handle = await open(path, 'r')
    try {
      const buf = Buffer.alloc(65536)
      const { bytesRead } = await handle.read(buf, 0, buf.length, 0)
      return parseImageSize(buf.subarray(0, bytesRead))
    } finally {
      await handle.close()
    }
  } catch {
    return null
  }
}
function probeDuration(path) {
  return new Promise((resolve) => {
    try {
      execFile('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', path], { timeout: 15000 }, (error, stdout) => {
        if (error) { resolve(null); return }
        const n = Number(String(stdout).trim())
        resolve(Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null)
      })
    } catch {
      resolve(null)
    }
  })
}

/* ------------------------------ asset creators ---------------------------- */

async function createScriptAsset(lib, project, task, input) {
  const text = typeof input.text === 'string' ? input.text.replace(/\r\n/g, '\n').slice(0, LIMITS.script) : ''
  if (text.trim() === '') throw new Error('文本内容不能为空')
  const title = cleanTitle(input.title, '未命名文本')
  const ts = nowIso()
  const asset = {
    id: newId('a'),
    projectId: project.id,
    taskId: task ? task.id : '',
    kind: 'text',
    title,
    filename: cleanText(input.filename, LIMITS.filename) || (title + '.md'),
    originalPath: cleanText(input.originalPath, LIMITS.path),
    text,
    size: Buffer.byteLength(text, 'utf8'),
    status: cleanStatus(input.status),
    tags: cleanTags(input.tags),
    note: cleanText(input.note, LIMITS.note),
    source: input.source || 'panel',
    sessionId: cleanText(input.sessionId, LIMITS.sessionId),
    createdAt: ts,
    updatedAt: ts,
  }
  lib.assets.push(asset)
  return asset
}

async function addFileAsset(lib, project, task, input) {
  const src = cleanText(input.path, LIMITS.path)
  if (src === '') throw new Error('缺少文件路径 path')
  let st
  try { st = await stat(src) } catch { throw new Error('文件不存在：' + src) }
  if (!st.isFile()) throw new Error('不是文件：' + src)
  if (st.size > LIMITS.upload) throw new Error('文件超过大小上限（2GB）')
  const filename = cleanText(basename(src), LIMITS.filename) || '未命名文件'
  const kind = cleanKind(input.kind) || kindOf(filename)
  if (kind === '') throw new Error('无法从扩展名识别素材类型（图片/音频/视频/txt/md），请显式传 kind')
  if (kind === 'text') {
    let text = ''
    try { text = await readFile(src, 'utf8') } catch { throw new Error('读取文本文件失败：' + src) }
    return createScriptAsset(lib, project, task, {
      title: input.title || filename.replace(/\.[^.]+$/, ''),
      text,
      originalPath: src,
      status: input.status,
      tags: input.tags,
      note: input.note,
      source: input.source || 'tool',
      sessionId: input.sessionId,
      filename,
    })
  }
  const id = newId('a')
  const storedFile = id + safeExt(filename)
  await ensureStore()
  try {
    await copyFile(src, join(FILES_DIR, storedFile))
  } catch (error) {
    throw new Error('复制文件失败：' + error.message)
  }
  const ts = nowIso()
  const asset = {
    id, projectId: project.id, taskId: task ? task.id : '', kind,
    title: cleanTitle(input.title, filename),
    filename, originalPath: src, storedFile,
    mime: mimeOf(filename), size: st.size,
    status: cleanStatus(input.status), tags: cleanTags(input.tags),
    note: cleanText(input.note, LIMITS.note),
    source: input.source || 'tool', sessionId: cleanText(input.sessionId, LIMITS.sessionId),
    createdAt: ts, updatedAt: ts,
  }
  try {
    if (kind === 'image') { const dims = await imageDims(src); if (dims) { asset.width = dims.width; asset.height = dims.height } }
    if (kind === 'audio' || kind === 'video') { const dur = await probeDuration(src); if (dur !== null) asset.duration = dur }
  } catch { /* metadata is best effort */ }
  lib.assets.push(asset)
  return asset
}

async function addUploadedAsset(lib, project, task, input) {
  const filename = cleanText(basename(String(input.filename || '')), LIMITS.filename) || '未命名文件'
  const kind = cleanKind(input.kind) || kindOf(filename)
  if (kind === '') throw new Error('不支持的素材类型：' + filename)
  if (kind === 'text') {
    let text = ''
    try { text = await readFile(input.tempPath, 'utf8') } catch { throw new Error('读取文本文件失败') }
    await unlink(input.tempPath).catch(() => {})
    return createScriptAsset(lib, project, task, {
      title: input.title || filename.replace(/\.[^.]+$/, ''),
      text, status: input.status, tags: input.tags, note: input.note,
      source: 'upload', filename,
    })
  }
  const id = newId('a')
  const storedFile = id + safeExt(filename)
  await ensureStore()
  await rename(input.tempPath, join(FILES_DIR, storedFile))
  const ts = nowIso()
  const asset = {
    id, projectId: project.id, taskId: task ? task.id : '', kind,
    title: cleanTitle(input.title, filename),
    filename, originalPath: '', storedFile,
    mime: mimeOf(filename), size: input.size,
    status: cleanStatus(input.status), tags: cleanTags(input.tags),
    note: cleanText(input.note, LIMITS.note),
    source: 'upload', sessionId: '',
    createdAt: ts, updatedAt: ts,
  }
  try {
    const storedPath = join(FILES_DIR, storedFile)
    if (kind === 'image') { const dims = await imageDims(storedPath); if (dims) { asset.width = dims.width; asset.height = dims.height } }
    if (kind === 'audio' || kind === 'video') { const dur = await probeDuration(storedPath); if (dur !== null) asset.duration = dur }
  } catch { /* metadata is best effort */ }
  lib.assets.push(asset)
  return asset
}

function patchAsset(lib, asset, patch) {
  const p = patch && typeof patch === 'object' ? patch : {}
  if (p.title !== undefined) asset.title = cleanTitle(p.title, asset.title)
  if (p.status !== undefined) {
    if (!STATUSES.includes(p.status)) throw new Error('未知状态：' + p.status)
    asset.status = p.status
  }
  if (p.tags !== undefined) asset.tags = cleanTags(p.tags)
  if (p.note !== undefined) asset.note = cleanText(p.note, LIMITS.note)
  if (p.text !== undefined) {
    if (asset.kind !== 'text') throw new Error('只有文本素材可以修改正文')
    asset.text = String(p.text).replace(/\r\n/g, '\n').slice(0, LIMITS.script)
    asset.size = Buffer.byteLength(asset.text, 'utf8')
  }
  let targetProject = null
  let targetNode = null
  let sharedTarget = p.shared === true || p.taskId === '' || p.task === ''
  if (p.projectId !== undefined || p.project !== undefined) {
    const ref = p.projectId !== undefined ? p.projectId : p.project
    const project = findProject(lib, ref)
    if (!project) throw new Error('目标项目不存在：' + ref)
    targetProject = project
  }
  if (p.taskId !== undefined || p.task !== undefined) {
    const ref = p.taskId !== undefined ? p.taskId : p.task
    if (isSharedRef(ref)) sharedTarget = true
    else {
      const scopeProject = targetProject || lib.projects.find((x) => x.id === asset.projectId)
      const task = findTask(lib, scopeProject.id, ref)
      if (!task) throw new Error('目标任务不存在：' + ref)
      targetNode = task
      sharedTarget = false
    }
  }
  if (targetProject) {
    const task = targetNode || findTask(lib, targetProject.id, '')
    asset.projectId = targetProject.id
    asset.taskId = sharedTarget ? '' : (task ? task.id : '')
  } else if (sharedTarget) {
    asset.taskId = ''
  } else if (targetNode) {
    asset.taskId = targetNode.id
  }
  asset.updatedAt = nowIso()
  return asset
}

function assetProjectName(lib, asset) { const p = lib.projects.find((x) => x.id === asset.projectId); return p ? p.name : '' }
function assetNodeName(lib, asset) { const n = lib.tasks.find((x) => x.id === asset.taskId); return n ? n.name : '' }
function toolTask(lib, task) {
  const project = lib.projects.find((p) => p.id === task.projectId)
  return {
    id: task.id, project: project ? project.name : '', name: task.name, note: task.note || '', coverAssetId: task.coverAssetId || '',
    publishLinks: normalizeLinks(task.publishLinks), createdAt: task.createdAt, updatedAt: task.updatedAt,
  }
}
function toolAsset(lib, asset) {
  const out = {
    id: asset.id, kind: asset.kind, title: asset.title, status: asset.status,
    project: assetProjectName(lib, asset), task: asset.taskId ? assetNodeName(lib, asset) : '母版',
    filename: asset.filename, originalPath: asset.originalPath || '',
    size: asset.size || 0, tags: asset.tags || [], note: asset.note || '',
    createdAt: asset.createdAt, updatedAt: asset.updatedAt,
  }
  if (asset.width) { out.width = asset.width; out.height = asset.height }
  if (asset.duration) out.duration = asset.duration
  if (asset.kind === 'text') {
    out.characters = String(asset.text || '').length
    out.textPreview = String(asset.text || '').slice(0, 200)
  }
  return out
}

/* --------------------------------- actions -------------------------------- */

async function applyAction(body) {
  const action = String((body && body.action) || '')
  const lib = await readLibrary()
  let result = null

  if (action === 'project.create') {
    const name = cleanText(body.name, LIMITS.projectName)
    if (name === '') throw new Error('项目名不能为空')
    assertUniqueProject(lib, name)
    const project = makeProject(name)
    lib.projects.push(project)
    result = { project }
  } else if (action === 'project.rename') {
    const project = findProject(lib, body.id)
    if (!project || project.id !== body.id) throw new Error('项目不存在')
    const name = cleanText(body.name, LIMITS.projectName)
    if (name === '') throw new Error('项目名不能为空')
    assertUniqueProject(lib, name, project.id)
    project.name = name
    project.updatedAt = nowIso()
    result = { project }
  } else if (action === 'project.setCover') {
    const project = lib.projects.find((p) => p.id === body.id)
    if (!project) throw new Error('项目不存在')
    setCoverRef(lib, project, body.assetId, project.id)
    result = { project }
  } else if (action === 'project.delete') {
    const project = lib.projects.find((p) => p.id === body.id)
    if (!project) throw new Error('项目不存在')
    if (lib.assets.some((a) => a.projectId === project.id)) throw new Error('项目里还有素材，清空素材后才能删除项目')
    const taskIds = new Set(tasksOf(lib, project.id).map((n) => n.id))
    lib.tasks = lib.tasks.filter((n) => !taskIds.has(n.id))
    lib.projects = lib.projects.filter((p) => p.id !== project.id)
    result = { deleted: project.id }
  } else if (action === 'task.create') {
    const project = lib.projects.find((p) => p.id === body.projectId)
    if (!project) throw new Error('项目不存在')
    const name = cleanText(body.name, LIMITS.taskName)
    if (name === '') throw new Error('任务名不能为空')
    assertUniqueTask(lib, project.id, name)
    const task = makeTask(project.id, name)
    lib.tasks.push(task)
    result = { task }
  } else if (action === 'task.rename') {
    const task = lib.tasks.find((n) => n.id === body.id)
    if (!task) throw new Error('任务不存在')
    const name = cleanText(body.name, LIMITS.taskName)
    if (name === '') throw new Error('任务名不能为空')
    assertUniqueTask(lib, task.projectId, name, task.id)
    task.name = name
    task.updatedAt = nowIso()
    result = { task }
  } else if (action === 'task.update') {
    const task = lib.tasks.find((n) => n.id === body.id)
    if (!task) throw new Error('任务不存在')
    if (body.name !== undefined) {
      const name = cleanText(body.name, LIMITS.taskName)
      if (name === '') throw new Error('任务名不能为空')
      assertUniqueTask(lib, task.projectId, name, task.id)
      task.name = name
    }
    if (body.note !== undefined) task.note = cleanText(body.note, LIMITS.note)
    if (body.publishLinks !== undefined) task.publishLinks = normalizeLinks({ ...task.publishLinks, ...(body.publishLinks || {}) })
    task.updatedAt = nowIso()
    result = { task }
  } else if (action === 'task.setCover') {
    const task = lib.tasks.find((n) => n.id === body.id)
    if (!task) throw new Error('任务不存在')
    setCoverRef(lib, task, body.assetId, task.projectId)
    result = { task }
  } else if (action === 'task.delete') {
    const task = lib.tasks.find((n) => n.id === body.id)
    if (!task) throw new Error('任务不存在')
    if (lib.assets.some((a) => a.taskId === task.id)) throw new Error('任务里还有素材，清空素材后才能删除任务')
    lib.tasks = lib.tasks.filter((n) => n.id !== task.id)
    result = { deleted: task.id }
  } else if (action === 'asset.update') {
    const asset = lib.assets.find((a) => a.id === body.id)
    if (!asset) throw new Error('素材不存在')
    patchAsset(lib, asset, body.patch || {})
    pruneCovers(lib)
    result = { asset: toolAsset(lib, asset) }
  } else if (action === 'asset.delete') {
    const index = lib.assets.findIndex((a) => a.id === body.id)
    if (index < 0) throw new Error('素材不存在')
    const [asset] = lib.assets.splice(index, 1)
    if (asset.storedFile && /^[A-Za-z0-9_.-]+$/.test(asset.storedFile) && !asset.storedFile.includes('..')) {
      await unlink(join(FILES_DIR, asset.storedFile)).catch(() => {})
    }
    pruneCovers(lib)
    result = { deleted: asset.id }
  } else if (action === 'text.create') {
    const project = findProject(lib, body.projectId)
    if (!project) throw new Error('项目不存在')
    const hasNodeKey = Object.prototype.hasOwnProperty.call(body, 'taskId')
    const shared = body.shared === true || (hasNodeKey && isSharedRef(body.taskId))
    const task = shared ? null : ensureTask(lib, project, body.taskId)
    const asset = await createScriptAsset(lib, project, task, {
      title: body.title, text: body.text, status: body.status, tags: body.tags, note: body.note, source: 'panel',
    })
    result = { asset: toolAsset(lib, asset) }
  } else if (action === 'text.update') {
    const asset = lib.assets.find((a) => a.id === body.id)
    if (!asset) throw new Error('素材不存在')
    if (asset.kind !== 'text') throw new Error('只有文本素材可以修改正文')
    const patch = {}
    for (const key of ['title', 'text', 'status', 'tags', 'note']) if (body[key] !== undefined) patch[key] = body[key]
    patchAsset(lib, asset, patch)
    result = { asset: toolAsset(lib, asset) }
  } else {
    throw new Error('未知 action：' + action)
  }

  await writeLibrary(lib)
  return { lib, result }
}

/* ---------------------------------- http ---------------------------------- */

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
/** Reuse the host's own browser authentication for this plugin's routes. */
function connectionRejection(ctx, req) {
  const connection = typeof ctx.get === 'function' ? ctx.get('connection') : undefined
  if (!connection || typeof connection.requestRejection !== 'function') return undefined
  try { return connection.requestRejection({ headers: req.headers }) } catch { return undefined }
}
function receiveToFile(req, destPath, maxBytes) {
  return new Promise((resolve, reject) => {
    const out = createWriteStream(destPath)
    let bytes = 0
    let settled = false
    const fail = (error) => {
      if (settled) return
      settled = true
      try { req.unpipe(out) } catch {}
      out.destroy()
      reject(error)
    }
    req.on('data', (chunk) => {
      bytes += chunk.length
      if (bytes > maxBytes) fail(new Error('文件超过大小上限'))
    })
    req.on('aborted', () => fail(new Error('上传中断')))
    req.on('error', fail)
    out.on('error', fail)
    out.on('finish', () => { if (!settled) { settled = true; resolve(bytes) } })
    req.pipe(out)
  })
}

export const inject = ['webServer', 'tools']

export function apply(ctx) {
  const guard = (req, res) => {
    const rejection = connectionRejection(ctx, req)
    if (rejection !== undefined) {
      sendJson(res, rejection, { ok: false, message: 'not authorized' })
      return false
    }
    return true
  }

  const libraryHandler = async (req, res) => {
    if (req.method !== 'GET') { sendJson(res, 405, { ok: false, message: 'method not allowed' }); return }
    if (!guard(req, res)) return
    try {
      const lib = await readLibrary()
      let boards = []
      try {
        const taskIds = new Set(lib.tasks.map((n) => n.id))
        boards = (await readBoards()).boards.filter((b) => taskIds.has(b.taskId)).map(boardMeta)
      } catch {}
      sendJson(res, 200, { ok: true, library: publicLibrary(lib), boards })
    } catch (error) {
      ctx.logger?.warn?.('ai-creation-studio: read failed: ' + error.message)
      sendJson(res, 400, { ok: false, message: error.message || String(error) })
    }
  }

  const actionHandler = async (req, res) => {
    if (req.method !== 'POST') { sendJson(res, 405, { ok: false, message: 'method not allowed' }); return }
    if (!guard(req, res)) return
    try {
      const body = await readJsonBody(req)
      const { lib, result } = await withLock(() => applyAction(body))
      sendJson(res, 200, { ok: true, library: publicLibrary(lib), result })
    } catch (error) {
      ctx.logger?.warn?.('ai-creation-studio: action failed: ' + error.message)
      sendJson(res, 400, { ok: false, message: error.message || String(error) })
    }
  }

  const boardsHandler = async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'POST') { sendJson(res, 405, { ok: false, message: 'method not allowed' }); return }
    if (!guard(req, res)) return
    try {
      if (req.method === 'GET') {
        const url = new URL(req.url || '/', 'http://127.0.0.1')
        const store = await readBoards()
        const boardId = String(url.searchParams.get('boardId') || '')
        if (boardId !== '') {
          const board = store.boards.find((b) => b.id === boardId)
          if (!board) throw new Error('画板不存在')
          sendJson(res, 200, { ok: true, board })
        } else {
          const taskId = String(url.searchParams.get('taskId') || '')
          const projectId = String(url.searchParams.get('projectId') || '')
          const boards = store.boards
            .filter((b) => (taskId === '' || b.taskId === taskId) && (projectId === '' || b.projectId === projectId))
            .map(boardMeta)
          sendJson(res, 200, { ok: true, boards })
        }
        return
      }
      const body = await readJsonBody(req)
      const { result } = await withLock(() => applyBoardAction(body))
      sendJson(res, 200, { ok: true, result })
    } catch (error) {
      ctx.logger?.warn?.('ai-creation-studio: boards failed: ' + (error && error.message ? error.message : String(error)))
      sendJson(res, 400, { ok: false, message: (error && error.message) || String(error) })
    }
  }

  const uploadHandler = async (req, res) => {
    if (req.method !== 'POST') { sendJson(res, 405, { ok: false, message: 'method not allowed' }); return }
    if (!guard(req, res)) return
    const declared = Number(req.headers['content-length'])
    if (Number.isFinite(declared) && declared > LIMITS.upload) { sendJson(res, 413, { ok: false, message: '文件超过大小上限（2GB）' }); return }
    let tempPath = ''
    try {
      await ensureStore()
      const url = new URL(req.url || '/', 'http://127.0.0.1')
      const projectRef = url.searchParams.get('projectId') || ''
      const taskRef = url.searchParams.get('taskId') || ''
      const filename = url.searchParams.get('filename') || '未命名文件'
      const kind = url.searchParams.get('kind') || ''
      const title = url.searchParams.get('title') || ''
      tempPath = join(FILES_DIR, '.upload-' + randomUUID())
      const size = await receiveToFile(req, tempPath, LIMITS.upload)
      if (size === 0) throw new Error('文件是空的（0 字节）')
      const out = await withLock(async () => {
        const lib = await readLibrary()
        const project = findProject(lib, projectRef)
        if (!project) throw new Error('项目不存在')
        const shared = taskRef !== '' && isSharedRef(taskRef)
        let task = null
        if (!shared) {
          task = taskRef ? findTask(lib, project.id, taskRef) : findTask(lib, project.id, '')
          if (!task) throw new Error('任务不存在')
        }
        const asset = await addUploadedAsset(lib, project, task, { tempPath, filename, kind, title, size })
        await writeLibrary(lib)
        return { lib, asset }
      })
      tempPath = ''
      sendJson(res, 200, { ok: true, library: publicLibrary(out.lib), result: { asset: toolAsset(out.lib, out.asset) } })
    } catch (error) {
      if (tempPath !== '') await unlink(tempPath).catch(() => {})
      ctx.logger?.warn?.('ai-creation-studio: upload failed: ' + error.message)
      sendJson(res, 400, { ok: false, message: error.message || String(error) })
    }
  }

  const mediaHandler = async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') { sendJson(res, 405, { ok: false, message: 'method not allowed' }); return }
    if (!guard(req, res)) return
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1')
      const assetId = String(url.searchParams.get('assetId') || '')
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(assetId)) throw new Error('invalid assetId')
      const lib = await readLibrary()
      const asset = lib.assets.find((a) => a.id === assetId)
      if (!asset || !asset.storedFile || !/^[A-Za-z0-9_.-]+$/.test(asset.storedFile) || asset.storedFile.includes('..')) {
        sendJson(res, 404, { ok: false, message: 'not found' })
        return
      }
      const filePath = join(FILES_DIR, asset.storedFile)
      let st
      try { st = await stat(filePath) } catch { sendJson(res, 404, { ok: false, message: 'not found' }); return }
      const size = st.size
      const type = asset.mime || mimeOf(asset.filename)
      const headers = {
        'content-type': type,
        'accept-ranges': 'bytes',
        'cache-control': 'private, max-age=0, must-revalidate',
        'content-disposition': "inline; filename*=UTF-8''" + encodeURIComponent(asset.filename || 'asset'),
      }
      if (size === 0) { res.writeHead(200, { ...headers, 'content-length': 0 }); res.end(); return }
      let start = 0
      let end = size - 1
      let status = 200
      const range = req.headers.range
      if (typeof range === 'string' && range.startsWith('bytes=')) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range.split(',')[0].trim())
        if (match) {
          if (match[1] === '' && match[2] !== '') {
            const suffix = Number(match[2])
            if (suffix > 0) { start = Math.max(0, size - suffix); status = 206 }
          } else if (match[1] !== '') {
            start = Number(match[1])
            end = match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1)
            status = 206
          }
          if (status === 206 && (start > end || start >= size || !Number.isFinite(start) || !Number.isFinite(end))) {
            res.writeHead(416, { 'content-range': 'bytes */' + size }); res.end(); return
          }
        }
      }
      if (status === 206) {
        headers['content-range'] = 'bytes ' + start + '-' + end + '/' + size
        headers['content-length'] = end - start + 1
      } else {
        headers['content-length'] = size
      }
      res.writeHead(status, headers)
      if (req.method === 'HEAD') { res.end(); return }
      const stream = createReadStream(filePath, { start, end })
      stream.on('error', () => { try { res.destroy() } catch {} })
      stream.pipe(res)
    } catch (error) {
      sendJson(res, 400, { ok: false, message: error.message || String(error) })
    }
  }

  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE_BASE + '/library', handler: libraryHandler }), 'ai-creation-studio: library route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE_BASE + '/action', handler: actionHandler }), 'ai-creation-studio: action route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE_BASE + '/boards', handler: boardsHandler }), 'ai-creation-studio: boards route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE_BASE + '/upload', handler: uploadHandler }), 'ai-creation-studio: upload route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: ROUTE_BASE + '/media', handler: mediaHandler }), 'ai-creation-studio: media route')

  /* ----------------------------- agent tool ----------------------------- */
  const tool = {
    name: 'ai_creation_asset',
    description: 'Register and browse assets in the user\'s "AI 创作工作台" panel (DSH right sidebar). Assets are organised as project -> (母版 masters | 任务 task) -> asset, with asset kinds text / image / audio / video. Use action=add to register a local file (copied into the panel\'s managed library, original path kept), action=add_text to save text content (lyrics, storyboard, prompt), action=list to browse assets/tasks, action=update to change an asset\'s title/status (pending | approved | rejected)/tags/note/project/task, action=task_update to set a task\'s social publish links (微信公众号 / 微信视频号 / 小红书 / 汽水音乐 / 抖音) or note. Projects and tasks are created on demand by name when adding. Masters (母版) are assets every task references, e.g. character sheets or the storefront background master: register them with master=true (or task="母版"). Task-specific material goes under a task name such as "这次的歌曲拍摄". Example: project="福宝和福莱", master=true for the common background, task="这次的歌曲拍摄" for the shot clips.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['add', 'add_text', 'list', 'update', 'task_update'], description: 'add: register a local file by path. add_text: save a text asset (lyrics, storyboard, prompt). list: query assets and tasks. update: modify an existing asset. task_update: set a task\'s publishLinks/note.' },
        project: { type: 'string', description: 'Project name or id. For add/add_text a missing project name is created. For list: filter by project; if omitted uses the first project (no default project is auto-created).' },
        task: { type: 'string', description: 'Task name or id inside the project. For add/add_text a missing task name is created; if omitted uses the first task, and a project with no tasks requires a task name or master=true (no default task is auto-created). For list: filter by task name; pass 母版 (or master=true) to list only project-level master assets. For task_update: the task to update. Default: the project\'s first task.' },
        master: { type: 'boolean', description: 'true puts the asset (or moves an updated asset) into 母版 (project-level masters shared by all tasks), e.g. a background master or character sheet.' },
        path: { type: 'string', description: 'Absolute path of the local file to register (action=add).' },
        kind: { type: 'string', enum: ['text', 'image', 'audio', 'video'], description: 'Asset kind; inferred from the extension when omitted.' },
        title: { type: 'string', description: 'Asset title (defaults to the filename for add, 未命名文本 for add_text).' },
        text: { type: 'string', description: 'Text body (action=add_text, or action=update on a text asset).' },
        status: { type: 'string', enum: ['pending', 'approved', 'rejected'], description: 'pending=待确认, approved=已选用, rejected=已废弃.' },
        tags: { type: 'array', items: { type: 'string' }, description: 'Free-form tags.' },
        note: { type: 'string', description: 'Free-form note.' },
        id: { type: 'string', description: 'Asset id to update (action=update).' },
        publishLinks: { type: 'object', description: 'For task_update: publish links by platform. Keys: wechat_mp (微信公众号), wechat_channels (微信视频号), xiaohongshu (小红书), qishui (汽水音乐), douyin (抖音). Only supplied keys change.', properties: { wechat_mp: { type: 'string' }, wechat_channels: { type: 'string' }, xiaohongshu: { type: 'string' }, qishui: { type: 'string' }, douyin: { type: 'string' } }, additionalProperties: false },
        query: { type: 'string', description: 'Case-insensitive search across title/filename/tags/note/text (action=list).' },
        limit: { type: 'number', description: 'Maximum assets returned by list (default 100, max 500).' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    async execute(args, exec) {
      const a = args && typeof args === 'object' ? args : {}
      const action = String(a.action || '')
      const sessionId = cleanText(String((exec && (exec.sessionId || (exec.agent && exec.agent.id))) || ''), LIMITS.sessionId)
      if (action === 'add') {
        if (!a.path) throw new Error('ai_creation_asset add requires path')
        const out = await withLock(async () => {
          const lib = await readLibrary()
          const project = ensureProject(lib, a.project)
          const shared = a.master === true || a.shared === true || (a.task !== undefined && isSharedRef(a.task))
          const task = shared ? null : ensureTask(lib, project, a.task)
          const asset = await addFileAsset(lib, project, task, { path: a.path, kind: a.kind, title: a.title, status: a.status, tags: a.tags, note: a.note, source: 'tool', sessionId })
          await writeLibrary(lib)
          return { asset: toolAsset(lib, asset) }
        })
        return { ok: true, action, ...out }
      }
      if (action === 'add_text') {
        if (typeof a.text !== 'string' || a.text.trim() === '') throw new Error('ai_creation_asset add_text requires non-empty text')
        const out = await withLock(async () => {
          const lib = await readLibrary()
          const project = ensureProject(lib, a.project)
          const shared = a.master === true || a.shared === true || (a.task !== undefined && isSharedRef(a.task))
          const task = shared ? null : ensureTask(lib, project, a.task)
          const asset = await createScriptAsset(lib, project, task, { title: a.title, text: a.text, status: a.status, tags: a.tags, note: a.note, source: 'tool', sessionId })
          await writeLibrary(lib)
          return { asset: toolAsset(lib, asset) }
        })
        return { ok: true, action, ...out }
      }
  if (action === 'list') {
    const lib = await readLibrary()
        let list = lib.assets
        if (a.project) { const project = findProject(lib, a.project); list = project ? list.filter((x) => x.projectId === project.id) : [] }
        if (a.master === true || a.shared === true || (a.task !== undefined && isSharedRef(a.task))) {
          list = list.filter((x) => x.taskId === '')
        } else if (a.task) {
          const key = cleanRef(a.task)
          const taskIds = new Set(lib.tasks.filter((n) => n.id === key || n.name === key).map((n) => n.id))
          list = list.filter((x) => taskIds.has(x.taskId))
        }
        if (a.kind) list = list.filter((x) => x.kind === a.kind)
        if (a.status) list = list.filter((x) => x.status === a.status)
        const q = cleanRef(a.query).toLowerCase()
        if (q !== '') {
          list = list.filter((x) => [x.title, x.filename, x.note, (x.tags || []).join(' '), x.text ? String(x.text).slice(0, 20000) : '']
            .some((value) => String(value || '').toLowerCase().includes(q)))
        }
        list = list.slice().sort((x, y) => String(y.updatedAt || y.createdAt || '').localeCompare(String(x.updatedAt || x.createdAt || '')))
        const limit = Math.min(Math.max(Number(a.limit) || 100, 1), 500)
        return {
          ok: true, action, total: list.length,
          projects: lib.projects.map((p) => ({
            id: p.id, name: p.name, coverAssetId: p.coverAssetId || '',
            tasks: tasksOf(lib, p.id).map((n) => toolTask(lib, n)),
          })),
          assets: list.slice(0, limit).map((x) => toolAsset(lib, x)),
        }
      }
      if (action === 'update') {
        if (!a.id) throw new Error('ai_creation_asset update requires id')
        const out = await withLock(async () => {
          const lib = await readLibrary()
          const asset = lib.assets.find((x) => x.id === a.id)
          if (!asset) throw new Error('asset not found: ' + a.id)
          const patch = {}
          for (const key of ['title', 'status', 'tags', 'note', 'text']) if (a[key] !== undefined) patch[key] = a[key]
          if (a.project !== undefined) patch.project = a.project
          if (a.master === true || a.shared === true) patch.shared = true
          if (a.task !== undefined) patch.task = a.task
          patchAsset(lib, asset, patch)
          pruneCovers(lib)
          await writeLibrary(lib)
          return { asset: toolAsset(lib, asset) }
        })
        return { ok: true, action, ...out }
      }
      if (action === 'task_update') {
        const out = await withLock(async () => {
          const lib = await readLibrary()
          const project = findProject(lib, a.project)
          if (!project) throw new Error('project not found: ' + (a.project || ''))
          const task = findTask(lib, project.id, a.task)
          if (!task) throw new Error('task not found: ' + (a.task || ''))
          if (a.note !== undefined) task.note = cleanText(a.note, LIMITS.note)
          if (a.publishLinks !== undefined) task.publishLinks = normalizeLinks({ ...task.publishLinks, ...(a.publishLinks || {}) })
          task.updatedAt = nowIso()
          await writeLibrary(lib)
          return { task: toolTask(lib, task) }
        })
        return { ok: true, action, ...out }
      }
      throw new Error('unknown action: ' + action + ' (use add | add_text | list | update | task_update)')
    },
  }
  try {
    ctx.effect(() => ctx.tools.register(tool), 'ai-creation-studio: agent tool')
  } catch (error) {
    ctx.logger?.warn?.('ai-creation-studio: tool registration failed: ' + (error && error.message ? error.message : String(error)))
  }

  const boardTool = {
    name: 'ai_creation_board',
    description: 'Read and draw on the per-task whiteboards (画板) of the user\'s "AI 创作工作台" panel (DSH right sidebar). A task can have several boards (e.g. 人物结构 / 镜头走位). Canvas is 1600×1000 logical px. Element schema: stroke {type:"stroke", points:[[x,y],...], color, width}; line or arrow {type:"line"|"arrow", x1,y1,x2,y2, color, width}; rect or ellipse {type:"rect"|"ellipse", x,y,w,h, color, fill?, width}; text {type:"text", x,y,text, color, size}; image {type:"image", assetId, x,y,w,h} (assetId must be an image asset of the same project, e.g. a master character sheet or a task keyframe). Colors are CSS colors; coordinates are top-left origin. Actions: list (boards of a project/task), get (one board with elements plus resolved image asset info), create (new empty board on a task), add (append elements), update (replace elements and/or rename), delete. Use this to read what the user drew and to sketch shot plans/annotations for the user to confirm.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list', 'get', 'create', 'add', 'update', 'delete'] },
        project: { type: 'string', description: 'Project name or id (list / create).' },
        task: { type: 'string', description: 'Task name or id inside the project (list / create).' },
        boardId: { type: 'string', description: 'Board id (get / add / update / delete).' },
        title: { type: 'string', description: 'Board title (create / update).' },
        elements: { type: 'array', items: { type: 'object' }, description: 'Elements to append (add) or replace with (update). See the tool description for the element schema.' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    async execute(args) {
      const a = args && typeof args === 'object' ? args : {}
      const action = String(a.action || '')
      if (action === 'list') {
        const lib = await readLibrary()
        const store = await readBoards()
        const taskIds = new Set(lib.tasks.map((n) => n.id))
        const project = a.project ? findProject(lib, a.project) : null
        let task = null
        if (a.task) task = project ? findTask(lib, project.id, a.task) : (lib.tasks.find((n) => n.id === a.task || n.name === a.task) || null)
        const boards = store.boards
          .filter((b) => taskIds.has(b.taskId))
          .filter((b) => (project ? b.projectId === project.id : true))
          .filter((b) => (task ? b.taskId === task.id : true))
          .map((b) => ({ ...boardMeta(b), project: assetProjectName(lib, { projectId: b.projectId }), task: assetNodeName(lib, { taskId: b.taskId }) }))
        return { ok: true, action, total: boards.length, boards }
      }
      if (action === 'get') {
        if (!a.boardId) throw new Error('ai_creation_board get requires boardId')
        const lib = await readLibrary()
        const store = await readBoards()
        const board = store.boards.find((b) => b.id === String(a.boardId))
        if (!board) throw new Error('画板不存在')
        return { ok: true, action, board: boardWithAssets(board, lib) }
      }
      if (action === 'create') {
        const lib = await readLibrary()
        const project = findProject(lib, a.project)
        if (!project) throw new Error('项目不存在')
        const task = findTask(lib, project.id, a.task === undefined ? '' : a.task)
        if (!task) throw new Error('任务不存在')
        const out = await withLock(() => applyBoardAction({ action: 'create', projectId: project.id, taskId: task.id, title: a.title }))
        return { ok: true, action, ...out.result }
      }
      if (action === 'add' || action === 'update' || action === 'delete') {
        if (!a.boardId) throw new Error('ai_creation_board ' + action + ' requires boardId')
        const body = { action, boardId: a.boardId, title: a.title }
        if (action !== 'delete') body.elements = a.elements
        const out = await withLock(() => applyBoardAction(body))
        return { ok: true, action, ...out.result }
      }
      throw new Error('unknown action: ' + action + ' (use list | get | create | add | update | delete)')
    },
  }
  try {
    ctx.effect(() => ctx.tools.register(boardTool), 'ai-creation-studio: board tool')
  } catch (error) {
    ctx.logger?.warn?.('ai-creation-studio: board tool registration failed: ' + (error && error.message ? error.message : String(error)))
  }
}
