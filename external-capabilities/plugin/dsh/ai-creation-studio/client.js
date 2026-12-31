/**
 * Client half of the AI Creation Studio panel (ai-creation-studio).
 *
 * One tab in the right sidebar: project -> task -> asset (image | script | audio | video).
 * All data comes from /plugins/ai-creation-studio/* registered by the host half.
 */
window.__ModuleLoader__.load({
  id: '@lyra_wang/dsh-ai-creation-studio',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const PKG = '@lyra_wang/dsh-ai-creation-studio'
    const KIND = 'ai-creation-studio'
    const NS = 'videoAssets'
    const ROOT = 'dsh-ai-creation-studio'
    const API = '/plugins/ai-creation-studio'
    const MEDIA = API + '/media?assetId='
    const KINDS = ['text', 'image', 'audio', 'video']
    const STATUSES = ['pending', 'approved', 'rejected']
    const PLATFORMS = ['wechat_mp', 'wechat_channels', 'xiaohongshu', 'qishui', 'douyin']

    /* --------------------------------- copy --------------------------------- */

    const ZH = {
      'tab.title': 'AI 创作',
      'tab.description': 'AI 创作工作台：文本、图片、音频、视频',
      'guide.title': 'AI 创作工作台',
      'guide.description': '按项目、母版与任务收集 AI 创作工作台中的文本、图片、音频、视频',
      'panel.title': 'AI 创作工作台',
      'panel.refresh': '刷新',
      'panel.export': '导出项目清单',
      'project.label': '项目',
      'project.new': '＋ 项目',
      'project.rename': '重命名',
      'project.delete': '删除项目',
      'project.namePlaceholder': '项目名称，比如：福宝和福莱的定妆照',
      'project.confirm': '确定',
      'project.cancel': '取消',
      'project.nameRequired': '请输入项目名称',
      'project.meta': '{tasks} 个任务 · {assets} 个素材',
      'project.switch': '切换项目',
      'project.selectHint': '点击一个项目卡片，进入项目查看母版与任务',
      'project.newHint': '还没有项目，点「＋ 项目」新建一个',
      'task.label': '任务',
      'task.new': '＋ 任务',
      'task.rename': '改名',
      'task.delete': '删除',
      'task.back': '← 返回项目',
      'task.namePlaceholder': '任务名称，比如：这次的歌曲拍摄',
      'task.nameRequired': '请输入任务名称',
      'task.meta': '{n} 个素材',
      'task.selectHint': '点击一个任务卡片，查看它的素材',
      'task.shared': '母版',
      'task.sharedOption': '母版（整个项目通用）',
      'cover.set': '设置封面',
      'cover.change': '更换封面',
      'cover.titleProject': '设置项目封面 · {name}',
      'cover.titleTask': '设置任务封面 · {name}',
      'cover.hint': '从已有图片素材里选一张作为封面',
      'cover.clear': '清除封面',
      'cover.close': '关闭',
      'cover.noneShort': '暂无封面',
      'cover.none': '还没有可选的图片素材，先添加图片再来设置封面。',
      'notice.coverSaved': '封面已保存',
      'notice.coverCleared': '封面已清除',
      'zone.draft': '草稿',
      'zone.final': '定稿',
      'zone.emptyDraft': '草稿区还没有素材',
      'zone.emptyFinal': '定稿区还没有素材',
      'detail.stageLabel': '分区',
      'error.selectTask': '请先点击一个任务卡片，再添加素材',
      'empty.selectTask': '点击任务卡片进入任务页',
      'empty.noTask': '这个项目还没有任务，点「＋ 任务」新建一个',
      'kind.all': '全部',
      'kind.image': '图片',
      'kind.text': '文本',
      'kind.audio': '音频',
      'kind.video': '视频',
      'status.all': '全部状态',
      'status.pending': '待确认',
      'status.approved': '已选用',
      'status.rejected': '已废弃',
      'search.placeholder': '搜索标题 / 标签 / 备注 / 正文…',
      'add.files': '＋ 添加素材',
      'add.script': '＋ 新建文本',
      'add.dropHint': '拖入文本/图片/音频/视频（支持从对话里拖入）；拖卡片到输入框可引用',
      'add.importing': '正在导入拖入的媒体…',
      'add.uploading': '正在添加 {name}…',
      'empty.title': '这个任务还没有素材',
      'empty.titleShared': '母版里还没有素材',
      'empty.body': '点「添加素材」上传文本 / 图片 / 音频 / 视频，或点「新建文本」写歌词、分镜、提示词；AI 生成的素材也会自动登记到这里。',
      'empty.filtered': '没有符合筛选条件的素材',
      'empty.noProject': '还没有项目',
      'card.words': '{n} 字',
      'detail.title': '素材详情',
      'detail.titleLabel': '标题',
      'detail.statusLabel': '状态',
      'detail.tagsLabel': '标签（逗号分隔）',
      'detail.noteLabel': '备注',
      'detail.pathLabel': '原始路径',
      'detail.storedPath': '库内路径',
      'detail.projectLabel': '所属项目',
      'detail.nodeLabel': '所属任务',
      'detail.save': '保存',
      'detail.saving': '保存中…',
      'detail.saved': '已保存',
      'detail.delete': '删除素材',
      'detail.deleteConfirm': '再点一次确认删除',
      'detail.copyPath': '复制路径',
      'detail.copied': '已复制',
      'detail.close': '关闭',
      'detail.editScript': '编辑文本',
      'detail.noPreview': '这个文件类型暂不支持预览',
      'preview.detail': '详情',
      'error.audioPlay': '音频播放失败',
      'script.newTitle': '新建文本',
      'script.editTitle': '编辑文本',
      'script.titlePlaceholder': '文本标题：歌词 / 分镜 / 提示词…',
      'script.textPlaceholder': '在这里写文本内容…',
      'script.save': '保存文本',
      'script.saving': '保存中…',
      'script.cancel': '取消',
      'notice.uploaded': '已添加：{name}',
      'notice.scriptSaved': '文本已保存',
      'notice.saved': '已保存',
      'notice.deleted': '已删除',
      'notice.projectCreated': '项目已创建',
      'notice.nodeCreated': '任务已创建',
      'card.reference': '引用',
      'card.copy': '复制',
      'card.delete': '删除',
      'card.move': '移动',
      'card.moveToDraft': '移到草稿',
      'card.moveToFinal': '移到定稿',
      'notice.copiedImage': '已复制图片',
      'notice.copiedText': '已复制文本',
      'notice.copiedPath': '已复制文件路径',
      'notice.copiedImagePath': '已复制原图路径（浏览器不允许写入图片）',
      'notice.movedToDraft': '已移到草稿',
      'notice.movedToFinal': '已移到定稿',
      'confirm.deleteAsset': '删除素材「{name}」？此操作不可恢复',
      'error.copyFailed': '复制失败：{msg}',
      'detail.reference': '引用到对话框',
      'detail.referenced': '已引用到对话框',
      'error.noComposer': '当前没有可用的输入框（请打开对话视图后重试）',
      'error.pushComposer': '引用没能写入输入框',
      'notice.referenced': '已引用到对话框',
      'ref.label': '素材引用',
      'ref.path': '路径',
      'ref.project': '项目',
      'ref.task': '任务',
      'count.assets': '{n} 个素材',
      'error.network': '连不上素材库路由',
      'error.upload': '上传失败',
      'error.drop': '拖入的媒体导入失败：{msg}',
      'error.dropType': '只能拖入文本 / 图片 / 音频 / 视频',
      'error.dropUrl': '没有识别到可导入的文本 / 图片 / 音频 / 视频',
      'error.dismiss': '关闭',
      'error.tooLongText': '文本超过 30 万字符上限',
      'error.dropHint': '若从对话里拖入失败，可先保存到本地再拖入或选择文件',
      'confirm.unsaved': '有未保存的修改，确定关闭吗？',
      'foot.target': '添加到：{project} / {bucket}',
      'project.deleteBlocked': '项目里还有 {n} 个素材，清空后才能删除',
      'task.deleteBlocked': '任务里还有 {n} 个素材，清空后才能删除',
      'text.droppedTitle': '对话摘录',
      'notice.textDropped': '已把拖入的文本存为文本素材',
      'notice.linksSaved': '发布链接已保存',
      'task.links': '发布链接',
      'links.title': '发布链接 · {name}',
      'links.hint': '每个平台填一个发布后的链接；保存后会显示在任务栏下方，点一下即可打开。',
      'links.save': '保存链接',
      'links.saving': '保存中…',
      'links.close': '关闭',
      'links.failed': '保存失败',
      'platform.wechat_mp': '微信公众号',
      'platform.wechat_channels': '微信视频号',
      'platform.xiaohongshu': '小红书',
      'platform.qishui': '汽水音乐',
      'platform.douyin': '抖音',
      'body.add': '添加素材',
      'confirm.deleteProject': '删除项目「{name}」？',
     'confirm.deleteTask': '删除任务「{name}」？',
      'board.title': '画板',
      'board.new': '＋ 画板',
      'board.empty': '还没有画板，点「＋ 画板」新建一块（人物结构、拍摄走位都能画）',
      'board.meta': '{n} 个元素',
      'board.rename': '改名',
      'board.delete': '删除',
      'board.renamePrompt': '画板名称',
      'board.titlePlaceholder': '画板名称，比如：人物结构 / B镜头蹦跶走位',
      'board.confirmDelete': '删除画板「{name}」？',
      'board.confirmClear': '清空画板上的所有内容？',
      'board.close': '关闭',
      'board.saving': '保存中…',
      'board.saved': '已保存',
      'board.dirty': '未保存',
      'board.saveFailed': '保存失败：{msg}',
      'board.reload': '刷新画板',
      'board.export': '存为图片素材',
      'board.exporting': '正在生成图片…',
      'board.exported': '画板已存为图片素材（当前任务草稿区）',
      'board.exportFailed': '存为图片失败：{msg}',
      'board.tool.select': '选择',
      'board.tool.pen': '画笔',
      'board.tool.line': '直线',
      'board.tool.arrow': '箭头',
      'board.tool.rect': '矩形',
      'board.tool.ellipse': '椭圆',
      'board.tool.text': '文字',
      'board.tool.image': '图片',
      'board.undo': '撤销',
      'board.redo': '重做',
      'board.deleteSel': '删除所选',
      'board.clear': '清空',
      'board.width': '粗细',
      'board.imagePicker': '选一张项目里的图片',
      'board.imageEmpty': '这个项目还没有图片素材（母版或本任务图片）',
      'board.imageClose': '收起',
      'board.textPrompt': '输入要放到画板上的文字',
      'board.hint': '「选择」下可拖动元素、双击文字改字、拖图片右下角缩放，Delete 删除所选；Ctrl/⌘+Z 撤销。',
    }

    const EN = {
      'tab.title': 'AI Creation',
      'tab.description': 'AI Creation Studio: text, images, audio, video',
      'guide.title': 'AI Creation Studio',
      'guide.description': 'Collect text, images, audio and video of AI Creation Studio by project, masters and task',
      'panel.title': 'AI Creation Studio',
      'panel.refresh': 'Refresh',
      'panel.export': 'Export project list',
      'project.label': 'Project',
      'project.new': '+ Project',
      'project.rename': 'Rename',
      'project.delete': 'Delete project',
      'project.namePlaceholder': 'Project name, e.g. Fubao & Fulei character sheets',
      'project.confirm': 'OK',
      'project.cancel': 'Cancel',
      'project.nameRequired': 'Enter a project name',
      'project.meta': '{tasks} tasks · {assets} assets',
      'project.switch': 'All projects',
      'project.selectHint': 'Click a project card to open its masters and tasks',
      'project.newHint': 'No project yet; click "+ Project" to create one',
      'task.label': 'Task',
      'task.new': '+ Task',
      'task.rename': 'Rename',
      'task.delete': 'Delete',
      'task.back': '← Back to project',
      'task.namePlaceholder': 'Task name, e.g. this song shoot',
      'task.nameRequired': 'Enter a task name',
      'task.meta': '{n} assets',
      'task.selectHint': 'Click a task card to view its assets',
      'task.shared': 'Shared',
      'task.sharedOption': 'Shared across the project',
      'cover.set': 'Set cover',
      'cover.change': 'Change cover',
      'cover.titleProject': 'Project cover · {name}',
      'cover.titleTask': 'Task cover · {name}',
      'cover.hint': 'Pick one of the existing image assets as the cover',
      'cover.clear': 'Clear cover',
      'cover.close': 'Close',
      'cover.noneShort': 'No cover',
      'cover.none': 'No image assets yet. Add an image first, then pick a cover.',
      'notice.coverSaved': 'Cover saved',
      'notice.coverCleared': 'Cover cleared',
      'zone.draft': 'Drafts',
      'zone.final': 'Finals',
      'zone.emptyDraft': 'No drafts yet',
      'zone.emptyFinal': 'No finals yet',
      'detail.stageLabel': 'Zone',
      'error.selectTask': 'Select a task card first, then add assets',
      'empty.selectTask': 'Click a task card to open its page',
      'empty.noTask': 'No tasks in this project yet — click "+ Task" to create one',
      'kind.all': 'All',
      'kind.image': 'Image',
      'kind.text': 'Text',
      'kind.audio': 'Audio',
      'kind.video': 'Video',
      'status.all': 'All statuses',
      'status.pending': 'Pending',
      'status.approved': 'Selected',
      'status.rejected': 'Dropped',
      'search.placeholder': 'Search title / tags / note / text…',
      'add.files': '+ Add assets',
      'add.script': '+ New text',
      'add.dropHint': 'Drop text/image/audio/video (or from the chat); drag a card to the input to reference it',
      'add.importing': 'Importing dropped media…',
      'add.uploading': 'Adding {name}…',
      'empty.title': 'No assets in this task yet',
      'empty.titleShared': 'No masters yet',
      'empty.body': 'Click "Add assets" to upload text / image / audio / video, or "New text" to write lyrics, storyboard or prompts; assets generated by the AI are registered here too.',
      'empty.filtered': 'No assets match the filters',
      'empty.noProject': 'No project yet',
      'card.words': '{n} chars',
      'detail.title': 'Asset details',
      'detail.titleLabel': 'Title',
      'detail.statusLabel': 'Status',
      'detail.tagsLabel': 'Tags (comma separated)',
      'detail.noteLabel': 'Note',
      'detail.pathLabel': 'Original path',
      'detail.storedPath': 'Library path',
      'detail.projectLabel': 'Project',
      'detail.nodeLabel': 'Task',
      'detail.save': 'Save',
      'detail.saving': 'Saving…',
      'detail.saved': 'Saved',
      'detail.delete': 'Delete asset',
      'detail.deleteConfirm': 'Click again to confirm delete',
      'detail.copyPath': 'Copy path',
      'detail.copied': 'Copied',
      'detail.close': 'Close',
      'detail.editScript': 'Edit text',
      'detail.noPreview': 'Preview is not supported for this file type',
      'preview.detail': 'Details',
      'error.audioPlay': 'Audio playback failed',
      'script.newTitle': 'New text',
      'script.editTitle': 'Edit text',
      'script.titlePlaceholder': 'Text title: lyrics / storyboard / prompt…',
      'script.textPlaceholder': 'Write the text here…',
      'script.save': 'Save text',
      'script.saving': 'Saving…',
      'script.cancel': 'Cancel',
      'notice.uploaded': 'Added: {name}',
      'notice.scriptSaved': 'Text saved',
      'notice.saved': 'Saved',
      'notice.deleted': 'Deleted',
      'notice.projectCreated': 'Project created',
      'notice.nodeCreated': 'Task created',
      'card.reference': 'Reference',
      'card.copy': 'Copy',
      'card.delete': 'Delete',
      'card.move': 'Move',
      'card.moveToDraft': 'Move to draft',
      'card.moveToFinal': 'Move to final',
      'notice.copiedImage': 'Image copied',
      'notice.copiedText': 'Text copied',
      'notice.copiedPath': 'File path copied',
      'notice.copiedImagePath': 'Image path copied (the browser blocked writing the image)',
      'notice.movedToDraft': 'Moved to draft',
      'notice.movedToFinal': 'Moved to final',
      'confirm.deleteAsset': 'Delete asset "{name}"? This cannot be undone.',
      'error.copyFailed': 'Copy failed: {msg}',
      'detail.reference': 'Reference in chat',
      'detail.referenced': 'Referenced in chat',
      'error.noComposer': 'No composer is available here (open the chat view and retry)',
      'error.pushComposer': 'The reference could not be inserted into the composer',
      'notice.referenced': 'Referenced in chat',
      'ref.label': 'Asset reference',
      'ref.path': 'Path',
      'ref.project': 'Project',
      'ref.task': 'Task',
      'count.assets': '{n} assets',
      'error.network': 'Cannot reach the asset library route',
      'error.upload': 'Upload failed',
      'error.drop': 'Dropped media failed to import: {msg}',
      'error.dropType': 'Only text / image / audio / video can be dropped',
      'error.dropUrl': 'No importable text / image / audio / video was recognised',
      'error.dismiss': 'Dismiss',
      'error.tooLongText': 'Text exceeds the 300,000 character limit',
      'error.dropHint': 'If dropping from the chat fails, save locally and drop or pick the file instead',
      'confirm.unsaved': 'Discard unsaved changes?',
      'foot.target': 'Adding to: {project} / {bucket}',
      'project.deleteBlocked': 'Project still has {n} assets; clear them before deleting',
      'task.deleteBlocked': 'Task still has {n} assets; clear them before deleting',
      'text.droppedTitle': 'Chat excerpt',
      'notice.textDropped': 'Dropped text saved as a text asset',
      'notice.linksSaved': 'Publish links saved',
      'task.links': 'Links',
      'links.title': 'Publish links · {name}',
      'links.hint': 'One published link per platform; saved links appear under the task bar and open on click.',
      'links.save': 'Save links',
      'links.saving': 'Saving…',
      'links.close': 'Close',
      'links.failed': 'Save failed',
      'platform.wechat_mp': 'WeChat Official Account',
      'platform.wechat_channels': 'WeChat Channels',
      'platform.xiaohongshu': 'Xiaohongshu',
      'platform.qishui': 'Qishui Music',
      'platform.douyin': 'Douyin',
      'body.add': 'Add assets',
      'confirm.deleteProject': 'Delete project "{name}"? A project with assets cannot be deleted.',
     'confirm.deleteTask': 'Delete task "{name}"? A task with assets cannot be deleted.',
      'board.title': 'Board',
      'board.new': '+ Board',
      'board.empty': 'No board yet. Click "+ Board" to create one (character structure, shot blocking…).',
      'board.meta': '{n} elements',
      'board.rename': 'Rename',
      'board.delete': 'Delete',
      'board.renamePrompt': 'Board name',
      'board.titlePlaceholder': 'Board name, e.g. Character structure',
      'board.confirmDelete': 'Delete board "{name}"?',
      'board.confirmClear': 'Clear everything on this board?',
      'board.close': 'Close',
      'board.saving': 'Saving…',
      'board.saved': 'Saved',
      'board.dirty': 'Unsaved',
      'board.saveFailed': 'Save failed: {msg}',
      'board.reload': 'Reload board',
      'board.export': 'Save as image asset',
      'board.exporting': 'Rendering image…',
      'board.exported': 'Board saved as an image asset (draft zone of this task)',
      'board.exportFailed': 'Save as image failed: {msg}',
      'board.tool.select': 'Select',
      'board.tool.pen': 'Pen',
      'board.tool.line': 'Line',
      'board.tool.arrow': 'Arrow',
      'board.tool.rect': 'Rect',
      'board.tool.ellipse': 'Ellipse',
      'board.tool.text': 'Text',
      'board.tool.image': 'Image',
      'board.undo': 'Undo',
      'board.redo': 'Redo',
      'board.deleteSel': 'Delete',
      'board.clear': 'Clear',
      'board.width': 'Width',
      'board.imagePicker': 'Pick a project image',
      'board.imageEmpty': 'This project has no image assets yet (masters or this task).',
      'board.imageClose': 'Hide',
      'board.textPrompt': 'Text to place on the board',
      'board.hint': 'In Select: drag elements, double-click text to edit, drag an image corner to resize, Delete removes the selection; Ctrl/⌘+Z undoes.',
    }

    /* -------------------------------- helpers -------------------------------- */

    function translator(props) {
      return typeof props.t === 'function' ? props.t : (key) => (ZH[key] !== undefined ? ZH[key] : key)
    }
    function fill(t, key, vars) {
      let text = t(key)
      for (const name of Object.keys(vars || {})) text = text.split('{' + name + '}').join(String(vars[name]))
      return text
    }
    function fmtSize(bytes) {
      const n = Number(bytes) || 0
      if (n < 1024) return n + ' B'
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
      if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB'
      return (n / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
    }
    function fmtDuration(seconds) {
      const n = Number(seconds) || 0
      const total = Math.round(n)
      const m = Math.floor(total / 60)
      const s = total % 60
      if (m >= 60) { const hh = Math.floor(m / 60); return hh + ':' + String(m % 60).padStart(2, '0') + ':' + String(s).padStart(2, '0') }
      return m + ':' + String(s).padStart(2, '0')
    }
    const MIME_EXT = {
      'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif', 'image/bmp': '.bmp',
      'image/svg+xml': '.svg', 'image/avif': '.avif', 'image/tiff': '.tiff',
      'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/wave': '.wav', 'audio/mpeg': '.mp3', 'audio/mp4': '.m4a',
      'audio/x-m4a': '.m4a', 'audio/aac': '.aac', 'audio/flac': '.flac', 'audio/ogg': '.ogg', 'audio/opus': '.opus', 'audio/aiff': '.aiff',
      'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/x-m4v': '.m4v', 'video/webm': '.webm',
      'video/x-matroska': '.mkv', 'video/x-msvideo': '.avi', 'video/mpeg': '.mpg',
      'text/plain': '.txt', 'text/markdown': '.md',
    }
    function hasPayload(event) {
      const types = event.dataTransfer && event.dataTransfer.types
      if (!types) return false
      const list = Array.from(types)
      return list.includes('Files') || list.includes('text/uri-list') || list.includes('text/html') || list.includes('text/plain')
    }
    function isEditableTarget(event) {
      const target = event.target
      if (!target || !target.tagName) return false
      const tag = String(target.tagName).toUpperCase()
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable === true
    }
    function tasksOfLib(lib) { return lib && Array.isArray(lib.tasks) ? lib.tasks : [] }
    function normalizeLinks(value) {
      const out = {}
      for (const key of PLATFORMS) out[key] = value && typeof value[key] === 'string' ? value[key] : ''
      return out
    }
    /** Drags from the conversation may expose files, a URL list, an <img>/<audio>/<video> HTML fragment, or plain text. */
    function urlsFromTransfer(dt) {
      const urls = []
      const push = (value) => {
        const url = String(value || '').trim()
        if (url !== '' && !url.startsWith('data:') && !urls.includes(url)) urls.push(url)
      }
      try {
        const uriList = dt.getData('text/uri-list')
        for (const line of String(uriList || '').split('\n')) {
          const item = line.trim()
          if (item !== '' && !item.startsWith('#')) push(item)
        }
      } catch { /* ignore */ }
      try {
        const html = dt.getData('text/html')
        if (html) {
          const regex = /<(?:img|audio|video|source)[^>]+src\s*=\s*["']([^"']+)["']/gi
          let match
          while ((match = regex.exec(html)) !== null) push(match[1])
        }
      } catch { /* ignore */ }
      try {
        const plain = String(dt.getData('text/plain') || '').trim()
        if (/^(https?:|blob:)/i.test(plain) && !plain.includes('\n')) push(plain)
      } catch { /* ignore */ }
      return urls
    }
    async function fileFromUrl(url, notMediaMessage) {
      const response = await fetch(url)
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const contentType = String(response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
      const blob = await response.blob()
      const mime = contentType || String(blob.type || '').toLowerCase()
      if (!(mime.startsWith('image/') || mime.startsWith('audio/') || mime.startsWith('video/') || mime.startsWith('text/'))) throw new Error(notMediaMessage)
      let name = ''
      try { const parsed = new URL(url, window.location.href); name = decodeURIComponent(parsed.pathname.split('/').pop() || '') } catch { name = '' }
      if (!name || !/\.[A-Za-z0-9]{1,8}$/.test(name)) name = (name || '拖入素材') + (MIME_EXT[mime] || '')
      return new File([blob], name, { type: mime || 'application/octet-stream' })
    }
    /** The reference block inserted into the chat composer, or dragged as text onto it. */
    function referenceText(asset, lib, t) {
      const project = lib ? lib.projects.find((p) => p.id === asset.projectId) : null
      const task = asset.taskId && lib ? tasksOfLib(lib).find((n) => n.id === asset.taskId) : null
      const scope = [
        project ? t('ref.project') + '：' + project.name : '',
        task ? t('ref.task') + '：' + task.name : (asset.taskId === '' ? t('task.shared') : ''),
      ].filter(Boolean).join(' ｜ ')
      const head = '【' + t('ref.label') + ' · ' + t('kind.' + asset.kind) + '】' + (asset.title || asset.filename || '')
      if (asset.kind === 'text') return [head, scope, '', String(asset.text || '')].join('\n')
      const path = asset.originalPath || asset.storedPath || ''
      return [head, t('ref.path') + '：' + path, scope].filter(Boolean).join('\n')
    }

    /* --------------------------------- styles -------------------------------- */

    const CSS = [
      '.dsh-ai-creation-studio{position:relative;box-sizing:border-box;height:100%;min-height:0;display:flex;flex-direction:column;',
      '  color:var(--dsw-alias-label-primary,#e8e8ea);',
      '  font:13px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI",sans-serif}',
      '.dsh-ai-creation-studio *{box-sizing:border-box}',
      '.dsh-ai-creation-studio-head{flex:none;display:flex;align-items:center;gap:6px;padding:10px 12px 6px}',
      '.dsh-ai-creation-studio-title{flex:none;font-size:14px;font-weight:600}',
      '.dsh-ai-creation-studio-count{flex:1;min-width:0;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-ai-creation-studio-ghost{all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;height:24px;padding:0 8px;',
      '  border-radius:var(--dsw-radius-sm,8px);font-size:12px;color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap}',
      '.dsh-ai-creation-studio-ghost:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14);color:var(--dsw-alias-label-primary,#e8e8ea)}',
      '.dsh-ai-creation-studio-ghost[disabled]{opacity:.45;cursor:default}',
      '.dsh-ai-creation-studio-primary{all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;justify-content:center;height:26px;padding:0 10px;',
      '  border-radius:var(--dsw-radius-sm,8px);font-size:12px;background:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);color:#fff;white-space:nowrap}',
      '.dsh-ai-creation-studio-primary[disabled]{opacity:.45;cursor:default}',
      '.dsh-ai-creation-studio-bar{flex:none;display:flex;align-items:center;gap:4px;padding:4px 12px;flex-wrap:wrap}',
      '.dsh-ai-creation-studio-barLabel{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-ai-creation-studio-select{min-width:0;max-width:170px;height:26px;border-radius:var(--dsw-radius-sm,8px);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);',
      '  background:var(--dsw-alias-bg-layer-1,#1f1f22);color:inherit;font:inherit;font-size:12px;padding:0 6px;outline:0}',
      '.dsh-ai-creation-studio-tasks{flex:none;display:flex;align-items:center;gap:4px;padding:4px 12px;flex-wrap:wrap}',
      '.dsh-ai-creation-studio-nodeChip{all:unset;cursor:pointer;display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:999px;',
      '  border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);font-size:12px;color:var(--dsw-alias-label-secondary,#b9b9c0);max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-ai-creation-studio-nodeChip:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14)}',
      '.dsh-ai-creation-studio-nodeChip[data-active="true"]{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);color:var(--dsw-alias-label-primary,#e8e8ea);background:var(--dsw-alias-interactive-bg-hover,#ffffff14)}',
      '.dsh-ai-creation-studio-nodeAdd{border-style:dashed;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-ai-creation-studio-mini{all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;height:20px;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2);padding:0 5px}',
      '.dsh-ai-creation-studio-mini[disabled]{opacity:.4;cursor:default}',
      '.dsh-ai-creation-studio-linksRow{flex:none;display:flex;align-items:center;gap:4px;padding:2px 12px 6px;flex-wrap:wrap}',
      '.dsh-ai-creation-studio-linkChip{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:999px;font-size:11px;text-decoration:none;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-ai-creation-studio-linkChip:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14)}',
      '.dsh-ai-creation-studio-mini:hover{color:var(--dsw-alias-label-primary,#e8e8ea)}',
      '.dsh-ai-creation-studio-formRow{flex:none;display:flex;align-items:center;gap:4px;padding:2px 12px 6px}',
      '.dsh-ai-creation-studio-input{box-sizing:border-box;flex:1;min-width:0;height:26px;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);border-radius:var(--dsw-radius-sm,8px);',
      '  background:transparent;color:inherit;font:inherit;font-size:12px;padding:0 8px;outline:0}',
      '.dsh-ai-creation-studio-input:focus,.dsh-ai-creation-studio-textarea:focus,.dsh-ai-creation-studio-search:focus{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-ai-creation-studio-textarea{box-sizing:border-box;width:100%;min-height:60px;resize:vertical;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);border-radius:var(--dsw-radius-sm,8px);',
      '  background:transparent;color:inherit;font:inherit;font-size:12px;padding:6px 8px;outline:0}',
      '.dsh-ai-creation-studio-tabs{flex:none;display:flex;align-items:center;gap:2px;padding:6px 12px 2px;flex-wrap:wrap}',
      '.dsh-ai-creation-studio-tab{all:unset;cursor:pointer;height:24px;padding:0 7px;border-radius:var(--dsw-radius-sm,8px);font-size:12px;color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap}',
      '.dsh-ai-creation-studio-tab:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14)}',
      '.dsh-ai-creation-studio-tab[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover,#ffffff14);color:var(--dsw-alias-label-primary,#e8e8ea);font-weight:600}',
      '.dsh-ai-creation-studio-filters{flex:none;display:flex;align-items:center;gap:4px;padding:4px 12px 8px}',
      '.dsh-ai-creation-studio-search{box-sizing:border-box;flex:1;min-width:0;height:26px;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);border-radius:var(--dsw-radius-sm,8px);',
      '  background:transparent;color:inherit;font:inherit;font-size:12px;padding:0 8px;outline:0}',
      '.dsh-ai-creation-studio-search::placeholder{color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-ai-creation-studio-filters .dsh-ai-creation-studio-select{max-width:96px}',
      '.dsh-ai-creation-studio-body{flex:1;min-height:0;overflow:auto;padding:0 12px 10px;overscroll-behavior:contain}',
      '.dsh-ai-creation-studio-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px}',
      '.dsh-ai-creation-studio-card{all:unset;cursor:pointer;box-sizing:border-box;display:flex;flex-direction:column;gap:4px;min-width:0;padding:0 0 6px;',
      '  border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1,#1f1f22);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);overflow:hidden}',
      '.dsh-ai-creation-studio-card:hover{border-color:var(--dsw-alias-border-l1,#ffffff33)}',
      '.dsh-ai-creation-studio-card[data-active="true"]{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);box-shadow:0 0 0 1px var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-ai-creation-studio-strip{flex:none;display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;padding:2px 12px 6px;scrollbar-width:thin}',
      '.dsh-ai-creation-studio-stripCard{flex:0 0 100px}',
      '.dsh-ai-creation-studio-stripEmpty{flex:none;padding:2px 12px 8px;font-size:11.5px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-ai-creation-studio-coverEmpty{font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-ai-creation-studio-sectionHead{flex:none;display:flex;align-items:center;gap:6px;padding:8px 12px 4px}',
      '.dsh-ai-creation-studio-sectionTitle{flex:none;font-size:12px;font-weight:600}',
      '.dsh-ai-creation-studio-sectionHint{flex:1;min-width:0;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-ai-creation-studio-projectHead{flex:none;display:flex;align-items:center;gap:8px;padding:2px 12px 4px}',
      '.dsh-ai-creation-studio-projectCover{flex:none;width:40px;height:40px;border-radius:8px;overflow:hidden;background:var(--dsw-alias-bg-layer-2,#26262a);display:flex;align-items:center;justify-content:center}',
      '.dsh-ai-creation-studio-projectCover img{width:100%;height:100%;object-fit:cover;display:block}',
      '.dsh-ai-creation-studio-projectName{flex:1;min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-ai-creation-studio-masterStrip{flex:none;display:flex;gap:6px;overflow-x:auto;padding:0 12px 6px;scrollbar-width:thin}',
      '.dsh-ai-creation-studio-masterThumbBtn{all:unset;cursor:pointer;box-sizing:border-box;position:relative;width:72px;height:72px;border-radius:8px;overflow:hidden;background:var(--dsw-alias-bg-layer-2,#26262a);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);display:flex;align-items:center;justify-content:center}',
      '.dsh-ai-creation-studio-masterThumbBtn:hover{border-color:var(--dsw-alias-border-l1,#ffffff33)}',
      '.dsh-ai-creation-studio-masterThumbBtn img,.dsh-ai-creation-studio-masterThumbBtn video{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}',
      '.dsh-ai-creation-studio-masterCard{all:unset;cursor:pointer;flex:0 0 72px;display:flex;flex-direction:column;gap:2px;min-width:0}',
      '.dsh-ai-creation-studio-masterThumb{width:72px;height:72px;border-radius:8px;overflow:hidden;background:var(--dsw-alias-bg-layer-2,#26262a);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);display:flex;align-items:center;justify-content:center}',
      '.dsh-ai-creation-studio-masterThumb img,.dsh-ai-creation-studio-masterThumb video{width:100%;height:100%;object-fit:contain;display:block}',
      '.dsh-ai-creation-studio-masterName{font-size:10px;line-height:1.3;color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-ai-creation-studio-masterNameBtn{all:unset;cursor:pointer;box-sizing:border-box;display:block;width:100%;font-size:10px;line-height:1.3;color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}',
      '.dsh-ai-creation-studio-zoneHead{display:flex;align-items:center;gap:6px;padding:6px 0 4px;font-size:12px;font-weight:600}',
      '.dsh-ai-creation-studio-zoneCount{font-weight:400;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-ai-creation-studio-zoneEmpty{font-size:11.5px;color:var(--dsw-alias-label-tertiary,#9a9aa2);padding:2px 0 8px;line-height:1.6}',
      '.dsh-ai-creation-studio-coverGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;max-height:320px;overflow:auto;padding:2px}',
      '.dsh-ai-creation-studio-coverChoice{all:unset;cursor:pointer;display:flex;flex-direction:column;border-radius:10px;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);background:var(--dsw-alias-bg-layer-1,#1f1f22);overflow:hidden;min-width:0}',
      '.dsh-ai-creation-studio-coverChoice:hover{border-color:var(--dsw-alias-border-l1,#ffffff33)}',
      '.dsh-ai-creation-studio-coverChoice[data-active="true"]{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);box-shadow:0 0 0 1px var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-ai-creation-studio-coverChoice[disabled]{opacity:.6}',
      '.dsh-ai-creation-studio-coverChoiceThumb{width:100%;aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-layer-2,#26262a);overflow:hidden}',
      '.dsh-ai-creation-studio-coverChoiceThumb img{width:100%;height:100%;object-fit:contain;display:block}',
      '.dsh-ai-creation-studio-coverChoiceTitle{padding:4px 6px 6px;font-size:11px;line-height:1.3;color:var(--dsw-alias-label-primary,#e8e8ea);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-ai-creation-studio-thumb{position:relative;width:100%;aspect-ratio:4/5;display:flex;align-items:center;justify-content:center;',
      '  background:var(--dsw-alias-bg-layer-2,#26262a);overflow:hidden}',
      '.dsh-ai-creation-studio-thumbImg,.dsh-ai-creation-studio-thumbVideo{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}',
      '.dsh-ai-creation-studio-glyph{font-size:26px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-ai-creation-studio-scriptSnippet{padding:8px;font-size:10.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:pre-wrap;word-break:break-word;',
      '  display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;width:100%}',
      '.dsh-ai-creation-studio-cardTitle{padding:0 7px;font-size:12px;line-height:1.4;color:var(--dsw-alias-label-primary,#e8e8ea);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-ai-creation-studio-cardMeta{padding:0 7px;font-size:10.5px;color:var(--dsw-alias-label-tertiary,#9a9aa2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:15px}',
      '.dsh-ai-creation-studio-cardActions{display:flex;gap:4px;margin:2px 7px 0}',
      '.dsh-ai-creation-studio-cardAct{all:unset;cursor:pointer;box-sizing:border-box;flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;height:24px;padding:0 2px;border-radius:var(--dsw-radius-sm,8px);font-size:11px;line-height:1;white-space:nowrap;border:0.5px solid var(--dsw-alias-border-l1,#ffffff33);color:var(--dsw-alias-label-secondary,#b9b9c0)}',
      '.dsh-ai-creation-studio-cardAct:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14)}',
      '.dsh-ai-creation-studio-cardActPrimary{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-ai-creation-studio-cardActDanger{border-color:rgba(245,108,108,.65);color:var(--dsw-alias-state-error-primary,#f56c6c)}',
      '.dsh-ai-creation-studio-thumbBtn{all:unset;cursor:pointer;position:relative;box-sizing:border-box;width:100%;aspect-ratio:4/5;display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-layer-2,#26262a);overflow:hidden}',
      '.dsh-ai-creation-studio-cardTitleBtn{all:unset;cursor:pointer;box-sizing:border-box;display:block;width:100%;padding:0 7px;font-size:12px;line-height:1.4;color:var(--dsw-alias-label-primary,#e8e8ea);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}',
      '.dsh-ai-creation-studio-audioProg{position:absolute;left:0;right:0;bottom:0;height:3px;background:#ffffff26;pointer-events:none}',
      '.dsh-ai-creation-studio-audioProgBar{display:block;height:100%;background:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);transition:width .2s linear}',
      '.dsh-ai-creation-studio-glyphPlaying{color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-ai-creation-studio-empty{padding:30px 12px;text-align:center;color:var(--dsw-alias-label-tertiary,#9a9aa2);font-size:12px;line-height:1.7}',
      '.dsh-ai-creation-studio-emptyTitle{display:block;font-size:13px;color:var(--dsw-alias-label-secondary,#b9b9c0);margin-bottom:6px}',
      '.dsh-ai-creation-studio-err{flex:none;display:flex;align-items:flex-start;justify-content:space-between;gap:6px;margin:4px 12px;padding:6px 8px;border-radius:var(--dsw-radius-sm,8px);border:0.5px solid var(--dsw-alias-state-error-primary,#f56c6c);color:var(--dsw-alias-state-error-primary,#f56c6c);font-size:11.5px;word-break:break-word}',
      '.dsh-ai-creation-studio-err>span{flex:1;min-width:0}',
      '.dsh-ai-creation-studio-errX{all:unset;cursor:pointer;flex:none;font-size:11px;color:inherit;text-decoration:underline;white-space:nowrap}',
      '.dsh-ai-creation-studio-notice{flex:none;margin:0 12px 4px;font-size:11.5px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-ai-creation-studio-foot{flex:none;display:flex;align-items:center;gap:6px;padding:8px 48px 10px 12px;border-top:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);flex-wrap:wrap}',
      '.dsh-ai-creation-studio-footHint{flex:1 1 100%;font-size:10.5px;color:var(--dsw-alias-label-tertiary,#9a9aa2);word-break:break-word}',
      '.dsh-ai-creation-studio-drop{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;',
      '  background:var(--dsw-alias-bg-layer-1,#1f1f22);opacity:.94;color:var(--dsw-alias-label-primary,#e8e8ea);font-size:13px;border:1px dashed var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);border-radius:var(--dsw-radius-md,12px);pointer-events:none}',
      '.dsh-ai-creation-studio-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:#00000080}',
      '.dsh-ai-creation-studio-lightbox{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px;background:#000000d9}',
      '.dsh-ai-creation-studio-lightboxHead{display:flex;align-items:center;gap:8px;width:min(760px,96vw)}',
      '.dsh-ai-creation-studio-lightboxTitle{flex:1;min-width:0;font-size:12.5px;color:#e8e8ea;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-ai-creation-studio-lightboxHead .dsh-ai-creation-studio-ghost{color:#e8e8ea;background:#ffffff14}',
      '.dsh-ai-creation-studio-lightboxMedia{display:flex;align-items:center;justify-content:center;max-width:96vw}',
      '.dsh-ai-creation-studio-lightboxImg{max-width:96vw;max-height:82vh;object-fit:contain;border-radius:8px;display:block}',
      '.dsh-ai-creation-studio-lightboxVideo{max-width:96vw;max-height:82vh;border-radius:8px;display:block}',
      '.dsh-ai-creation-studio-modal{box-sizing:border-box;width:min(520px,94vw);max-height:88vh;overflow:auto;display:flex;flex-direction:column;gap:8px;',
      '  padding:14px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2,#26262b);color:var(--dsw-alias-label-primary,#e8e8ea);',
      '  border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);font-size:12.5px;line-height:1.5;box-shadow:0 12px 40px #00000059}',
      '.dsh-ai-creation-studio-modalHead{display:flex;align-items:center;gap:8px}',
      '.dsh-ai-creation-studio-modalTitle{flex:1;min-width:0;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-ai-creation-studio-preview{display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-layer-1,#1f1f22);border-radius:var(--dsw-radius-sm,8px);overflow:hidden;max-height:320px}',
      '.dsh-ai-creation-studio-previewImg{max-width:100%;max-height:320px;object-fit:contain;display:block}',
      '.dsh-ai-creation-studio-previewVideo{max-width:100%;max-height:320px;display:block}',
      '.dsh-ai-creation-studio-previewAudio{width:100%;padding:8px}',
      '.dsh-ai-creation-studio-previewText{margin:0;padding:10px;width:100%;max-height:260px;overflow:auto;white-space:pre-wrap;word-break:break-word;',
      '  font:12px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-secondary,#b9b9c0)}',
      '.dsh-ai-creation-studio-field{display:flex;flex-direction:column;gap:3px}',
      '.dsh-ai-creation-studio-fieldRow{display:flex;gap:8px;flex-wrap:wrap}',
      '.dsh-ai-creation-studio-fieldRow .dsh-ai-creation-studio-field{flex:1;min-width:120px}',
      '.dsh-ai-creation-studio-label{font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-ai-creation-studio-statusGroup{display:flex;gap:4px;flex-wrap:wrap}',
      '.dsh-ai-creation-studio-statusBtn{all:unset;cursor:pointer;height:24px;padding:0 9px;border-radius:999px;font-size:12px;',
      '  border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);color:var(--dsw-alias-label-secondary,#b9b9c0)}',
      '.dsh-ai-creation-studio-statusBtn[data-active="true"]{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);background:var(--dsw-alias-interactive-bg-hover,#ffffff14)}',
      '.dsh-ai-creation-studio-modal .dsh-ai-creation-studio-select{max-width:100%;width:100%}',
      '.dsh-ai-creation-studio-pathRow{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '.dsh-ai-creation-studio-pathText{flex:1;min-width:0;font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-tertiary,#9a9aa2);word-break:break-all}',
      '.dsh-ai-creation-studio-modalActions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:2px}',
      '.dsh-ai-creation-studio-ref{all:unset;cursor:pointer;display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:var(--dsw-radius-sm,8px);',
      '  border:0.5px solid var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);font-size:12px;white-space:nowrap}',
      '.dsh-ai-creation-studio-ref:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14)}',
      '.dsh-ai-creation-studio-danger{all:unset;cursor:pointer;height:24px;padding:0 8px;border-radius:var(--dsw-radius-sm,8px);font-size:12px;color:var(--dsw-alias-state-error-primary,#f56c6c)}',
      '.dsh-ai-creation-studio-danger:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14)}',
      '.dsh-ai-creation-studio-saved{font-size:11.5px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-ai-creation-studio-boardZone{flex:none;margin:0 0 6px}',
      '.dsh-ai-creation-studio-boardList{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 6px}',
      '.dsh-ai-creation-studio-boardCard{display:inline-flex;align-items:center;gap:2px;max-width:100%;padding:2px 4px 2px 2px;border-radius:10px;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);background:var(--dsw-alias-bg-layer-1,#1f1f22)}',
      '.dsh-ai-creation-studio-boardCardMain{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-width:0;padding:2px 6px;border-radius:8px}',
      '.dsh-ai-creation-studio-boardCardMain:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14)}',
      '.dsh-ai-creation-studio-boardCardTitle{font-size:12px;font-weight:600;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-ai-creation-studio-boardCardMeta{font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2);white-space:nowrap}',
      '.dsh-ai-creation-studio-boardOverlay{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:12px;background:#000000a6}',
      '.dsh-ai-creation-studio-boardWin{box-sizing:border-box;width:min(1360px,97vw);height:min(92vh,920px);display:flex;flex-direction:column;border-radius:14px;background:var(--dsw-alias-bg-layer-2,#16161a);border:0.5px solid var(--dsw-alias-border-l3,#ffffff26);overflow:hidden;color:var(--dsw-alias-label-primary,#e8e8ea);box-shadow:0 20px 60px #0009}',
      '.dsh-ai-creation-studio-boardTop{flex:none;display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);flex-wrap:wrap}',
      '.dsh-ai-creation-studio-boardLabel{flex:none;font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap}',
      '.dsh-ai-creation-studio-boardTitleInput{box-sizing:border-box;min-width:120px;max-width:260px;height:26px;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:13px;font-weight:600;padding:0 8px;outline:0}',
      '.dsh-ai-creation-studio-boardStatus{font-size:11.5px;color:var(--dsw-alias-label-tertiary,#9a9aa2);white-space:nowrap}',
      '.dsh-ai-creation-studio-boardBar{flex:none;display:flex;align-items:center;gap:4px;padding:6px 10px;flex-wrap:wrap;border-bottom:0.5px solid var(--dsw-alias-border-l3,#ffffff1f)}',
      '.dsh-ai-creation-studio-boardTool{all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;justify-content:center;height:26px;min-width:26px;padding:0 8px;border-radius:8px;font-size:12px;color:var(--dsw-alias-label-secondary,#b9b9c0);border:0.5px solid transparent;white-space:nowrap}',
      '.dsh-ai-creation-studio-boardTool:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14);color:var(--dsw-alias-label-primary,#e8e8ea)}',
      '.dsh-ai-creation-studio-boardTool[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover,#ffffff1f);border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);color:var(--dsw-alias-label-primary,#e8e8ea);font-weight:600}',
      '.dsh-ai-creation-studio-boardTool[disabled]{opacity:.4;cursor:default}',
      '.dsh-ai-creation-studio-boardSep{flex:none;width:1px;height:18px;margin:0 4px;background:var(--dsw-alias-border-l3,#ffffff1f)}',
      '.dsh-ai-creation-studio-boardSwatch{all:unset;cursor:pointer;flex:none;width:20px;height:20px;border-radius:50%;box-sizing:border-box;border:2px solid transparent}',
      '.dsh-ai-creation-studio-boardSwatch[data-active="true"]{border-color:var(--dsw-alias-label-primary,#e8e8ea);box-shadow:0 0 0 1px #0006}',
      '.dsh-ai-creation-studio-boardImagePicker{flex:none;display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 10px;border-bottom:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);max-height:150px;overflow:auto}',
      '.dsh-ai-creation-studio-boardImageItem{all:unset;cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;gap:2px;width:72px;padding:3px;border-radius:8px;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f)}',
      '.dsh-ai-creation-studio-boardImageItem:hover{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-ai-creation-studio-boardImageItem img{width:64px;height:64px;object-fit:cover;border-radius:4px;display:block;background:#0003}',
      '.dsh-ai-creation-studio-boardImageItem span{font-size:10.5px;color:var(--dsw-alias-label-tertiary,#9a9aa2);max-width:68px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dsh-ai-creation-studio-boardStage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:10px;background:#0c0c0f}',
      '.dsh-ai-creation-studio-boardSvg{width:100%;height:100%;display:block;background:#f7f4ec;border-radius:8px;touch-action:none;user-select:none;-webkit-user-select:none}',
      '.dsh-ai-creation-studio-boardHint{flex:none;padding:5px 10px;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2);border-top:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '@media (prefers-color-scheme: light){.dsh-ai-creation-studio-primary{color:#fff}}',
    ].join('\n')

    /* ------------------------------- component ------------------------------- */

    function ScriptEditor(props) {
      const t = props.t
      const editor = props.editor
      const [title, setTitle] = useState(editor.title || '')
      const [text, setText] = useState(editor.text || '')
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState('')
      const dirty = title !== String(editor.title || '') || text !== String(editor.text || '')
      const requestClose = () => { if (dirty && !window.confirm(t('confirm.unsaved'))) return; props.onClose() }
      useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); requestClose() } }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      })
      const save = async () => {
        if (saving) return
        if (text.trim() === '') { setError(t('script.textPlaceholder')); return }
        setSaving(true); setError('')
        try {
          await props.onSave(title.trim(), text)
        } catch (e) {
          setError(String((e && e.message) || e))
        } finally {
          setSaving(false)
        }
      }
      return h('div', { className: ROOT + '-overlay', onClick: (e) => { if (e.target === e.currentTarget) requestClose() } }, [
        h('div', { key: 'modal', className: ROOT + '-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': editor.mode === 'create' ? t('script.newTitle') : t('script.editTitle') }, [
          h('div', { key: 'head', className: ROOT + '-modalHead' }, [
            h('span', { key: 'title', className: ROOT + '-modalTitle' }, editor.mode === 'create' ? t('script.newTitle') : t('script.editTitle')),
            h('button', { key: 'close', type: 'button', className: ROOT + '-ghost', onClick: requestClose }, t('script.cancel')),
          ]),
          h('input', { key: 'title', className: ROOT + '-input', autoFocus: true, placeholder: t('script.titlePlaceholder'), value: title, onChange: (e) => setTitle(e.target.value) }),
          h('textarea', { key: 'text', className: ROOT + '-textarea', rows: 12, placeholder: t('script.textPlaceholder'), value: text, onChange: (e) => setText(e.target.value), style: { minHeight: '220px', fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace' } }),
          error !== '' ? h('div', { key: 'err', className: ROOT + '-err', role: 'alert', style: { margin: 0 } }, error) : null,
          h('div', { key: 'acts', className: ROOT + '-modalActions' }, [
            h('span', { key: 'spacer', style: { flex: 1 } }),
            h('button', { key: 'cancel', type: 'button', className: ROOT + '-ghost', onClick: requestClose }, t('script.cancel')),
            h('button', { key: 'save', type: 'button', className: ROOT + '-primary', disabled: saving, onClick: save }, saving ? t('script.saving') : t('script.save')),
          ]),
        ]),
      ])
    }

    function LinksModal(props) {
      const t = props.t
      const task = props.task
      const initial = normalizeLinks(task.publishLinks)
      const [links, setLinks] = useState(initial)
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState('')
      const dirty = PLATFORMS.some((k) => String(links[k] || '') !== String(initial[k] || ''))
      const requestClose = () => { if (dirty && !window.confirm(t('confirm.unsaved'))) return; props.onClose() }
      useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); requestClose() } }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      })
      const save = async () => {
        if (saving) return
        setSaving(true); setError('')
        try { await props.onSave(normalizeLinks(links)) }
        catch (e) { setError(String((e && e.message) || e)) }
        finally { setSaving(false) }
      }
      return h('div', { className: ROOT + '-overlay', onClick: (e) => { if (e.target === e.currentTarget) requestClose() } }, [
        h('div', { key: 'modal', className: ROOT + '-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': fill(t, 'links.title', { name: task.name }) }, [
          h('div', { key: 'head', className: ROOT + '-modalHead' }, [
            h('span', { key: 'title', className: ROOT + '-modalTitle' }, fill(t, 'links.title', { name: task.name })),
            h('button', { key: 'close', type: 'button', className: ROOT + '-ghost', onClick: requestClose }, t('links.close')),
          ]),
          h('div', { key: 'hint', className: ROOT + '-saved' }, t('links.hint')),
          ...PLATFORMS.map((platform) => h('label', { key: platform, className: ROOT + '-field' }, [
            h('span', { key: 'l', className: ROOT + '-label' }, t('platform.' + platform)),
            h('input', { key: 'i', className: ROOT + '-input', type: 'url', placeholder: 'https://…', value: links[platform], onChange: (e) => setLinks({ ...links, [platform]: e.target.value }) }),
          ])),
          error !== '' ? h('div', { key: 'err', className: ROOT + '-err', role: 'alert', style: { margin: 0 } }, t('links.failed') + '：' + error) : null,
          h('div', { key: 'acts', className: ROOT + '-modalActions' }, [
            h('span', { key: 'spacer', style: { flex: 1 } }),
            h('button', { key: 'cancel', type: 'button', className: ROOT + '-ghost', onClick: requestClose }, t('links.close')),
            h('button', { key: 'save', type: 'button', className: ROOT + '-primary', disabled: saving, onClick: save }, saving ? t('links.saving') : t('links.save')),
          ]),
        ]),
      ])
    }

    function CoverModal(props) {
      const t = props.t
      const [saving, setSaving] = useState('')
      const [error, setError] = useState('')
      const choose = async (assetId) => {
        if (saving !== '') return
        setSaving(assetId === '' ? '__clear__' : assetId)
        setError('')
        try { await props.onSave(assetId) } catch (e) { setError(String((e && e.message) || e)); setSaving('') }
      }
      return h('div', { className: ROOT + '-overlay', onClick: (e) => { if (e.target === e.currentTarget) props.onClose() } }, [
        h('div', { key: 'modal', className: ROOT + '-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': props.title }, [
          h('div', { key: 'head', className: ROOT + '-modalHead' }, [
            h('span', { key: 'title', className: ROOT + '-modalTitle' }, props.title),
            h('button', { key: 'close', type: 'button', className: ROOT + '-ghost', onClick: props.onClose }, t('cover.close')),
          ]),
          h('div', { key: 'hint', className: ROOT + '-saved' }, t('cover.hint')),
          props.images.length === 0
            ? h('div', { key: 'empty', className: ROOT + '-empty' }, t('cover.none'))
            : h('div', { key: 'grid', className: ROOT + '-coverGrid' }, props.images.map((asset) => h('button', {
                key: asset.id, type: 'button', className: ROOT + '-coverChoice', 'data-active': asset.id === props.currentId ? 'true' : 'false',
                title: asset.title || asset.filename || '', disabled: saving !== '', onClick: () => { void choose(asset.id) },
              }, [
                h('div', { key: 'thumb', className: ROOT + '-coverChoiceThumb' }, h('img', { src: MEDIA + asset.id, alt: asset.title || '', loading: 'lazy', draggable: false })),
                h('span', { key: 'title', className: ROOT + '-coverChoiceTitle' }, asset.title || asset.filename || ''),
              ]))),
          error !== '' ? h('div', { key: 'err', className: ROOT + '-err', role: 'alert', style: { margin: 0 } }, error) : null,
          h('div', { key: 'acts', className: ROOT + '-modalActions' }, [
            props.currentId ? h('button', { key: 'clear', type: 'button', className: ROOT + '-ghost', disabled: saving !== '', onClick: () => { void choose('') } }, saving === '__clear__' ? t('script.saving') : t('cover.clear')) : null,
            h('span', { key: 'spacer', style: { flex: 1 } }),
            h('button', { key: 'cancel', type: 'button', className: ROOT + '-ghost', onClick: props.onClose }, t('cover.close')),
          ]),
        ]),
      ])
    }

    function DetailModal(props) {
      const t = props.t
      const asset = props.asset
      const [title, setTitle] = useState(asset.title || '')
      const [status, setStatus] = useState(asset.status || 'pending')
      const [tags, setTags] = useState((asset.tags || []).join('，'))
      const [note, setNote] = useState(asset.note || '')
      const [projectId, setProjectId] = useState(asset.projectId)
      const [taskId, setTaskId] = useState(asset.taskId)
      const [saving, setSaving] = useState(false)
      const [saved, setSaved] = useState(false)
      const [confirmDel, setConfirmDel] = useState(false)
      const [copied, setCopied] = useState(false)
      const [error, setError] = useState('')
      const [referenced, setReferenced] = useState(false)
      const initial = useRef({ title: asset.title || '', status: asset.status || 'pending', tags: (asset.tags || []).join('，'), note: asset.note || '', projectId: asset.projectId, taskId: asset.taskId }).current
      const dirty = title !== initial.title || status !== initial.status || tags !== initial.tags || note !== initial.note || projectId !== initial.projectId || taskId !== initial.taskId
      const requestClose = () => { if (dirty && !window.confirm(t('confirm.unsaved'))) return; props.onClose() }
      useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); requestClose() } }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      })
      const taskOptions = props.tasks.filter((n) => n.projectId === projectId)
      const reference = () => {
        const result = props.onReference ? props.onReference(asset) : { ok: false, message: t('error.noComposer') }
        if (result && result.ok) {
          setReferenced(true)
          setTimeout(() => setReferenced(false), 1800)
        } else {
          setError((result && result.message) || t('error.noComposer'))
        }
      }
      const changeProject = (nextId) => {
        setProjectId(nextId)
        const first = props.tasks.find((n) => n.projectId === nextId)
        setTaskId(first ? first.id : '')
        setSaved(false)
      }
      const save = async () => {
        if (saving) return
        setSaving(true); setError(''); setSaved(false)
        try {
          await props.onPatch(asset.id, { title, status, tags, note, projectId, taskId })
          setSaved(true)
        } catch (e) {
          setError(String((e && e.message) || e))
        } finally {
          setSaving(false)
        }
      }
      const del = async () => {
        if (!confirmDel) { setConfirmDel(true); return }
        try {
          await props.onDelete(asset.id)
        } catch (e) {
          setError(String((e && e.message) || e))
        }
      }
      const copyPath = async () => {
        const text = asset.originalPath || asset.storedPath || ''
        if (text === '') return
        try {
          await navigator.clipboard.writeText(text)
        } catch {
          const area = document.createElement('textarea')
          area.value = text
          area.style.position = 'fixed'
          area.style.opacity = '0'
          document.body.appendChild(area)
          area.select()
          try { document.execCommand('copy') } catch {}
          document.body.removeChild(area)
        }
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }
      const preview = () => {
        if (asset.kind === 'image') return h('img', { src: MEDIA + asset.id, alt: asset.title || '', className: ROOT + '-previewImg' })
        if (asset.kind === 'video') return h('video', { src: MEDIA + asset.id, controls: true, playsInline: true, className: ROOT + '-previewVideo' })
        if (asset.kind === 'audio') return h('audio', { src: MEDIA + asset.id, controls: true, className: ROOT + '-previewAudio' })
        if (asset.kind === 'text') return h('pre', { className: ROOT + '-previewText' }, asset.text || '')
        return h('div', { className: ROOT + '-empty' }, t('detail.noPreview'))
      }
      const meta = []
      if (asset.width && asset.height) meta.push(asset.width + '×' + asset.height)
      if (asset.duration) meta.push(fmtDuration(asset.duration))
      if (asset.size) meta.push(fmtSize(asset.size))
      if (asset.kind === 'text') meta.push(fill(t, 'card.words', { n: String(asset.text || '').length }))
      return h('div', { className: ROOT + '-overlay', onClick: (e) => { if (e.target === e.currentTarget) requestClose() } }, [
        h('div', { key: 'modal', className: ROOT + '-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('detail.title') }, [
          h('div', { key: 'head', className: ROOT + '-modalHead' }, [
            h('span', { key: 'title', className: ROOT + '-modalTitle' }, asset.title || asset.filename || t('detail.title')),
            h('span', { key: 'meta', className: ROOT + '-saved' }, meta.join(' · ')),
            h('button', { key: 'close', type: 'button', className: ROOT + '-ghost', onClick: requestClose }, t('detail.close')),
          ]),
          h('div', { key: 'preview', className: ROOT + '-preview' }, preview()),
          asset.kind === 'text' ? h('div', { key: 'editScript', className: ROOT + '-modalActions' }, [
            h('button', { key: 'b', type: 'button', className: ROOT + '-primary', onClick: () => props.onEditScript(asset) }, t('detail.editScript')),
          ]) : null,
          h('label', { key: 'f1', className: ROOT + '-field' }, [
            h('span', { key: 'l', className: ROOT + '-label' }, t('detail.titleLabel')),
            h('input', { key: 'i', className: ROOT + '-input', value: title, onChange: (e) => { setTitle(e.target.value); setSaved(false) } }),
          ]),
          taskId !== '' ? h('div', { key: 'f2', className: ROOT + '-field' }, [
            h('span', { key: 'l', className: ROOT + '-label' }, t('detail.stageLabel')),
            h('div', { key: 's', className: ROOT + '-statusGroup' }, [
              h('button', { key: 'final', type: 'button', className: ROOT + '-statusBtn', 'data-active': status === 'approved' ? 'true' : 'false', onClick: () => { setStatus('approved'); setSaved(false) } }, t('zone.final')),
              h('button', { key: 'draft', type: 'button', className: ROOT + '-statusBtn', 'data-active': status !== 'approved' ? 'true' : 'false', onClick: () => { setStatus('pending'); setSaved(false) } }, t('zone.draft')),
            ]),
          ]) : null,
          h('label', { key: 'f3', className: ROOT + '-field' }, [
            h('span', { key: 'l', className: ROOT + '-label' }, t('detail.tagsLabel')),
            h('input', { key: 'i', className: ROOT + '-input', value: tags, onChange: (e) => { setTags(e.target.value); setSaved(false) } }),
          ]),
          h('label', { key: 'f4', className: ROOT + '-field' }, [
            h('span', { key: 'l', className: ROOT + '-label' }, t('detail.noteLabel')),
            h('textarea', { key: 'i', className: ROOT + '-textarea', rows: 3, value: note, onChange: (e) => { setNote(e.target.value); setSaved(false) } }),
          ]),
          h('div', { key: 'f5', className: ROOT + '-fieldRow' }, [
            h('label', { key: 'p', className: ROOT + '-field' }, [
              h('span', { key: 'l', className: ROOT + '-label' }, t('detail.projectLabel')),
              h('select', { key: 's', className: ROOT + '-select', value: projectId, onChange: (e) => changeProject(e.target.value) },
                props.projects.map((p) => h('option', { key: p.id, value: p.id }, p.name))),
            ]),
            h('label', { key: 'n', className: ROOT + '-field' }, [
              h('span', { key: 'l', className: ROOT + '-label' }, t('detail.nodeLabel')),
              h('select', { key: 's', className: ROOT + '-select', value: taskId, onChange: (e) => { setTaskId(e.target.value); setSaved(false) } },
                [h('option', { key: 'shared', value: '' }, t('task.sharedOption'))].concat(taskOptions.map((n) => h('option', { key: n.id, value: n.id }, n.name)))),
            ]),
          ]),
          (asset.originalPath || asset.storedPath) ? h('div', { key: 'path', className: ROOT + '-pathRow' }, [
            h('span', { key: 'l', className: ROOT + '-label' }, asset.originalPath ? t('detail.pathLabel') : t('detail.storedPath')),
            h('code', { key: 'c', className: ROOT + '-pathText' }, asset.originalPath || asset.storedPath),
            h('button', { key: 'b', type: 'button', className: ROOT + '-ghost', onClick: copyPath }, copied ? t('detail.copied') : t('detail.copyPath')),
          ]) : null,
          error !== '' ? h('div', { key: 'err', className: ROOT + '-err', role: 'alert', style: { margin: 0 } }, error) : null,
          h('div', { key: 'acts', className: ROOT + '-modalActions' }, [
            h('button', { key: 'del', type: 'button', className: ROOT + '-danger', onClick: del }, confirmDel ? t('detail.deleteConfirm') : t('detail.delete')),
            h('button', { key: 'ref', type: 'button', className: ROOT + '-ref', onClick: reference }, referenced ? t('detail.referenced') : t('detail.reference')),
            h('span', { key: 'spacer', style: { flex: 1 } }),
            saved ? h('span', { key: 'saved', className: ROOT + '-saved' }, t('detail.saved')) : null,
            h('button', { key: 'save', type: 'button', className: ROOT + '-primary', disabled: saving, onClick: save }, saving ? t('detail.saving') : t('detail.save')),
          ]),
        ]),
      ])
    }

    function PreviewModal(props) {
      const t = props.t
      const asset = props.asset
      useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape') { event.preventDefault(); props.onClose() } }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      })
      const media = asset.kind === 'image'
        ? h('img', { key: 'img', src: MEDIA + asset.id, alt: asset.title || '', className: ROOT + '-lightboxImg' })
        : asset.kind === 'video'
          ? h('video', { key: 'video', src: MEDIA + asset.id, controls: true, autoPlay: true, playsInline: true, className: ROOT + '-lightboxVideo' })
          : h('audio', { key: 'audio', src: MEDIA + asset.id, controls: true, autoPlay: true, className: ROOT + '-previewAudio' })
      return h('div', { className: ROOT + '-lightbox', onClick: (e) => { if (e.target === e.currentTarget) props.onClose() } }, [
        h('div', { key: 'head', className: ROOT + '-lightboxHead' }, [
          h('span', { key: 't', className: ROOT + '-lightboxTitle' }, asset.title || asset.filename || ''),
          h('button', { key: 'd', type: 'button', className: ROOT + '-ghost', onClick: () => props.onDetail(asset) }, t('preview.detail')),
          h('button', { key: 'x', type: 'button', className: ROOT + '-ghost', onClick: props.onClose }, t('detail.close')),
        ]),
        h('div', { key: 'media', className: ROOT + '-lightboxMedia' }, media),
      ])
    }
    function cardThumb(asset, t, playing) {
      if (asset.kind === 'image') return h('img', { src: MEDIA + asset.id, alt: asset.title || '', loading: 'lazy', draggable: false, className: ROOT + '-thumbImg' })
      if (asset.kind === 'video') return h('video', { src: MEDIA + asset.id, muted: true, preload: 'metadata', playsInline: true, draggable: false, className: ROOT + '-thumbVideo' })
      if (asset.kind === 'audio') return h('span', { className: ROOT + '-glyph' + (playing ? ' ' + ROOT + '-glyphPlaying' : '') }, '♪')
      if (asset.kind === 'text') return h('span', { className: ROOT + '-scriptSnippet' }, String(asset.text || '').slice(0, 70) || t('kind.text'))
      return h('span', { className: ROOT + '-glyph' }, '?')
    }
    function metaLine(asset, t) {
      const parts = []
      if (asset.kind === 'image' && asset.width && asset.height) parts.push(asset.width + '×' + asset.height)
      if ((asset.kind === 'audio' || asset.kind === 'video') && asset.duration) parts.push(fmtDuration(asset.duration))
      if (asset.kind === 'text') parts.push(fill(t, 'card.words', { n: String(asset.text || '').length }))
      if (asset.size) parts.push(fmtSize(asset.size))
      return parts.join(' · ')
    }

    function VideoAssetsPanel(props) {
      const t = translator(props)
      const tRef = useRef(t)
      tRef.current = t
      const [lib, setLib] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [notice, setNotice] = useState('')
      const [projectId, setProjectId] = useState('')
      const [taskId, setTaskId] = useState(null)
      const [kindFilter, setKindFilter] = useState('all')
      const [search, setSearch] = useState('')
      const [detailId, setDetailId] = useState('')
      const [previewId, setPreviewId] = useState('')
      const [playingId, setPlayingId] = useState('')
      const [playingProgress, setPlayingProgress] = useState(0)
      const audioRef = useRef(null)
      const [scriptEditor, setScriptEditor] = useState(null)
      const [projectForm, setProjectForm] = useState(null)
      const [taskForm, setTaskForm] = useState(null)
      const [linksEditor, setLinksEditor] = useState(null)
      const [coverPicker, setCoverPicker] = useState(null)
      const [boards, setBoards] = useState([])
      const [boardId, setBoardId] = useState('')
      const [busy, setBusy] = useState('')
      const [dragOver, setDragOver] = useState(false)
      const fileInput = useRef(null)
      const live = useRef(true)
      const loadFailed = useRef(false)
      const noticeTimer = useRef(null)
      const dragDepth = useRef(0)
      const dragAssetId = useRef('')
      const inputActions = props.inputActions

      const flash = useCallback((message) => {
        if (!live.current) return
        setNotice(message)
        if (noticeTimer.current) clearTimeout(noticeTimer.current)
        noticeTimer.current = setTimeout(() => { if (live.current) setNotice('') }, 3200)
      }, [])

      const stopAudio = useCallback(() => {
        const el = audioRef.current
        if (el) {
          try { el.pause(); el.removeAttribute('src'); el.load() } catch {}
          audioRef.current = null
        }
        setPlayingId('')
        setPlayingProgress(0)
      }, [])

      const toggleAudio = useCallback((asset) => {
        if (audioRef.current && playingId === asset.id) { stopAudio(); return }
        if (audioRef.current) { try { audioRef.current.pause() } catch {} audioRef.current = null }
        setPlayingProgress(0)
        let el
        try { el = new Audio(MEDIA + asset.id) } catch (e) { setPlayingId(''); setError(tRef.current('error.audioPlay')); return }
        audioRef.current = el
        el.addEventListener('timeupdate', () => {
          if (audioRef.current !== el) return
          if (el.duration && isFinite(el.duration)) setPlayingProgress(Math.min(100, Math.round((el.currentTime / el.duration) * 100)))
        })
        el.addEventListener('ended', () => {
          if (audioRef.current !== el) return
          audioRef.current = null
          setPlayingId('')
          setPlayingProgress(0)
        })
        el.addEventListener('error', () => {
          if (audioRef.current !== el) return
          audioRef.current = null
          setPlayingId('')
          setPlayingProgress(0)
          setError(tRef.current('error.audioPlay'))
        })
        setPlayingId(asset.id)
        try {
          const p = el.play()
          if (p && typeof p.catch === 'function') p.catch(() => {
            if (audioRef.current !== el) return
            audioRef.current = null
            setPlayingId('')
            setPlayingProgress(0)
            setError(tRef.current('error.audioPlay'))
          })
        } catch (e) {
          audioRef.current = null
          setPlayingId('')
          setPlayingProgress(0)
          setError(tRef.current('error.audioPlay'))
        }
      }, [playingId, stopAudio])

      const openAsset = useCallback((asset) => {
        if (asset.kind === 'image' || asset.kind === 'video') {
          if (audioRef.current) stopAudio()
          setPreviewId(asset.id)
          return
        }
        if (asset.kind === 'audio') { toggleAudio(asset); return }
        setDetailId(asset.id)
      }, [stopAudio, toggleAudio])

      const load = useCallback(async (silent) => {
        try {
          const response = await fetch(API + '/library', { headers: { accept: 'application/json' } })
          const payload = await response.json().catch(() => ({}))
          if (!response.ok || payload.ok !== true) throw new Error(payload.message || ('HTTP ' + response.status))
          if (!live.current) return
          setLib(payload.library)
          if (Array.isArray(payload.boards)) setBoards(payload.boards)
          if (loadFailed.current) { loadFailed.current = false; setError('') }
        } catch (e) {
          if (live.current && !silent) { loadFailed.current = true; setError(tRef.current('error.network') + '：' + String((e && e.message) || e)) }
        } finally {
          if (live.current) setLoading(false)
        }
      }, [])

      useEffect(() => {
        live.current = true
        void load(false)
        const timer = setInterval(() => { void load(true) }, 4000)
        return () => {
          live.current = false
          clearInterval(timer)
          if (noticeTimer.current) clearTimeout(noticeTimer.current)
          if (audioRef.current) { try { audioRef.current.pause() } catch {} audioRef.current = null }
        }
      }, [load])

      useEffect(() => {
        if (!lib) return
        setProjectId((current) => (current && lib.projects.some((p) => p.id === current) ? current : ''))
      }, [lib])
      useEffect(() => {
        if (!projectId) { setTaskId(null); return }
        if (!lib) return
        setTaskId((current) => (current && tasksOfLib(lib).some((n) => n.id === current && n.projectId === projectId) ? current : null))
      }, [lib, projectId])

      const act = useCallback(async (body) => {
        const response = await fetch(API + '/action', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok || payload.ok !== true) throw new Error(payload.message || ('HTTP ' + response.status))
        if (live.current && payload.library) setLib(payload.library)
        return payload
      }, [])

      const projects = lib ? lib.projects : []
      const project = projects.find((p) => p.id === projectId) || null
      const projectTasks = lib ? tasksOfLib(lib).filter((n) => n.projectId === (project ? project.id : '')) : []
      const task = taskId ? (projectTasks.find((n) => n.id === taskId) || null) : null
      useEffect(() => { setBoardId('') }, [taskId, projectId])

      const boardAct = useCallback(async (body) => {
        const response = await fetch(API + '/boards', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok || payload.ok !== true) throw new Error(payload.message || ('HTTP ' + response.status))
        await load(true)
        return payload
      }, [load])
      const createBoard = useCallback(async () => {
        if (!project || !task) return
        try {
          const count = boards.filter((b) => b.taskId === task.id).length
          const payload = await boardAct({ action: 'create', projectId: project.id, taskId: task.id, title: '画板 ' + String(count + 1) })
          setBoardId(payload.result.board.id)
        } catch (e) { setError(String((e && e.message) || e)) }
      }, [project, task, boards, boardAct])
      const renameBoard = useCallback(async (b) => {
        const title = window.prompt(tRef.current('board.renamePrompt'), b.title || '')
        if (title === null || title.trim() === '') return
        try { await boardAct({ action: 'rename', boardId: b.id, title: title.trim() }) } catch (e) { setError(String((e && e.message) || e)) }
      }, [boardAct])
      const deleteBoard = useCallback(async (b) => {
        if (!window.confirm(fill(tRef.current, 'board.confirmDelete', { name: b.title || '' }))) return
        try { await boardAct({ action: 'delete', boardId: b.id }) } catch (e) { setError(String((e && e.message) || e)) }
      }, [boardAct])

      const bucketId = task ? task.id : ''

      const scopeAssets = useMemo(() => {
        if (!lib || !project || !task) return []
        return lib.assets.filter((a) => a.projectId === project.id && a.taskId === task.id)
      }, [lib, project, task])
      const masterAssets = useMemo(() => {
        if (!lib || !project) return []
        return lib.assets.filter((a) => a.projectId === project.id && a.taskId === '').sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))
      }, [lib, project])
      const counts = useMemo(() => {
        const c = { all: scopeAssets.length, text: 0, image: 0, audio: 0, video: 0 }
        for (const a of scopeAssets) { if (c[a.kind] !== undefined) c[a.kind] += 1 }
        return c
      }, [scopeAssets])
      const visible = useMemo(() => {
        const q = search.trim().toLowerCase()
        return scopeAssets.filter((a) => {
          if (kindFilter !== 'all' && a.kind !== kindFilter) return false
          if (q !== '') {
            const hay = [a.title, a.filename, a.note, (a.tags || []).join(' '), a.kind === 'text' ? String(a.text || '').slice(0, 4000) : ''].join('\n').toLowerCase()
            if (!hay.includes(q)) return false
          }
          return true
        }).sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))
      }, [scopeAssets, kindFilter, search])
      const detailAsset = detailId !== '' && lib ? lib.assets.find((a) => a.id === detailId) : null
      const previewAsset = previewId !== '' && lib ? lib.assets.find((a) => a.id === previewId) : null

      const uploadFiles = useCallback(async (files) => {
        const list = Array.from(files || [])
        if (list.length === 0) return
        const currentLib = lib
        const proj = currentLib && projectId ? currentLib.projects.find((p) => p.id === projectId) : null
        if (!proj) { setError(tRef.current('empty.noProject')); return }
        const targetNode = currentLib.tasks.find((n) => n.projectId === proj.id && n.id === taskId) || null
        if (!targetNode) { setError(tRef.current('error.selectTask')); return }
        const targetNodeValue = targetNode.id
        for (const file of list) {
          const name = file.name || '未命名文件'
          setBusy(fill(tRef.current, 'add.uploading', { name: name }))
          try {
            const lower = name.toLowerCase()
            const isTextFile = /\.(txt|md|markdown|srt)$/.test(lower) || file.type === 'text/plain' || file.type === 'text/markdown'
            if (isTextFile) {
              const text = await file.text()
              await act({ action: 'text.create', projectId: proj.id, taskId: targetNodeValue, title: name.replace(/\.[^.]+$/, ''), text: text })
            } else {
              const q = new URLSearchParams({ projectId: proj.id, taskId: targetNode.id, filename: name })
              const response = await fetch(API + '/upload?' + q.toString(), {
                method: 'POST',
                headers: { 'content-type': file.type || 'application/octet-stream' },
                body: file,
              })
              const payload = await response.json().catch(() => ({}))
              if (!response.ok || payload.ok !== true) throw new Error(payload.message || ('HTTP ' + response.status))
              if (live.current && payload.library) setLib(payload.library)
            }
            flash(fill(tRef.current, 'notice.uploaded', { name: name }))
            setError('')
          } catch (e) {
            setError(tRef.current('error.upload') + '：' + name + ' — ' + String((e && e.message) || e))
          } finally {
            if (live.current) setBusy('')
          }
        }
      }, [lib, projectId, taskId, act, flash])

      const importFromUrls = useCallback(async (urls) => {
        if (!Array.isArray(urls) || urls.length === 0) {
          setError(tRef.current('error.dropUrl'))
          return
        }
        for (const url of urls) {
          setBusy(tRef.current('add.importing'))
          try {
            const file = await fileFromUrl(url, tRef.current('error.dropType'))
            await uploadFiles([file])
            setError('')
          } catch (e) {
            setError(fill(tRef.current, 'error.drop', { msg: String((e && e.message) || e) }))
          } finally {
            if (live.current) setBusy('')
          }
        }
      }, [uploadFiles])

      const importDroppedText = useCallback(async (rawText) => {
        const text = String(rawText || '').replace(/\r\n/g, '\n').trim()
        if (text === '') return
        const proj = lib && projectId ? lib.projects.find((p) => p.id === projectId) : null
        if (!proj) { setError(tRef.current('empty.noProject')); return }
        const target = tasksOfLib(lib).find((n) => n.projectId === proj.id && n.id === taskId) || null
        if (!target) { setError(tRef.current('error.selectTask')); return }
        const targetTaskValue = target.id
        const firstLine = text.split('\n')[0].trim()
        const title = firstLine.slice(0, 30) || tRef.current('text.droppedTitle')
        setBusy(tRef.current('add.importing'))
        try {
          if (text.length > 300000) throw new Error(tRef.current('error.tooLongText'))
          await act({ action: 'text.create', projectId: proj.id, taskId: targetTaskValue, title: title, text: text })
          flash(tRef.current('notice.textDropped'))
          setError('')
        } catch (e) {
          setError(fill(tRef.current, 'error.drop', { msg: String((e && e.message) || e) }))
        } finally {
          if (live.current) setBusy('')
        }
      }, [lib, projectId, taskId, act, flash])

      const submitProjectForm = async () => {
        if (!projectForm) return
        const name = projectForm.name.trim()
        if (name === '') { setError(tRef.current('project.nameRequired')); return }
        try {
          if (projectForm.mode === 'create') {
            const payload = await act({ action: 'project.create', name: name })
            const created = payload.result && payload.result.project
            if (created) { setTaskId(null); setProjectId(created.id) }
            flash(tRef.current('notice.projectCreated'))
          } else {
            await act({ action: 'project.rename', id: projectForm.id, name: name })
            flash(tRef.current('notice.saved'))
          }
          setProjectForm(null); setError('')
        } catch (e) { setError(String((e && e.message) || e)) }
      }
      const deleteProject = async (target) => {
        if (!window.confirm(fill(tRef.current, 'confirm.deleteProject', { name: target.name }))) return
        try { await act({ action: 'project.delete', id: target.id }); flash(tRef.current('notice.deleted')); setError('') } catch (e) { setError(String((e && e.message) || e)) }
      }
      const submitTaskForm = async () => {
        if (!taskForm || !project) return
        const name = taskForm.name.trim()
        if (name === '') { setError(tRef.current('task.nameRequired')); return }
        try {
          if (taskForm.mode === 'create') {
            const payload = await act({ action: 'task.create', projectId: project.id, name: name })
            const created = payload.result && payload.result.task
            if (created) setTaskId(created.id)
            flash(tRef.current('notice.nodeCreated'))
          } else {
            await act({ action: 'task.rename', id: taskForm.id, name: name })
            flash(tRef.current('notice.saved'))
          }
          setTaskForm(null); setError('')
        } catch (e) { setError(String((e && e.message) || e)) }
      }
      const deleteTask = async (target) => {
        if (!window.confirm(fill(tRef.current, 'confirm.deleteTask', { name: target.name }))) return
        try { await act({ action: 'task.delete', id: target.id }); flash(tRef.current('notice.deleted')); setError('') } catch (e) { setError(String((e && e.message) || e)) }
      }
      const patchAsset = useCallback(async (id, patch) => {
        await act({ action: 'asset.update', id: id, patch: patch })
      }, [act])
      const deleteAsset = useCallback(async (id) => {
        await act({ action: 'asset.delete', id: id })
        if (live.current) setDetailId('')
        flash(tRef.current('notice.deleted'))
      }, [act, flash])
      const insertReference = useCallback((asset) => {
        const actions = inputActions
        if (!actions || typeof actions.insertText !== 'function' || typeof actions.captureInsertion !== 'function') {
          return { ok: false, message: tRef.current('error.noComposer') }
        }
        try {
          const span = actions.captureInsertion()
          const ok = actions.insertText('\n' + referenceText(asset, lib, tRef.current) + '\n', span)
          if (!ok) return { ok: false, message: tRef.current('error.pushComposer') }
        } catch (e) {
          return { ok: false, message: tRef.current('error.pushComposer') }
        }
        flash(tRef.current('notice.referenced'))
        return { ok: true }
      }, [inputActions, lib, flash])

      const copyAsset = useCallback(async (asset) => {
        const tNow = tRef.current
        try {
          if (asset.kind === 'image') {
            const path = asset.originalPath || asset.storedPath || (MEDIA + asset.id)
            const canWriteImage = !!(navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof window.ClipboardItem === 'function')
            if (canWriteImage) {
              try {
                const pngBlob = (async () => {
                  const res = await fetch(MEDIA + asset.id, { cache: 'no-store' })
                  if (!res.ok) throw new Error('HTTP ' + res.status)
                  const blob = await res.blob()
                  if (blob.type === 'image/png') return blob
                  const bitmap = await createImageBitmap(blob)
                  const canvas = document.createElement('canvas')
                  canvas.width = bitmap.width; canvas.height = bitmap.height
                  const context = canvas.getContext('2d')
                  if (!context) throw new Error('canvas unavailable')
                  context.drawImage(bitmap, 0, 0)
                  if (typeof bitmap.close === 'function') bitmap.close()
                  const out = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
                  if (!out) throw new Error('png conversion failed')
                  return out
                })()
                await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': pngBlob })])
                flash(tNow('notice.copiedImage'))
                setError('')
                return
              } catch {}
            }
            if (path && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
              await navigator.clipboard.writeText(path)
              flash(tNow('notice.copiedImagePath'))
              setError('')
              return
            }
            throw new Error('clipboard unavailable')
          }
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            if (asset.kind === 'text') {
              await navigator.clipboard.writeText(String(asset.text || ''))
              flash(tNow('notice.copiedText'))
              setError('')
              return
            }
            const path = asset.originalPath || asset.storedPath || ''
            await navigator.clipboard.writeText(path)
            flash(tNow('notice.copiedPath'))
            setError('')
            return
          }
          throw new Error('clipboard unavailable')
        } catch (e) {
          setError(fill(tNow, 'error.copyFailed', { msg: String((e && e.message) || e) }))
        }
      }, [flash])
      const moveAsset = useCallback(async (asset) => {
        const next = asset.status === 'approved' ? 'pending' : 'approved'
        try {
          await patchAsset(asset.id, { status: next })
          flash(tRef.current(next === 'pending' ? 'notice.movedToDraft' : 'notice.movedToFinal'))
          setError('')
        } catch (e) { setError(String((e && e.message) || e)) }
      }, [patchAsset, flash])
      const deleteAssetWithConfirm = useCallback(async (asset) => {
        const name = asset.title || asset.filename || ''
        if (!window.confirm(fill(tRef.current, 'confirm.deleteAsset', { name }))) return
        try { await deleteAsset(asset.id); setError('') } catch (e) { setError(String((e && e.message) || e)) }
      }, [deleteAsset])
      const exportManifest = () => {
        if (!lib || !project) return
        const out = []
        out.push('# AI 创作素材清单 — ' + project.name)
        out.push('')
        out.push('导出时间：' + new Date().toLocaleString())
        out.push('')
        const buckets = [{ id: '', name: tRef.current('task.shared'), publishLinks: null }].concat(projectTasks.map((n) => ({ id: n.id, name: n.name, publishLinks: n.publishLinks })))
        for (const n of buckets) {
          const list = lib.assets.filter((a) => a.projectId === project.id && a.taskId === n.id)
          out.push('## ' + (n.id === '' ? '' : '任务：') + n.name)
          out.push('')
          if (n.id !== '') {
            const links = PLATFORMS.map((k) => ({ label: tRef.current('platform.' + k), url: String((n.publishLinks || {})[k] || '').trim() })).filter((x) => x.url !== '')
            if (links.length > 0) { out.push('发布链接：'); for (const l of links) out.push('- ' + l.label + '：' + l.url); out.push('') }
          }
          if (list.length === 0) { out.push('（无素材）'); out.push(''); continue }
          for (const kind of KINDS) {
            const group = list.filter((a) => a.kind === kind)
            if (group.length === 0) continue
            out.push('### ' + tRef.current('kind.' + kind))
            out.push('')
            for (const a of group) {
              const meta = []
              if (a.width && a.height) meta.push(a.width + '×' + a.height)
              if (a.duration) meta.push(fmtDuration(a.duration))
              if (a.size) meta.push(fmtSize(a.size))
              if (a.tags && a.tags.length) meta.push(a.tags.join('、'))
              out.push('- **' + (a.title || a.filename) + '** · ' + tRef.current('status.' + a.status) + (meta.length ? ' · ' + meta.join(' · ') : ''))
              const p = a.originalPath || a.storedPath || ''
              if (p) out.push('  - 路径：`' + p + '`')
              if (a.note) out.push('  - 备注：' + String(a.note).replace(/\n/g, ' '))
              if (a.kind === 'text') {
                out.push('  - 正文：')
                out.push('')
                out.push('```text')
                out.push(String(a.text || ''))
                out.push('```')
                out.push('')
              }
            }
            out.push('')
          }
        }
        const blob = new Blob([out.join('\n')], { type: 'text/markdown;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = project.name + '_素材清单.md'
        document.body.appendChild(anchor)
        anchor.click()
        document.body.removeChild(anchor)
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }

      /* -------------------------------- render -------------------------------- */

      const projectAssetCount = lib && project ? lib.assets.filter((a) => a.projectId === project.id).length : 0
      const header = h('div', { key: 'head', className: ROOT + '-head' }, [
        h('span', { key: 'title', className: ROOT + '-title' }, t('panel.title')),
        h('span', { key: 'count', className: ROOT + '-count' }, fill(t, 'count.assets', { n: task ? scopeAssets.length : projectAssetCount })),
        h('button', { key: 'export', type: 'button', className: ROOT + '-ghost', onClick: exportManifest, disabled: !project }, t('panel.export')),
        h('button', { key: 'refresh', type: 'button', className: ROOT + '-ghost', onClick: () => { void load(false) } }, t('panel.refresh')),
      ])

      const projectCover = project && project.coverAssetId && lib ? lib.assets.find((a) => a.id === project.coverAssetId) : null
      const taskCover = task && task.coverAssetId && lib ? lib.assets.find((a) => a.id === task.coverAssetId) : null

      const renderAssetCard = (asset, extraClass) => {
        const playing = playingId === asset.id
        return h('div', {
          key: asset.id, className: ROOT + '-card' + (extraClass ? ' ' + extraClass : ''), title: asset.title || asset.filename || '',
          draggable: true,
          onDragStart: (e) => {
            if (!e.dataTransfer) return
            dragAssetId.current = asset.id
            e.dataTransfer.effectAllowed = 'copy'
            e.dataTransfer.setData('text/plain', referenceText(asset, lib, tRef.current))
          },
          onDragEnd: () => { dragAssetId.current = '' },
          onClick: () => setDetailId(asset.id),
        }, [
          h('button', { key: 'thumb', type: 'button', className: ROOT + '-thumbBtn', 'data-kind': asset.kind, title: asset.title || asset.filename || '', onClick: (e) => { e.stopPropagation(); openAsset(asset) } }, [
            cardThumb(asset, t, playing),
            playing ? h('span', { key: 'ap', className: ROOT + '-audioProg' }, h('span', { key: 'b', className: ROOT + '-audioProgBar', style: { width: playingProgress + '%' } })) : null,
          ]),
          h('button', { key: 'title', type: 'button', className: ROOT + '-cardTitleBtn', title: asset.title || asset.filename || '', onClick: (e) => { e.stopPropagation(); setDetailId(asset.id) } }, asset.title || asset.filename || t('kind.' + asset.kind)),
          h('div', { key: 'meta', className: ROOT + '-cardMeta' }, metaLine(asset, t)),
          h('div', { key: 'acts', className: ROOT + '-cardActions' }, [
            h('button', { key: 'ref', type: 'button', className: ROOT + '-cardAct ' + ROOT + '-cardActPrimary', title: t('card.reference'), onClick: (e) => { e.stopPropagation(); const res = insertReference(asset); if (res && !res.ok) setError(res.message || t('error.pushComposer')) } }, t('card.reference')),
            h('button', { key: 'copy', type: 'button', className: ROOT + '-cardAct', title: t('card.copy'), onClick: (e) => { e.stopPropagation(); void copyAsset(asset) } }, t('card.copy')),
            h('button', { key: 'del', type: 'button', className: ROOT + '-cardAct ' + ROOT + '-cardActDanger', title: t('card.delete'), onClick: (e) => { e.stopPropagation(); void deleteAssetWithConfirm(asset) } }, t('card.delete')),
            h('button', { key: 'move', type: 'button', className: ROOT + '-cardAct', title: asset.status === 'approved' ? t('card.moveToDraft') : t('card.moveToFinal'), onClick: (e) => { e.stopPropagation(); void moveAsset(asset) } }, t('card.move')),
          ]),
        ])
      }

      const projectCards = !project ? h('div', { key: 'projects' }, [
        h('div', { key: 'ph', className: ROOT + '-sectionHead' }, [
          h('span', { key: 't', className: ROOT + '-sectionTitle' }, t('project.label')),
          h('span', { key: 'h', className: ROOT + '-sectionHint' }, ''),
          h('button', { key: 'new', type: 'button', className: ROOT + '-ghost', onClick: () => setProjectForm({ mode: 'create', id: '', name: '' }) }, t('project.new')),
        ]),
        projects.length === 0
          ? h('div', { key: 'none', className: ROOT + '-empty' }, [h('span', { key: 't', className: ROOT + '-emptyTitle' }, t('empty.noProject')), h('span', { key: 'h' }, t('project.newHint'))])
          : h('div', { key: 'pgrid', className: ROOT + '-grid', style: { padding: '2px 12px 8px' } }, projects.map((p) => {
              const cover = lib && p.coverAssetId ? lib.assets.find((a) => a.id === p.coverAssetId) : null
              const tasksN = lib ? tasksOfLib(lib).filter((n) => n.projectId === p.id).length : 0
              const assetsN = lib ? lib.assets.filter((a) => a.projectId === p.id).length : 0
              return h('button', {
                key: p.id, type: 'button', className: ROOT + '-card', title: p.name,
                onClick: () => { if (audioRef.current) stopAudio(); setProjectId(p.id); setTaskId(null); setKindFilter('all'); setSearch(''); setError(''); setDetailId(''); setPreviewId(''); setProjectForm(null); setTaskForm(null) },
              }, [
                h('div', { key: 'thumb', className: ROOT + '-thumb', 'data-kind': 'image' }, cover ? h('img', { src: MEDIA + cover.id, alt: p.name, loading: 'lazy', draggable: false, className: ROOT + '-thumbImg' }) : h('span', { key: 'e', className: ROOT + '-coverEmpty' }, t('cover.noneShort'))),
                h('div', { key: 'title', className: ROOT + '-cardTitle' }, p.name),
                h('div', { key: 'meta', className: ROOT + '-cardMeta' }, fill(t, 'project.meta', { tasks: String(tasksN), assets: String(assetsN) })),
              ])
            })),
      ]) : null

      const projectHead = project ? h('div', { key: 'projectHead', className: ROOT + '-projectHead' }, [
        h('div', { key: 'cover', className: ROOT + '-projectCover' }, projectCover ? h('img', { src: MEDIA + projectCover.id, alt: '', draggable: false }) : h('span', { key: 'e', className: ROOT + '-coverEmpty' }, '—')),
        h('span', { key: 'name', className: ROOT + '-projectName', title: project.name }, project.name),
        h('button', { key: 'back', type: 'button', className: ROOT + '-ghost', onClick: () => { if (audioRef.current) stopAudio(); setProjectId(''); setTaskId(null); setProjectForm(null); setTaskForm(null); setError(''); setPreviewId('') } }, t('project.switch')),
      ]) : null

      const projectActions = project ? h('div', { key: 'pacts', className: ROOT + '-bar' }, [
        h('button', { key: 'cover', type: 'button', className: ROOT + '-mini', onClick: () => setCoverPicker({ kind: 'project', id: project.id, title: fill(t, 'cover.titleProject', { name: project.name }) }) }, projectCover ? t('cover.change') : t('cover.set')),
        h('button', { key: 'rename', type: 'button', className: ROOT + '-mini', onClick: () => setProjectForm({ mode: 'rename', id: project.id, name: project.name }) }, t('project.rename')),
        h('button', { key: 'del', type: 'button', className: ROOT + '-mini', disabled: projectAssetCount > 0, title: projectAssetCount > 0 ? fill(t, 'project.deleteBlocked', { n: projectAssetCount }) : t('project.delete'), onClick: () => { void deleteProject(project) } }, t('project.delete')),
      ]) : null

      const projectFormRow = projectForm ? h('div', { key: 'pform', className: ROOT + '-formRow' }, [
        h('input', { key: 'i', className: ROOT + '-input', autoFocus: true, value: projectForm.name, placeholder: t('project.namePlaceholder'),
          onChange: (e) => setProjectForm({ ...projectForm, name: e.target.value }),
          onKeyDown: (e) => { if (e.key === 'Enter') void submitProjectForm(); if (e.key === 'Escape') setProjectForm(null) } }),
        h('button', { key: 'ok', type: 'button', className: ROOT + '-primary', onClick: () => { void submitProjectForm() } }, t('project.confirm')),
        h('button', { key: 'cancel', type: 'button', className: ROOT + '-ghost', onClick: () => setProjectForm(null) }, t('project.cancel')),
      ]) : null

      const masterSection = project ? h('div', { key: 'masters' }, [
        h('div', { key: 'mh', className: ROOT + '-sectionHead' }, [
          h('span', { key: 't', className: ROOT + '-sectionTitle' }, t('task.shared')),
          h('span', { key: 'h', className: ROOT + '-sectionHint' }, ''),
          h('span', { key: 'c', className: ROOT + '-zoneCount' }, fill(t, 'count.assets', { n: String(masterAssets.length) })),
        ]),
        masterAssets.length === 0
          ? h('div', { key: 'me', className: ROOT + '-stripEmpty' }, t('empty.titleShared'))
          : h('div', { key: 'mg', className: ROOT + '-masterStrip' }, masterAssets.map((a) => {
              const playing = playingId === a.id
              return h('div', {
                key: a.id, className: ROOT + '-masterCard', title: a.title || a.filename || '',
                draggable: true,
                onDragStart: (e) => {
                  if (!e.dataTransfer) return
                  dragAssetId.current = a.id
                  e.dataTransfer.effectAllowed = 'copy'
                  e.dataTransfer.setData('text/plain', referenceText(a, lib, tRef.current))
                },
                onDragEnd: () => { dragAssetId.current = '' },
              }, [
                h('button', { key: 'thumb', type: 'button', className: ROOT + '-masterThumbBtn', title: a.title || a.filename || '', onClick: () => openAsset(a) }, [
                  cardThumb(a, t, playing),
                  playing ? h('span', { key: 'ap', className: ROOT + '-audioProg' }, h('span', { key: 'b', className: ROOT + '-audioProgBar', style: { width: playingProgress + '%' } })) : null,
                ]),
                h('button', { key: 'name', type: 'button', className: ROOT + '-masterNameBtn', title: a.title || a.filename || '', onClick: () => setDetailId(a.id) }, a.title || a.filename || t('kind.' + a.kind)),
              ])
            })),
      ]) : null

      const taskSectionHead = project ? h('div', { key: 'th', className: ROOT + '-sectionHead' }, [
        h('span', { key: 't', className: ROOT + '-sectionTitle' }, t('task.label')),
        h('span', { key: 'h', className: ROOT + '-sectionHint' }, ''),
        h('button', { key: 'new', type: 'button', className: ROOT + '-ghost', onClick: () => setTaskForm({ mode: 'create', id: '', name: '' }) }, t('task.new')),
      ]) : null

      const taskCards = !project ? null : projectTasks.length === 0
        ? h('div', { key: 'noTasks', className: ROOT + '-stripEmpty' }, t('empty.noTask'))
        : h('div', { key: 'tasks', className: ROOT + '-strip' }, projectTasks.map((n) => {
        const cover = lib && n.coverAssetId ? lib.assets.find((a) => a.id === n.coverAssetId) : null
        const count = lib ? lib.assets.filter((a) => a.taskId === n.id).length : 0
        return h('button', {
          key: n.id, type: 'button', className: ROOT + '-card ' + ROOT + '-stripCard', 'data-active': task && task.id === n.id ? 'true' : 'false', title: n.name,
          onClick: () => { if (audioRef.current) stopAudio(); setTaskId(n.id); setTaskForm(null); setKindFilter('all'); setSearch(''); setError(''); setPreviewId(''); },
        }, [
          h('div', { key: 'thumb', className: ROOT + '-thumb', 'data-kind': 'image' }, cover ? h('img', { src: MEDIA + cover.id, alt: n.name, loading: 'lazy', draggable: false, className: ROOT + '-thumbImg' }) : h('span', { key: 'e', className: ROOT + '-coverEmpty' }, t('cover.noneShort'))),
          h('div', { key: 'title', className: ROOT + '-cardTitle' }, n.name),
          h('div', { key: 'meta', className: ROOT + '-cardMeta' }, fill(t, 'task.meta', { n: String(count) })),
        ])
      }))

      const taskActions = task ? h('div', { key: 'tacts', className: ROOT + '-bar' }, [
        h('button', { key: 'cover', type: 'button', className: ROOT + '-mini', onClick: () => setCoverPicker({ kind: 'task', id: task.id, title: fill(t, 'cover.titleTask', { name: task.name }) }) }, taskCover ? t('cover.change') : t('cover.set')),
        h('button', { key: 'links', type: 'button', className: ROOT + '-mini', onClick: () => setLinksEditor(task) }, t('task.links')),
        h('button', { key: 'rn', type: 'button', className: ROOT + '-mini', onClick: () => setTaskForm({ mode: 'rename', id: task.id, name: task.name }) }, t('task.rename')),
        h('button', { key: 'dn', type: 'button', className: ROOT + '-mini', disabled: scopeAssets.length > 0, title: scopeAssets.length > 0 ? fill(t, 'task.deleteBlocked', { n: scopeAssets.length }) : t('task.delete'), onClick: () => { void deleteTask(task) } }, t('task.delete')),
      ]) : null

      const taskFormRow = taskForm ? h('div', { key: 'nform', className: ROOT + '-formRow' }, [
        h('input', { key: 'i', className: ROOT + '-input', autoFocus: true, value: taskForm.name, placeholder: t('task.namePlaceholder'),
          onChange: (e) => setTaskForm({ ...taskForm, name: e.target.value }),
          onKeyDown: (e) => { if (e.key === 'Enter') void submitTaskForm(); if (e.key === 'Escape') setTaskForm(null) } }),
        h('button', { key: 'ok', type: 'button', className: ROOT + '-primary', onClick: () => { void submitTaskForm() } }, t('project.confirm')),
        h('button', { key: 'cancel', type: 'button', className: ROOT + '-ghost', onClick: () => setTaskForm(null) }, t('project.cancel')),
      ]) : null

      const projectBlock = !project
        ? h('div', { key: 'projectPicker' }, [projectCards, projectFormRow])
        : h('div', { key: 'projectCurrent' }, [projectHead, projectActions, projectFormRow])
      const taskBlock = project ? h('div', { key: 'taskCurrent' }, [taskSectionHead, taskCards, taskFormRow]) : null

      const taskLinks = task && task.publishLinks ? PLATFORMS.filter((k) => String(task.publishLinks[k] || '').trim() !== '') : []
      const linksRow = taskLinks.length > 0 ? h('div', { key: 'tasklinks', className: ROOT + '-linksRow' }, [
        h('span', { key: 'l', className: ROOT + '-barLabel' }, t('task.links')),
        ...taskLinks.map((k) => {
          const url = String(task.publishLinks[k]).trim()
          const label = t('platform.' + k)
          return /^https?:\/\//i.test(url)
            ? h('a', { key: k, className: ROOT + '-linkChip', href: url, target: '_blank', rel: 'noreferrer', title: url }, label)
            : h('span', { key: k, className: ROOT + '-linkChip', title: url }, label)
        }),
      ]) : null

      const taskBoards = task ? boards.filter((b) => b.taskId === task.id) : []
      const boardSection = task ? h('div', { key: 'boardZone', className: ROOT + '-boardZone' }, [
        h('div', { key: 'h', className: ROOT + '-zoneHead' }, [
          h('span', { key: 't' }, t('board.title')),
          h('span', { key: 'c', className: ROOT + '-zoneCount' }, String(taskBoards.length)),
          h('button', { key: 'new', type: 'button', className: ROOT + '-mini', onClick: () => { void createBoard() } }, t('board.new')),
        ]),
        taskBoards.length === 0
          ? h('div', { key: 'e', className: ROOT + '-zoneEmpty' }, t('board.empty'))
          : h('div', { key: 'g', className: ROOT + '-boardList' }, taskBoards.map((b) => h('div', { key: b.id, className: ROOT + '-boardCard' }, [
              h('button', { key: 'open', type: 'button', className: ROOT + '-boardCardMain', title: b.title, onClick: () => setBoardId(b.id) }, [
                h('span', { key: 'n', className: ROOT + '-boardCardTitle' }, b.title || ''),
                h('span', { key: 'm', className: ROOT + '-boardCardMeta' }, fill(t, 'board.meta', { n: String(b.elementCount || 0) })),
              ]),
              h('button', { key: 'rn', type: 'button', className: ROOT + '-mini', onClick: () => { void renameBoard(b) } }, t('board.rename')),
              h('button', { key: 'del', type: 'button', className: ROOT + '-mini', onClick: () => { void deleteBoard(b) } }, t('board.delete')),
            ]))),
      ]) : null

      const taskPageHead = task ? h('div', { key: 'taskHead', className: ROOT + '-projectHead' }, [
        h('button', { key: 'back', type: 'button', className: ROOT + '-ghost', onClick: () => { if (audioRef.current) stopAudio(); setTaskId(null); setTaskForm(null); setKindFilter('all'); setSearch(''); setError(''); setDetailId(''); setPreviewId('') } }, t('task.back')),
        h('div', { key: 'cover', className: ROOT + '-projectCover' }, taskCover ? h('img', { src: MEDIA + taskCover.id, alt: '', draggable: false }) : h('span', { key: 'e', className: ROOT + '-coverEmpty' }, '—')),
        h('span', { key: 'name', className: ROOT + '-projectName', title: task.name }, task.name),
      ]) : null

      const taskPage = task && project ? h('div', { key: 'taskPage' }, [taskPageHead, taskActions, taskFormRow, linksRow]) : null
      const pageBlocks = task && project ? [taskPage] : [projectBlock, masterSection, taskBlock]

      const tabs = task ? h('div', { key: 'tabs', className: ROOT + '-tabs' }, ['all'].concat(KINDS).map((kind) => h('button', {
        key: kind, type: 'button', className: ROOT + '-tab', 'data-active': kindFilter === kind ? 'true' : 'false',
        onClick: () => setKindFilter(kind),
      }, t('kind.' + kind) + ' ' + String(counts[kind] || 0)))) : null

      const filters = task ? h('div', { key: 'filters', className: ROOT + '-filters' }, [
        h('input', { key: 'q', type: 'search', className: ROOT + '-search', placeholder: t('search.placeholder'), value: search, onChange: (e) => setSearch(e.target.value) }),
      ]) : null

      let body = null
      if (loading) {
        body = h('div', { key: 'loading', className: ROOT + '-empty' }, '…')
      } else if (!project) {
        body = h('div', { key: 'pickProject', className: ROOT + '-empty' }, t('project.selectHint'))
      } else if (!task) {
        body = h('div', { key: 'pickTask', className: ROOT + '-empty' }, projectTasks.length === 0 ? t('empty.noTask') : t('empty.selectTask'))
      } else if (visible.length === 0 && (kindFilter !== 'all' || search.trim() !== '')) {
        body = h('div', { key: 'empty', className: ROOT + '-empty' }, [
          h('span', { key: 't', className: ROOT + '-emptyTitle' }, t('empty.filtered')),
        ])
      } else {
        const zone = (key, title, list, emptyText) => h('div', { key: 'zone_' + key }, [
          h('div', { key: 'h', className: ROOT + '-zoneHead' }, [
            h('span', { key: 't' }, title),
            h('span', { key: 'c', className: ROOT + '-zoneCount' }, String(list.length)),
          ]),
          list.length === 0
            ? h('div', { key: 'e', className: ROOT + '-zoneEmpty' }, emptyText)
            : h('div', { key: 'g', className: ROOT + '-grid' }, list.map((a) => renderAssetCard(a))),
        ])
        const draftVisible = visible.filter((a) => a.status !== 'approved')
        const finalVisible = visible.filter((a) => a.status === 'approved')
        body = h('div', { key: 'zones' }, [
          boardSection,
          zone('final', t('zone.final'), finalVisible, t('zone.emptyFinal')),
          zone('draft', t('zone.draft'), draftVisible, t('zone.emptyDraft')),
          scopeAssets.length === 0 ? h('div', { key: 'zoneHint', className: ROOT + '-zoneEmpty' }, t('empty.body')) : null,
        ])
      }

      const foot = h('div', { key: 'foot', className: ROOT + '-foot' }, [
        h('input', { key: 'file', ref: fileInput, type: 'file', multiple: true, accept: 'image/*,audio/*,video/*,.txt,.md,.markdown,.srt', style: { display: 'none' },
          onChange: (e) => { const picked = e.target.files ? Array.from(e.target.files) : []; e.target.value = ''; if (picked.length > 0) void uploadFiles(picked) } }),
        h('button', { key: 'add', type: 'button', className: ROOT + '-primary', disabled: !!busy || !project || !task, onClick: () => { if (fileInput.current) fileInput.current.click() } }, t('add.files')),
        h('button', { key: 'text', type: 'button', className: ROOT + '-ghost', disabled: !!busy || !project || !task, onClick: () => setScriptEditor({ mode: 'create', title: '', text: '' }) }, t('add.script')),
        h('span', { key: 'hint', className: ROOT + '-footHint' }, busy !== '' ? busy : (!project ? t('project.selectHint') : (!task ? (projectTasks.length === 0 ? t('empty.noTask') : t('empty.selectTask')) : fill(t, 'foot.target', { project: project.name, bucket: task.name }) + ' · ' + t('add.dropHint')))),
      ])

      return h('div', {
        className: ROOT,
        onDragEnter: (e) => { if (isEditableTarget(e) || dragAssetId.current !== '' || !hasPayload(e)) return; e.preventDefault(); dragDepth.current += 1; setDragOver(true) },
        onDragOver: (e) => { if (isEditableTarget(e) || dragAssetId.current !== '' || !hasPayload(e)) return; e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy' },
        onDragLeave: (e) => { if (isEditableTarget(e) || dragAssetId.current !== '' || !hasPayload(e)) return; dragDepth.current = Math.max(0, dragDepth.current - 1); if (dragDepth.current === 0) setDragOver(false) },
        onDrop: (e) => {
          if (isEditableTarget(e)) return
          if (dragAssetId.current !== '') { e.preventDefault(); dragAssetId.current = ''; return }
          if (!hasPayload(e)) return
          e.preventDefault(); dragDepth.current = 0; setDragOver(false)
          const dt = e.dataTransfer
          if (!dt) return
          const files = dt.files && dt.files.length > 0 ? Array.from(dt.files) : []
          if (files.length > 0) { void uploadFiles(files); return }
          const urls = urlsFromTransfer(dt)
          if (urls.length > 0) { void importFromUrls(urls); return }
          let plain = ''
          try { plain = String(dt.getData('text/plain') || '') } catch { plain = '' }
          if (plain.trim() !== '') { void importDroppedText(plain); return }
          setError(tRef.current('error.dropUrl'))
        },
      }, [
        h('style', { key: 'css' }, CSS),
        header,
        ...pageBlocks,
        tabs,
        filters,
        error !== '' ? h('div', { key: 'err', className: ROOT + '-err', role: 'alert' }, [h('span', { key: 't' }, error + (error.includes(t('error.dropType')) || error.includes(t('error.drop')) ? ' · ' + t('error.dropHint') : '')), h('button', { key: 'x', type: 'button', className: ROOT + '-errX', onClick: () => setError('') }, t('error.dismiss'))]) : null,
        notice !== '' ? h('div', { key: 'notice', className: ROOT + '-notice', role: 'status' }, notice) : null,
        h('div', { key: 'body', className: ROOT + '-body' }, body),
        foot,
        dragOver ? h('div', { key: 'drop', className: ROOT + '-drop' }, t('add.dropHint')) : null,
        coverPicker && lib ? h(CoverModal, {
          key: 'cover_' + coverPicker.kind + '_' + coverPicker.id,
          title: coverPicker.title, t: t,
          images: lib.assets.filter((a) => {
            if (a.kind !== 'image') return false
            if (coverPicker.kind === 'project') return a.projectId === coverPicker.id
            return a.projectId === (project ? project.id : '') && (a.taskId === '' || a.taskId === coverPicker.id)
          }).sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''))),
          currentId: coverPicker.kind === 'project'
            ? (((lib.projects.find((p) => p.id === coverPicker.id) || {}).coverAssetId) || '')
            : (((lib.tasks.find((n) => n.id === coverPicker.id) || {}).coverAssetId) || ''),
          onClose: () => setCoverPicker(null),
          onSave: async (assetId) => {
            if (coverPicker.kind === 'project') await act({ action: 'project.setCover', id: coverPicker.id, assetId: assetId })
            else await act({ action: 'task.setCover', id: coverPicker.id, assetId: assetId })
            flash(assetId ? tRef.current('notice.coverSaved') : tRef.current('notice.coverCleared'))
            setCoverPicker(null)
          },
        }) : null,
        previewAsset ? h(PreviewModal, {
          key: 'preview_' + previewAsset.id,
          asset: previewAsset, t: t,
          onClose: () => setPreviewId(''),
          onDetail: (asset) => { setPreviewId(''); setDetailId(asset.id) },
        }) : null,
        detailAsset ? h(DetailModal, {
          key: 'detail_' + detailAsset.id,
          asset: detailAsset, projects: projects, tasks: tasksOfLib(lib), t: t,
          onClose: () => setDetailId(''),
          onPatch: patchAsset,
          onDelete: deleteAsset,
          onReference: insertReference,
          onEditScript: (asset) => { setDetailId(''); setScriptEditor({ mode: 'edit', id: asset.id, title: asset.title, text: asset.text || '' }) },
        }) : null,
        linksEditor ? h(LinksModal, {
          key: 'links_' + linksEditor.id,
          task: linksEditor, t: t,
          onClose: () => setLinksEditor(null),
          onSave: async (links) => {
            await act({ action: 'task.update', id: linksEditor.id, publishLinks: links })
            flash(tRef.current('notice.linksSaved'))
            setLinksEditor(null)
          },
        }) : null,
        scriptEditor ? h(ScriptEditor, {
          key: 'script_' + scriptEditor.mode + '_' + (scriptEditor.id || 'new'),
          editor: scriptEditor, t: t,
          onClose: () => setScriptEditor(null),
          onSave: async (title, text) => {
            if (scriptEditor.mode === 'create') {
              await act({ action: 'text.create', projectId: project ? project.id : '', taskId: bucketId, title: title, text: text })
            } else {
              await act({ action: 'text.update', id: scriptEditor.id, title: title, text: text })
            }
            flash(tRef.current('notice.scriptSaved'))
            setScriptEditor(null)
          },
        }) : null,
        boardId !== '' && lib && project && task ? h(BoardEditor, {
          key: 'board_' + boardId,
          boardId: boardId, t: t, project: project, task: task,
          images: lib.assets.filter((a) => a.kind === 'image' && a.projectId === project.id && (a.taskId === '' || a.taskId === task.id)),
          onToast: flash,
          onExported: (payload) => { if (live.current && payload.library) setLib(payload.library); if (live.current && Array.isArray(payload.boards)) setBoards(payload.boards) },
          onClose: () => { setBoardId(''); void load(true) },
        }) : null,
      ])
    }

    /* --------------------------------- board --------------------------------- */

    const BOARD_TOOLS = ['select', 'pen', 'line', 'arrow', 'rect', 'ellipse', 'text', 'image']
    const BOARD_COLORS = ['#1f2328', '#e5484d', '#3b82f6', '#16a34a', '#f59e0b']

    function boardNewElId() { return 'e_' + Math.random().toString(36).slice(2, 10) }
    function boardHitPoint(svg, event, vw, vh) {
      const rect = svg.getBoundingClientRect()
      const scale = Math.min(rect.width / vw, rect.height / vh) || 1
      const offX = (rect.width - vw * scale) / 2
      const offY = (rect.height - vh * scale) / 2
      const x = (event.clientX - rect.left - offX) / scale
      const y = (event.clientY - rect.top - offY) / scale
      return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]
    }
    function boardArrowHead(el) {
      const a = Math.atan2(el.y2 - el.y1, el.x2 - el.x1)
      const len = Math.max(16, (el.width || 4) * 4.5)
      return [[el.x2, el.y2], [el.x2 - len * Math.cos(a - 0.42), el.y2 - len * Math.sin(a - 0.42)], [el.x2 - len * Math.cos(a + 0.42), el.y2 - len * Math.sin(a + 0.42)]]
    }
    function boardBBox(el) {
      if (!el) return null
      if (el.type === 'stroke') {
        let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity
        for (const p of el.points || []) { x1 = Math.min(x1, p[0]); y1 = Math.min(y1, p[1]); x2 = Math.max(x2, p[0]); y2 = Math.max(y2, p[1]) }
        if (!Number.isFinite(x1)) return null
        return { x: x1, y: y1, w: Math.max(2, x2 - x1), h: Math.max(2, y2 - y1) }
      }
      if (el.type === 'line' || el.type === 'arrow') return { x: Math.min(el.x1, el.x2), y: Math.min(el.y1, el.y2), w: Math.abs(el.x2 - el.x1), h: Math.abs(el.y2 - el.y1) }
      if (el.type === 'rect' || el.type === 'ellipse' || el.type === 'image') return { x: el.x, y: el.y, w: el.w, h: el.h }
      if (el.type === 'text') return { x: el.x, y: el.y, w: Math.max(el.size, String(el.text || '').length * el.size * 0.96), h: el.size * 1.25 }
      return null
    }
    function boardMove(el, dx, dy) {
      if (el.type === 'stroke') return { ...el, points: el.points.map((p) => [Math.round((p[0] + dx) * 10) / 10, Math.round((p[1] + dy) * 10) / 10]) }
      if (el.type === 'line' || el.type === 'arrow') return { ...el, x1: el.x1 + dx, y1: el.y1 + dy, x2: el.x2 + dx, y2: el.y2 + dy }
      return { ...el, x: (el.x || 0) + dx, y: (el.y || 0) + dy }
    }
    function boardRenderEl(el) {
      if (el.type === 'stroke') return [h('polyline', { key: el.id, points: (el.points || []).map((p) => p[0] + ',' + p[1]).join(' '), fill: 'none', stroke: el.color, strokeWidth: el.width, strokeLinecap: 'round', strokeLinejoin: 'round', pointerEvents: 'none' })]
      if (el.type === 'line') return [h('line', { key: el.id, x1: el.x1, y1: el.y1, x2: el.x2, y2: el.y2, stroke: el.color, strokeWidth: el.width, strokeLinecap: 'round', pointerEvents: 'none' })]
      if (el.type === 'arrow') {
        return [
          h('line', { key: el.id + '_l', x1: el.x1, y1: el.y1, x2: el.x2, y2: el.y2, stroke: el.color, strokeWidth: el.width, strokeLinecap: 'round', pointerEvents: 'none' }),
          h('polygon', { key: el.id + '_h', points: boardArrowHead(el).map((p) => p[0] + ',' + p[1]).join(' '), fill: el.color, pointerEvents: 'none' }),
        ]
      }
      if (el.type === 'rect') return [h('rect', { key: el.id, x: el.x, y: el.y, width: el.w, height: el.h, rx: 8, fill: el.fill || 'none', stroke: el.color, strokeWidth: el.width, pointerEvents: 'none' })]
      if (el.type === 'ellipse') return [h('ellipse', { key: el.id, cx: el.x + el.w / 2, cy: el.y + el.h / 2, rx: el.w / 2, ry: el.h / 2, fill: el.fill || 'none', stroke: el.color, strokeWidth: el.width, pointerEvents: 'none' })]
      if (el.type === 'text') return [h('text', { key: el.id, x: el.x, y: el.y, fill: el.color, fontSize: el.size, fontFamily: '-apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI",sans-serif', fontWeight: 600, dominantBaseline: 'hanging', pointerEvents: 'none' }, el.text)]
      if (el.type === 'image') return [h('image', { key: el.id, href: MEDIA + el.assetId, x: el.x, y: el.y, width: el.w, height: el.h, preserveAspectRatio: 'xMidYMid meet', pointerEvents: 'none' })]
      return []
    }

    function BoardEditor(props) {
      const t = props.t
      const boardId = props.boardId
      const [board, setBoard] = useState(null)
      const [title, setTitle] = useState('')
      const [els, setEls] = useState([])
      const [tool, setTool] = useState('select')
      const [color, setColor] = useState('#e5484d')
      const [strokeW, setStrokeW] = useState(4)
      const [selectedId, setSelectedId] = useState('')
      const [draft, setDraft] = useState(null)
      const [rev, setRev] = useState(0)
      const [status, setStatus] = useState('')
      const [error, setError] = useState('')
      const [pickImage, setPickImage] = useState(false)
      const [exporting, setExporting] = useState(false)
      const svgRef = useRef(null)
      const undoRef = useRef([])
      const redoRef = useRef([])
      const dragRef = useRef(null)
      const elsRef = useRef([])
      elsRef.current = els
      const titleRef = useRef('')
      titleRef.current = title
      const draftRef = useRef(null)
      draftRef.current = draft
      const baseRef = useRef('')
      const saveTimer = useRef(null)
      const savingRef = useRef(false)
      const vw = board ? board.width : 1600
      const vh = board ? board.height : 1000

      const bump = useCallback(() => setRev((x) => x + 1), [])
      const applyLoaded = useCallback((b) => {
        undoRef.current = []
        redoRef.current = []
        setBoard(b)
        setTitle(b.title || '')
        setEls(b.elements || [])
        baseRef.current = b.updatedAt || ''
        setSelectedId('')
        setDraft(null)
        setStatus('saved')
        setError('')
        dragRef.current = null
      }, [])
      const loadBoard = useCallback(async () => {
        const res = await fetch(API + '/boards?boardId=' + encodeURIComponent(boardId))
        const p = await res.json().catch(() => ({}))
        if (!res.ok || p.ok !== true) throw new Error(p.message || ('HTTP ' + res.status))
        applyLoaded(p.board)
      }, [boardId, applyLoaded])
      const reload = useCallback(async () => { try { await loadBoard() } catch (e) { setError(String((e && e.message) || e)) } }, [loadBoard])

      useEffect(() => {
        let alive = true
        fetch(API + '/boards?boardId=' + encodeURIComponent(boardId)).then((res) => res.json()).then((p) => {
          if (!alive) return
          if (p.ok !== true) throw new Error(p.message || 'load failed')
          applyLoaded(p.board)
        }).catch((e) => { if (alive) setError(String((e && e.message) || e)) })
        return () => {
          alive = false
          if (saveTimer.current) clearTimeout(saveTimer.current)
        }
      }, [boardId, applyLoaded])

      const doSave = useCallback(async () => {
        if (savingRef.current) return
        savingRef.current = true
        setStatus('saving')
        try {
          const res = await fetch(API + '/boards', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'save', boardId: boardId, title: titleRef.current, elements: elsRef.current, baseUpdatedAt: baseRef.current }) })
          const p = await res.json().catch(() => ({}))
          if (!res.ok || p.ok !== true) throw new Error(p.message || ('HTTP ' + res.status))
          baseRef.current = p.result.board.updatedAt
          setStatus('saved')
        } catch (e) {
          setStatus('error:' + String((e && e.message) || e))
        } finally {
          savingRef.current = false
        }
      }, [boardId])

      useEffect(() => {
        if (rev === 0) return undefined
        if (saveTimer.current) clearTimeout(saveTimer.current)
        setStatus('dirty')
        const run = () => {
          if (savingRef.current) { saveTimer.current = setTimeout(run, 300); return }
          void doSave()
        }
        saveTimer.current = setTimeout(run, 900)
        return () => { if (saveTimer.current) clearTimeout(saveTimer.current) }
      }, [rev, doSave])

      const commit = useCallback((next, nextSelected) => {
        undoRef.current.push(elsRef.current)
        if (undoRef.current.length > 60) undoRef.current.shift()
        redoRef.current = []
        setEls(next)
        if (nextSelected !== undefined) setSelectedId(nextSelected)
        bump()
      }, [bump])
      const undo = useCallback(() => {
        if (undoRef.current.length === 0) return
        const prev = undoRef.current.pop()
        redoRef.current.push(elsRef.current)
        setEls(prev)
        setSelectedId('')
        bump()
      }, [bump])
      const redo = useCallback(() => {
        if (redoRef.current.length === 0) return
        const next = redoRef.current.pop()
        undoRef.current.push(elsRef.current)
        setEls(next)
        setSelectedId('')
        bump()
      }, [bump])
      const deleteSelected = useCallback(() => {
        if (!selectedId) return
        commit(elsRef.current.filter((el) => el.id !== selectedId), '')
      }, [selectedId, commit])
      const clearBoard = useCallback(() => {
        if (elsRef.current.length === 0) return
        if (!window.confirm(t('board.confirmClear'))) return
        commit([], '')
      }, [commit, t])

      const placeText = (x, y) => {
        const text = window.prompt(t('board.textPrompt'), '')
        if (text === null) return
        const trimmed = text.trim()
        if (trimmed === '') return
        const el = { id: boardNewElId(), type: 'text', x: x, y: y, text: trimmed, color: color, size: 36 }
        commit(elsRef.current.concat([el]), el.id)
      }
      const addImage = (asset) => {
        const aw = asset.width || 0
        const ah = asset.height || 0
        const w = 460
        const h = aw > 0 && ah > 0 ? Math.round(w * ah / aw) : 320
        const count = elsRef.current.length
        const el = { id: boardNewElId(), type: 'image', assetId: asset.id, x: 100 + (count % 5) * 28, y: 60 + (count % 4) * 28, w: w, h: h }
        commit(elsRef.current.concat([el]), el.id)
        setPickImage(false)
        setTool('select')
      }

      const onSvgPointerDown = (event) => {
        if (event.button !== undefined && event.button !== 0) return
        if (!board) return
        const [x, y] = boardHitPoint(svgRef.current, event, vw, vh)
        if (tool === 'select') { setSelectedId(''); return }
        if (tool === 'text') { placeText(x, y); return }
        if (tool === 'pen') {
          dragRef.current = { mode: 'pen', points: [[x, y]], color: color, width: strokeW }
          setDraft({ id: 'draft', type: 'stroke', points: [[x, y]], color: color, width: strokeW })
        } else if (tool === 'line' || tool === 'arrow') {
          dragRef.current = { mode: 'shape', type: tool, x1: x, y1: y, color: color, width: strokeW }
          setDraft({ id: 'draft', type: tool, x1: x, y1: y, x2: x, y2: y, color: color, width: strokeW })
        } else if (tool === 'rect' || tool === 'ellipse') {
          dragRef.current = { mode: 'box', type: tool, x: x, y: y, color: color, width: strokeW }
          setDraft({ id: 'draft', type: tool, x: x, y: y, w: 1, h: 1, fill: '', color: color, width: strokeW })
        }
        try { svgRef.current.setPointerCapture(event.pointerId) } catch {}
      }

      const startMove = (event, el) => {
        if (tool !== 'select') return
        event.stopPropagation()
        const [x, y] = boardHitPoint(svgRef.current, event, vw, vh)
        if (selectedId !== el.id) setSelectedId(el.id)
        dragRef.current = { mode: 'move', id: el.id, lastX: x, lastY: y, before: elsRef.current }
        try { svgRef.current.setPointerCapture(event.pointerId) } catch {}
      }
      const startResize = (event, el) => {
        if (tool !== 'select' || el.type !== 'image') return
        event.stopPropagation()
        const [x, y] = boardHitPoint(svgRef.current, event, vw, vh)
        dragRef.current = { mode: 'resize', id: el.id, startX: x, startY: y, w: el.w, h: el.h, before: elsRef.current }
        try { svgRef.current.setPointerCapture(event.pointerId) } catch {}
      }
      const editText = (event, el) => {
        if (tool !== 'select' || el.type !== 'text') return
        event.stopPropagation()
        const text = window.prompt(t('board.textPrompt'), el.text || '')
        if (text === null) return
        const trimmed = text.trim()
        if (trimmed === '') return
        commit(elsRef.current.map((x) => (x.id === el.id ? { ...x, text: trimmed } : x)), el.id)
      }

      const onPointerMove = (event) => {
        const d = dragRef.current
        if (!d) return
        const [x, y] = boardHitPoint(svgRef.current, event, vw, vh)
        if (d.mode === 'pen') {
          const last = d.points[d.points.length - 1]
          if (Math.abs(x - last[0]) + Math.abs(y - last[1]) < 2) return
          d.points = d.points.concat([[x, y]])
          setDraft({ id: 'draft', type: 'stroke', points: d.points, color: d.color, width: d.width })
        } else if (d.mode === 'shape') {
          setDraft({ id: 'draft', type: d.type, x1: d.x1, y1: d.y1, x2: x, y2: y, color: d.color, width: d.width })
        } else if (d.mode === 'box') {
          setDraft({ id: 'draft', type: d.type, x: Math.min(x, d.x), y: Math.min(y, d.y), w: Math.max(2, Math.abs(x - d.x)), h: Math.max(2, Math.abs(y - d.y)), fill: '', color: d.color, width: d.width })
        } else if (d.mode === 'move') {
          const dx = x - d.lastX
          const dy = y - d.lastY
          if (dx === 0 && dy === 0) return
          d.lastX = x
          d.lastY = y
          setEls(elsRef.current.map((el) => (el.id === d.id ? boardMove(el, dx, dy) : el)))
        } else if (d.mode === 'resize') {
          const nextW = Math.max(40, d.w + (x - d.startX))
          const nextH = Math.max(40, d.h + (y - d.startY))
          setEls(elsRef.current.map((el) => (el.id === d.id ? { ...el, w: Math.round(nextW), h: Math.round(nextH) } : el)))
        }
      }
      const onPointerUp = () => {
        const d = dragRef.current
        if (!d) return
        dragRef.current = null
        if (d.mode === 'pen' || d.mode === 'shape' || d.mode === 'box') {
          const el = draftRef.current
          setDraft(null)
          if (el && (d.mode !== 'pen' || (el.points && el.points.length > 1))) {
            const added = { ...el, id: boardNewElId() }
            commit(elsRef.current.concat([added]), added.id)
          }
        } else if (d.mode === 'move' || d.mode === 'resize') {
          undoRef.current.push(d.before)
          if (undoRef.current.length > 60) undoRef.current.shift()
          redoRef.current = []
          setSelectedId(d.id)
          bump()
        }
      }

      useEffect(() => {
        const onKey = (event) => {
          const target = event.target
          const tag = target && target.tagName ? String(target.tagName).toLowerCase() : ''
          const editing = tag === 'input' || tag === 'textarea' || (target && target.isContentEditable)
          if (event.key === 'Escape') {
            if (dragRef.current) { dragRef.current = null; setDraft(null) } else if (selectedId) setSelectedId('')
            return
          }
          if (editing) return
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) redo(); else undo(); return }
          if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId) { event.preventDefault(); deleteSelected() }
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [selectedId, undo, redo, deleteSelected])

      const requestClose = async () => {
        if (saveTimer.current) clearTimeout(saveTimer.current)
        let wait = 0
        while (savingRef.current && wait < 1500) { await new Promise((r) => setTimeout(r, 100)); wait += 100 }
        if (rev > 0 && status !== 'saved') { try { await doSave() } catch (e) {} }
        props.onClose()
      }

      const exportPng = async () => {
        if (!board || exporting) return
        setExporting(true)
        setError('')
        try {
          const canvas = document.createElement('canvas')
          canvas.width = vw
          canvas.height = vh
          const ctx = canvas.getContext('2d')
          ctx.fillStyle = '#f7f4ec'
          ctx.fillRect(0, 0, vw, vh)
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          for (const el of elsRef.current) {
            if (el.type === 'stroke') {
              ctx.strokeStyle = el.color
              ctx.lineWidth = el.width
              ctx.beginPath()
              el.points.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]) })
              ctx.stroke()
            } else if (el.type === 'line' || el.type === 'arrow') {
              ctx.strokeStyle = el.color
              ctx.lineWidth = el.width
              ctx.beginPath()
              ctx.moveTo(el.x1, el.y1)
              ctx.lineTo(el.x2, el.y2)
              ctx.stroke()
              if (el.type === 'arrow') {
                const head = boardArrowHead(el)
                ctx.fillStyle = el.color
                ctx.beginPath()
                head.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]) })
                ctx.closePath()
                ctx.fill()
              }
            } else if (el.type === 'rect') {
              if (el.fill) { ctx.fillStyle = el.fill; ctx.fillRect(el.x, el.y, el.w, el.h) }
              ctx.strokeStyle = el.color
              ctx.lineWidth = el.width
              ctx.strokeRect(el.x, el.y, el.w, el.h)
            } else if (el.type === 'ellipse') {
              ctx.beginPath()
              ctx.ellipse(el.x + el.w / 2, el.y + el.h / 2, el.w / 2, el.h / 2, 0, 0, Math.PI * 2)
              if (el.fill) { ctx.fillStyle = el.fill; ctx.fill() }
              ctx.strokeStyle = el.color
              ctx.lineWidth = el.width
              ctx.stroke()
            } else if (el.type === 'text') {
              ctx.fillStyle = el.color
              ctx.font = '600 ' + el.size + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif'
              ctx.textBaseline = 'top'
              ctx.fillText(el.text, el.x, el.y)
            } else if (el.type === 'image') {
              const img = await new Promise((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = () => reject(new Error('image load failed')); im.src = MEDIA + el.assetId })
              const iw = img.naturalWidth || img.width || 1
              const ih = img.naturalHeight || img.height || 1
              const sc = Math.min(el.w / iw, el.h / ih)
              const dw = iw * sc
              const dh = ih * sc
              ctx.drawImage(img, el.x + (el.w - dw) / 2, el.y + (el.h - dh) / 2, dw, dh)
            }
          }
          const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
          if (!blob) throw new Error('toBlob failed')
          const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
          const safeTitle = (titleRef.current || '画板').replace(/[\\/:*?"<>|]/g, '_').slice(0, 40)
          const filename = '画板_' + safeTitle + '_' + stamp + '.png'
          const q = new URLSearchParams({ projectId: props.project.id, taskId: props.task.id, filename: filename, title: '画板｜' + (titleRef.current || '未命名画板'), kind: 'image' })
          const res = await fetch(API + '/upload?' + q.toString(), { method: 'POST', headers: { 'content-type': 'image/png' }, body: blob })
          const p = await res.json().catch(() => ({}))
          if (!res.ok || p.ok !== true) throw new Error(p.message || ('HTTP ' + res.status))
          if (props.onExported) props.onExported(p)
          if (props.onToast) props.onToast(t('board.exported'))
        } catch (e) {
          setError(t('board.exportFailed').replace('{msg}', String((e && e.message) || e)))
        } finally {
          setExporting(false)
        }
      }

      const selectedEl = selectedId ? els.find((el) => el.id === selectedId) || null : null
      const statusText = status === 'saving' ? t('board.saving') : status === 'saved' ? t('board.saved') : status === 'dirty' ? t('board.dirty') : status.indexOf('error:') === 0 ? t('board.saveFailed').replace('{msg}', status.slice(6)) : ''
      const selBox = selectedEl ? boardBBox(selectedEl) : null

      return h('div', { className: ROOT + '-boardOverlay', onClick: (e) => { if (e.target === e.currentTarget) void requestClose() } }, [
        h('div', { key: 'win', className: ROOT + '-boardWin', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('board.title') }, [
          h('div', { key: 'top', className: ROOT + '-boardTop' }, [
            h('span', { key: 'lbl', className: ROOT + '-boardLabel' }, t('board.title')),
            h('input', { key: 'title', className: ROOT + '-boardTitleInput', value: title, placeholder: t('board.titlePlaceholder'), onChange: (e) => { setTitle(e.target.value); bump() } }),
            h('span', { key: 'st', className: ROOT + '-boardStatus' }, statusText),
            status.indexOf('error:') === 0 ? h('button', { key: 'reload', type: 'button', className: ROOT + '-mini', onClick: () => { void reload() } }, t('board.reload')) : null,
            h('span', { key: 'sp', style: { flex: 1 } }),
            h('button', { key: 'exp', type: 'button', className: ROOT + '-primary', disabled: exporting || !board, onClick: () => { void exportPng() } }, exporting ? t('board.exporting') : t('board.export')),
            h('button', { key: 'close', type: 'button', className: ROOT + '-ghost', onClick: () => { void requestClose() } }, t('board.close')),
          ]),
          h('div', { key: 'bar', className: ROOT + '-boardBar' }, [
            ...BOARD_TOOLS.map((k) => h('button', { key: k, type: 'button', className: ROOT + '-boardTool', 'data-active': tool === k ? 'true' : 'false', onClick: () => { setTool(k); setSelectedId(''); setPickImage(k === 'image') } }, t('board.tool.' + k))),
            h('span', { key: 'sep1', className: ROOT + '-boardSep' }),
            ...BOARD_COLORS.map((c) => h('button', { key: c, type: 'button', className: ROOT + '-boardSwatch', 'data-active': color === c ? 'true' : 'false', style: { background: c }, title: c, onClick: () => setColor(c) })),
            h('span', { key: 'sep2', className: ROOT + '-boardSep' }),
            h('span', { key: 'wl', className: ROOT + '-boardLabel' }, t('board.width')),
            ...[2, 4, 7, 11].map((w) => h('button', { key: 'w' + w, type: 'button', className: ROOT + '-boardTool', 'data-active': strokeW === w ? 'true' : 'false', onClick: () => setStrokeW(w) }, String(w))),
            h('span', { key: 'sp', style: { flex: 1 } }),
            h('button', { key: 'undo', type: 'button', className: ROOT + '-boardTool', disabled: undoRef.current.length === 0, onClick: undo }, t('board.undo')),
            h('button', { key: 'redo', type: 'button', className: ROOT + '-boardTool', disabled: redoRef.current.length === 0, onClick: redo }, t('board.redo')),
            h('button', { key: 'del', type: 'button', className: ROOT + '-boardTool', disabled: !selectedId, onClick: deleteSelected }, t('board.deleteSel')),
            h('button', { key: 'clr', type: 'button', className: ROOT + '-boardTool', disabled: els.length === 0, onClick: clearBoard }, t('board.clear')),
          ]),
          pickImage ? h('div', { key: 'picker', className: ROOT + '-boardImagePicker' }, [
            h('span', { key: 'l', className: ROOT + '-boardLabel' }, t('board.imagePicker')),
            props.images.length === 0 ? h('span', { key: 'e', className: ROOT + '-boardStatus' }, t('board.imageEmpty')) :
              props.images.map((a) => h('button', { key: a.id, type: 'button', className: ROOT + '-boardImageItem', title: a.title || a.filename, onClick: () => addImage(a) }, [
                h('img', { key: 't', src: MEDIA + a.id, alt: '', draggable: false }),
                h('span', { key: 'n' }, String(a.title || a.filename || '').slice(0, 12)),
              ])),
            h('button', { key: 'x', type: 'button', className: ROOT + '-mini', onClick: () => setPickImage(false) }, t('board.imageClose')),
          ]) : null,
          error !== '' ? h('div', { key: 'err', className: ROOT + '-err', role: 'alert' }, error) : null,
          h('div', { key: 'stage', className: ROOT + '-boardStage' }, [
            board ? h('svg', {
              key: 'svg', ref: svgRef, className: ROOT + '-boardSvg', viewBox: '0 0 ' + vw + ' ' + vh, preserveAspectRatio: 'xMidYMid meet',
              style: { cursor: tool === 'select' ? 'default' : tool === 'text' ? 'text' : 'crosshair' },
              onPointerDown: onSvgPointerDown, onPointerMove: onPointerMove, onPointerUp: onPointerUp, onPointerCancel: onPointerUp,
            }, [
              ...els.map((el) => h('g', { key: el.id, style: { pointerEvents: tool === 'select' ? 'auto' : 'none', cursor: tool === 'select' ? 'move' : 'default' }, onPointerDown: (ev) => startMove(ev, el), onDoubleClick: (ev) => editText(ev, el) }, boardRenderEl(el))),
              draft ? h('g', { key: 'draft', style: { pointerEvents: 'none' } }, boardRenderEl(draft)) : null,
              selBox ? h('rect', { key: 'selbox', x: selBox.x - 8, y: selBox.y - 8, width: Math.max(20, selBox.w + 16), height: Math.max(20, selBox.h + 16), fill: 'none', stroke: '#2563eb', strokeWidth: 2, strokeDasharray: '8 6', pointerEvents: 'none' }) : null,
              selectedEl && selectedEl.type === 'image' ? h('rect', { key: 'handle', x: selectedEl.x + selectedEl.w - 9, y: selectedEl.y + selectedEl.h - 9, width: 18, height: 18, rx: 3, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2, style: { cursor: 'nwse-resize' }, onPointerDown: (ev) => startResize(ev, selectedEl) }) : null,
            ]) : h('div', { key: 'loading', className: ROOT + '-boardStatus' }, '…'),
          ]),
          h('div', { key: 'hint', className: ROOT + '-boardHint' }, t('board.hint')),
        ]),
      ])
    }

    /* --------------------------------- artwork -------------------------------- */

    function Glyph(props) {
      const size = props.size || 16
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { display: 'block' } }, [
        h('rect', { key: 'a', x: 1.5, y: 3, width: 13, height: 10, rx: 2, stroke: 'currentColor', strokeWidth: 1.3 }),
        h('path', { key: 'b', d: 'M6.6 6.2l3.4 1.8-3.4 1.8V6.2z', fill: 'currentColor' }),
        h('path', { key: 'c', d: 'M4.2 1.6v2.6M11.8 1.6v2.6', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }),
      ])
    }

    function VideoAssetsTitle(props) {
      const t = translator(props)
      return h(React.Fragment, null, [
        h('span', { key: 'icon', style: { display: 'inline-flex', marginInlineEnd: 6 } }, h(Glyph, { size: 14 })),
        h('span', { key: 'label' }, t('tab.title')),
      ])
    }

    /* ---------------------------------- apply --------------------------------- */

    return {
      inject: ['slots', 'sidebarRightTabs', 'sidebarRight', 'locale'],
      apply(ctx) {
        const tr = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'ai-creation-studio: dictionaries')
        const definition = {
          id: PKG,
          kind: KIND,
          priority: 'extension',
          title: () => tr('tab.title'),
          guide: [{
            id: 'ai-creation-studio',
            order: 46,
            title: () => tr('guide.title'),
            description: () => tr('guide.description'),
            icon: Glyph,
          }],
        }
        ctx.effect(() => {
          const disposers = []
          disposers.push(ctx.sidebarRightTabs.register(definition))
          disposers.push(ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab',
            key: PKG,
            locale: NS,
            inject: (sessionId) => ({ sessionId: sessionId }),
          }, VideoAssetsPanel)))
          disposers.push(ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab.title',
            key: PKG,
            locale: NS,
          }, VideoAssetsTitle)))
          return () => {
            for (let i = disposers.length - 1; i >= 0; i -= 1) {
              try { disposers[i]() } catch { /* keep releasing the rest */ }
            }
          }
        }, 'ai-creation-studio: tab')
      },
    }
  },
})
