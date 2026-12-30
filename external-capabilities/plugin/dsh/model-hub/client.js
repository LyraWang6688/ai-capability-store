/**
 * Client half of the Model Hub panel (model-hub).
 *
 * Right sidebar tab: home with three cards (本机模型 / 云端模型 / 模型评测),
 * category views with modality + status filters, model detail and edit form.
 * All data comes from /plugins/model-hub/* registered by the host half.
 */
window.__ModuleLoader__.load({
  id: '@lyra_wang/dsh-model-hub',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const PKG = '@lyra_wang/dsh-model-hub'
    const KIND = 'model-hub'
    const NS = 'modelHub'
    const ROOT = 'dsh-model-hub'
    const API = '/plugins/model-hub'
    const LOCATIONS = ['local', 'cloud']
    const MODALITIES = ['text', 'image', 'audio', 'video', 'embedding', 'world3d']
    const STATUSES = ['active', 'idle', 'unused']
    const SCORE_KEYS = ['overall', 'quality', 'speed', 'cost', 'chinese', 'tools', 'multimodal']
    const FIELD_MAX = { name: 80, vendor: 60, platform: 60, model: 120, where: 200, description: 500, source: 120, notes: 600 }

    /* --------------------------------- copy --------------------------------- */

    const ZH = {
      'tab.title': '模型台',
      'tab.description': '模型汇总台：本机 / 云端模型与评测',
      'guide.title': '模型汇总台',
      'guide.description': '本机与云端模型目录：分类、评测、优劣势与场景推荐',
      'panel.title': '模型汇总台',
      'panel.refresh': '刷新',
      'panel.refreshing': '刷新中',
      'panel.notes': '分类说明',
      'panel.loading': '正在读取模型汇总…',
      'panel.updatedAt': '更新于 {time} · 本机检测只读 · 评测可本地编辑',
      'panel.stale': '刷新失败，显示的是上次数据（更新于 {time}）',
      'panel.error': '读取失败：{msg}',
      'panel.retry': '重试',
      'panel.failedSub': '未取得本机数据',
      'panel.failedEmpty': '读取模型汇总失败，请点「重试」再试一次',
      'panel.add': '＋ 新增模型',
      'home.intro': '本机在用的和未用的模型，都在这里。点击卡片进入：',
      'home.local.title': '本机模型',
      'home.local.short': '本地部署的模型（Ollama / LM Studio / llama.cpp 等）',
      'home.local.count': '{n} 个模型',
      'home.cloud.title': '云端模型',
      'home.cloud.short': '通过 API 接入的云端模型（在用 / 已接入未用 / 未接入）',
      'home.cloud.count': '{n} 个模型',
      'home.cloud.summary': '在用 {active} · 已接入未用 {idle} · 未接入 {unused}',
      'home.eval.title': '模型评测',
      'home.eval.short': '横向看评分、优劣势、推荐与不推荐场景',
      'home.eval.count': '{n} 个已收录',
      'view.local.title': '本机模型',
      'view.cloud.title': '云端模型',
      'view.eval.title': '模型评测',
      'view.local.rule': '本机模型：模型权重下载在你自己的电脑上、由本地软件（Ollama / LM Studio / llama.cpp 等）推理，不经过厂商 API，也不用 API Key。当前本机检测：{detect}。',
      'view.cloud.rule': '云端模型：通过 API Key / 账号调用厂商的云端模型（DeepSeek、Kimi、阿里云百炼、火山方舟等）。按模态分为文本 / 图片 / 音频 / 视频 / 向量·检索 / 3D·世界。',
      'view.eval.rule': '模型评测：汇总所有已收录模型的评分、优劣势、推荐场景与不推荐场景。评分 0 表示未评；点模型可查看详情或编辑。初版评测为参考，可随时修改。',
      'view.local.found': '已检测到本地模型服务',
      'view.local.notFound': '未检测到本地模型服务',
      'filter.status': '状态',
      'empty.local': '还没有收录本机模型。安装 Ollama / LM Studio 后，可以点「＋ 新增模型」手动收录。',
      'empty.cloud': '还没有云端模型。点「＋ 新增模型」收录。',
      'empty.filter': '没有符合条件的模型',
      'empty.eval': '还没有模型评测。',
      'empty.world3d': '3D / 世界模型：预留分类，暂未收录。',
      'modality.all': '全部',
      'modality.text': '文本',
      'modality.image': '图片',
      'modality.audio': '音频',
      'modality.video': '视频',
      'modality.embedding': '向量 / 检索',
      'modality.world3d': '3D / 世界',
      'status.all': '全部状态',
      'status.active': '在用',
      'status.idle': '已接入未用',
      'status.unused': '未接入',
      'location.local': '本机',
      'location.cloud': '云端',
      'detail.back': '← 返回',
      'detail.edit': '编辑评测',
      'detail.overall': '综合',
      'score.overall': '综合',
      'score.quality': '质量',
      'score.speed': '速度',
      'score.cost': '成本',
      'score.chinese': '中文',
      'score.tools': '工具调用',
      'score.multimodal': '多模态',
      'score.none': '未评',
      'detail.vendor': '厂商',
      'detail.platform': '平台',
      'detail.model': '模型 / 接入点',
      'detail.where': '在哪用',
      'detail.description': '说明',
      'detail.pros': '优点',
      'detail.cons': '缺点',
      'detail.best': '推荐场景',
      'detail.avoid': '不推荐场景',
      'detail.source': '评测来源',
      'detail.notes': '备注',
      'detail.updated': '更新于 {time}',
      'detail.link': '查看评测 →',
      'card.unrated': '未评',
      'editor.createTitle': '新增模型',
      'editor.editTitle': '编辑评测',
      'editor.save': '保存',
      'editor.saving': '保存中…',
      'editor.cancel': '取消',
      'editor.nameRequired': '请填写模型名称',
      'editor.saveFailed': '保存失败：{msg}',
      'editor.listsHint': '每行一条 · 最多 8 条 · 每条最多 200 字',
      'editor.listLimit': '每类最多 8 条，每条最多 200 字',
      'editor.scoreRange': '分数需在 0–5 之间',
      'editor.scoreHint': '0–5 分（可填小数，0 表示未评）',
      'editor.field.name': '模型名称',
      'editor.field.vendor': '厂商',
      'editor.field.platform': '平台',
      'editor.field.location': '位置',
      'editor.field.modality': '模态',
      'editor.field.status': '使用状态',
      'editor.field.model': '模型 / 接入点',
      'editor.field.where': '在哪用',
      'editor.field.description': '说明',
      'editor.field.pros': '优点',
      'editor.field.cons': '缺点',
      'editor.field.bestScenes': '推荐场景',
      'editor.field.avoidScenes': '不推荐场景',
      'editor.field.source': '评测来源',
      'editor.field.notes': '备注',
      'detection.title': '本机检测',
      'detection.default': 'DSH 默认模型：{model}',
      'detection.noDefault': '未读到 DSH 默认模型',
      'detection.providerOn': '已检测',
      'detection.providerOff': '未检测',
      'detection.localFound': '检测到本地模型服务：{list}',
      'detection.localNone': '未检测到本地模型服务（Ollama / LM Studio / llama.cpp）',
      'notes.title': '分类与评测说明',
      'notes.close': '关闭',
      'notes.intro': '模型汇总台按三层整理本机模型：首页 3 张卡 → 分类 → 模型评测。',
      'notes.location': '位置：本机模型（本地部署，跑在自己的 Mac 上，需要本地推理软件）vs 云端模型（通过 API Key / 账号调用厂商云端模型）。',
      'notes.status': '使用状态：在用（当前项目/DSH 在用）、已接入未用（有凭证或账号但未发现实际使用）、未接入（仅收录观察）。这是状态标签，不是位置分类。',
      'notes.modality': '模态：参考阿里云百炼与火山方舟的公开分类——文本、图片、音频、视频、向量 / 检索（Embedding、重排序）、3D / 世界模型。视觉理解（图进文出）归文本，并可用「多模态」评分。',
      'notes.eval': '评测：综合分 + 质量、速度、成本、中文、工具调用、多模态（0–5 分，0 为未评），加上优点、缺点、推荐 / 不推荐场景、来源与日期。初版为参考，可在详情页编辑。',
      'notes.detect': '本机检测只读：只检查 DSH 当前默认模型、本机配置 / 环境变量中是否存在凭证（不显示密钥内容）、Ollama / LM Studio 等本地服务；未检测到不等于不可用，可在模型状态里手动修正。',
    }

    const EN = {
      'tab.title': 'Models',
      'tab.description': 'Model Hub: local and cloud models with evaluations',
      'guide.title': 'Model Hub',
      'guide.description': 'Local and cloud model catalog: categories, evaluations, pros/cons and scenario recommendations',
      'panel.title': 'Model Hub',
      'panel.refresh': 'Refresh',
      'panel.refreshing': 'Refreshing',
      'panel.notes': 'Classification',
      'panel.loading': 'Reading the model catalog…',
      'panel.updatedAt': 'Updated {time} · local detection is read-only · evaluations are editable locally',
      'panel.stale': 'Refresh failed; showing the last data (updated {time})',
      'panel.error': 'Load failed: {msg}',
      'panel.retry': 'Retry',
      'panel.failedSub': 'No local data yet',
      'panel.failedEmpty': 'Failed to read the model catalog. Click "Retry" to try again.',
      'panel.add': '＋ Add model',
      'home.intro': 'Models in use and not in use on this machine, all in one place. Click a card:',
      'home.local.title': 'Local models',
      'home.local.short': 'Local deployments (Ollama / LM Studio / llama.cpp and more)',
      'home.local.count': '{n} models',
      'home.cloud.title': 'Cloud models',
      'home.cloud.short': 'Cloud models via API (in use / connected, unused / not connected)',
      'home.cloud.count': '{n} models',
      'home.cloud.summary': 'In use {active} · connected, unused {idle} · not connected {unused}',
      'home.eval.title': 'Model reviews',
      'home.eval.short': 'Scores, pros/cons, recommended and avoid scenarios side by side',
      'home.eval.count': '{n} recorded',
      'view.local.title': 'Local models',
      'view.cloud.title': 'Cloud models',
      'view.eval.title': 'Model reviews',
      'view.local.rule': 'Local models: weights live on your own Mac and run through local software (Ollama / LM Studio / llama.cpp…), with no vendor API and no API key. Current local detection: {detect}.',
      'view.cloud.rule': 'Cloud models: vendor models called via API key / account (DeepSeek, Kimi, Alibaba Bailian, Volcengine Ark…), grouped by modality: text / image / audio / video / embedding-retrieval / 3D-world.',
      'view.eval.rule': 'Model reviews: scores, pros/cons, recommended and avoid scenarios for every recorded model. 0 means unrated; click a model for details or editing. Initial reviews are references and can be edited.',
      'view.local.found': 'local model service detected',
      'view.local.notFound': 'no local model service detected',
      'filter.status': 'Status',
      'empty.local': 'No local models recorded yet. After installing Ollama / LM Studio, click "＋ Add model" to record one.',
      'empty.cloud': 'No cloud models recorded yet. Click "＋ Add model".',
      'empty.filter': 'No models match the filters',
      'empty.eval': 'No model reviews yet.',
      'empty.world3d': '3D / world models: reserved category, nothing recorded yet.',
      'modality.all': 'All',
      'modality.text': 'Text',
      'modality.image': 'Image',
      'modality.audio': 'Audio',
      'modality.video': 'Video',
      'modality.embedding': 'Embedding / retrieval',
      'modality.world3d': '3D / world',
      'status.all': 'All statuses',
      'status.active': 'In use',
      'status.idle': 'Connected, unused',
      'status.unused': 'Not connected',
      'location.local': 'Local',
      'location.cloud': 'Cloud',
      'detail.back': '← Back',
      'detail.edit': 'Edit review',
      'detail.overall': 'Overall',
      'score.overall': 'Overall',
      'score.quality': 'Quality',
      'score.speed': 'Speed',
      'score.cost': 'Cost',
      'score.chinese': 'Chinese',
      'score.tools': 'Tool calls',
      'score.multimodal': 'Multimodal',
      'score.none': 'Unrated',
      'detail.vendor': 'Vendor',
      'detail.platform': 'Platform',
      'detail.model': 'Model / endpoint',
      'detail.where': 'Where used',
      'detail.description': 'Description',
      'detail.pros': 'Pros',
      'detail.cons': 'Cons',
      'detail.best': 'Best for',
      'detail.avoid': 'Avoid for',
      'detail.source': 'Review source',
      'detail.notes': 'Notes',
      'detail.updated': 'Updated {time}',
      'detail.link': 'View review →',
      'card.unrated': 'Unrated',
      'editor.createTitle': 'Add model',
      'editor.editTitle': 'Edit review',
      'editor.save': 'Save',
      'editor.saving': 'Saving…',
      'editor.cancel': 'Cancel',
      'editor.nameRequired': 'Please enter a model name',
      'editor.saveFailed': 'Save failed: {msg}',
      'editor.listsHint': 'One per line · up to 8 items · 200 chars each',
      'editor.listLimit': 'Up to 8 items per list, 200 characters each',
      'editor.scoreRange': 'Scores must be between 0 and 5',
      'editor.scoreHint': '0–5 (decimals allowed, 0 = unrated)',
      'editor.field.name': 'Model name',
      'editor.field.vendor': 'Vendor',
      'editor.field.platform': 'Platform',
      'editor.field.location': 'Location',
      'editor.field.modality': 'Modality',
      'editor.field.status': 'Usage status',
      'editor.field.model': 'Model / endpoint',
      'editor.field.where': 'Where used',
      'editor.field.description': 'Description',
      'editor.field.pros': 'Pros',
      'editor.field.cons': 'Cons',
      'editor.field.bestScenes': 'Best for',
      'editor.field.avoidScenes': 'Avoid for',
      'editor.field.source': 'Review source',
      'editor.field.notes': 'Notes',
      'detection.title': 'Local detection',
      'detection.default': 'DSH default model: {model}',
      'detection.noDefault': 'DSH default model not found',
      'detection.providerOn': 'detected',
      'detection.providerOff': 'not detected',
      'detection.localFound': 'Local model service detected: {list}',
      'detection.localNone': 'No local model service detected (Ollama / LM Studio / llama.cpp)',
      'notes.title': 'Classification and reviews',
      'notes.close': 'Close',
      'notes.intro': 'Model Hub organizes your machine models in three layers: 3 home cards → categories → model reviews.',
      'notes.location': 'Location: local models (deployed on your Mac with local inference software) vs cloud models (vendor APIs called via API key / account).',
      'notes.status': 'Usage status: in use (current projects/DSH), connected but unused (credentials/account exist without observed usage), not connected (watch list). Status is a tag, not a location class.',
      'notes.modality': 'Modality: following Alibaba Bailian and Volcengine Ark public categories — text, image, audio, video, embedding / retrieval (embedding, rerank), 3D / world models. Visual understanding (image in, text out) belongs to text and can use the multimodal score.',
      'notes.eval': 'Reviews: overall + quality, speed, cost, Chinese, tool calls, multimodal (0–5, 0 = unrated), plus pros, cons, recommended / avoid scenarios, source and date. Initial reviews are references and editable in the detail view.',
      'notes.detect': 'Local detection is read-only: it checks the DSH default model, whether credentials exist in local configs / env vars (never shows secret values), and local services such as Ollama / LM Studio. Not detected does not mean unavailable — adjust the status in the model entry.',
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
    function fmtTime(iso) {
      const d = iso ? new Date(iso) : new Date()
      if (!d || Number.isNaN(d.getTime())) return ''
      return d.toLocaleTimeString(undefined, { hour12: false })
    }
    function fmtScore(value) {
      const n = Number(value)
      if (!Number.isFinite(n) || n <= 0) return '—'
      return (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '')
    }
    function scoreOf(model, key) {
      const v = model && model.scores ? Number(model.scores[key]) : 0
      return Number.isFinite(v) ? v : 0
    }
    function hasEvaluation(model) {
      if (!model) return false
      if (SCORE_KEYS.some((k) => scoreOf(model, k) > 0)) return true
      if ((model.pros || []).length || (model.cons || []).length) return true
      if ((model.bestScenes || []).length || (model.avoidScenes || []).length) return true
      return false
    }

    /* --------------------------------- icons --------------------------------- */

    function Glyph(props) {
      const size = props && props.size ? props.size : 16
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
        h('rect', { key: 'a', x: 6.5, y: 6.5, width: 11, height: 11, rx: 2 }),
        h('rect', { key: 'b', x: 10, y: 10, width: 4, height: 4, rx: 1 }),
        h('path', { key: 'c', d: 'M9 3v3.5M15 3v3.5M9 17.5V21M15 17.5V21M3 9h3.5M3 15h3.5M17.5 9H21M17.5 15H21' }),
      ])
    }

    function CategoryIcon(props) {
      const common = { width: props.size || 15, height: props.size || 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }
      if (props.id === 'local') {
        return h('svg', common, [
          h('rect', { key: 'r', x: 3, y: 4, width: 18, height: 12, rx: 2 }),
          h('path', { key: 'p', d: 'M2 20h20M8 20l1-4h6l1 4' }),
        ])
      }
      if (props.id === 'cloud') {
        return h('svg', common, [
          h('path', { key: 'p', d: 'M7 18h10a4 4 0 0 0 .6-7.96A5.5 5.5 0 0 0 7 9.5 4.25 4.25 0 0 0 7 18z' }),
        ])
      }
      return h('svg', common, [
        h('path', { key: 'p', d: 'M5 19V11M12 19V5M19 19v-6' }),
      ])
    }

    /* --------------------------------- styles -------------------------------- */

    const CSS = [
      '.dsh-model-hub{position:relative;box-sizing:border-box;height:100%;min-height:0;display:flex;flex-direction:column;color:var(--dsw-alias-label-primary,#e8e8ea);',
      '  font:13px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI",sans-serif}',
      '.dsh-model-hub *{box-sizing:border-box}',
      '.dsh-model-hub-head{flex:none;display:flex;align-items:center;gap:6px;padding:10px 12px 4px;flex-wrap:wrap}',
      '.dsh-model-hub-title{flex:1;min-width:0;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-model-hub-ghost{all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;height:24px;padding:0 8px;border-radius:var(--dsw-radius-sm,8px);font-size:12px;color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap}',
      '.dsh-model-hub-ghost:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14);color:var(--dsw-alias-label-primary,#e8e8ea)}',
      '.dsh-model-hub-ghost[disabled]{opacity:.45;cursor:default}',
      '.dsh-model-hub-primary{all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;justify-content:center;height:26px;padding:0 10px;border-radius:var(--dsw-radius-sm,8px);font-size:12px;background:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);color:#fff;white-space:nowrap}',
      '.dsh-model-hub-primary[disabled]{opacity:.45;cursor:default}',
      '.dsh-model-hub-card:focus-visible,.dsh-model-hub-ghost:focus-visible,.dsh-model-hub-primary:focus-visible,.dsh-model-hub-item:focus-visible,.dsh-model-hub-tab:focus-visible,.dsh-model-hub-chip:focus-visible,.dsh-model-hub-input:focus-visible,.dsh-model-hub-textarea:focus-visible,.dsh-model-hub-select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);outline-offset:2px}',
      '.dsh-model-hub-sub{flex:none;display:flex;align-items:center;gap:6px;padding:0 12px 6px;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-model-hub-body{flex:1;min-height:0;overflow:auto;padding:2px 12px 12px;overscroll-behavior:contain}',
      '.dsh-model-hub-intro{font-size:12px;color:var(--dsw-alias-label-tertiary,#9a9aa2);padding:0 0 8px}',
      '.dsh-model-hub-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}',
      '.dsh-model-hub-card{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:5px;min-width:0;padding:10px 10px 9px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1,#1f1f22);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a)}',
      '.dsh-model-hub-card:hover{border-color:var(--dsw-alias-border-l1,#ffffff33)}',
      '.dsh-model-hub-cardHead{display:flex;align-items:center;gap:6px;min-width:0}',
      '.dsh-model-hub-cardIcon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:8px;background:var(--dsw-alias-interactive-bg-hover,#ffffff14);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-model-hub-cardTitle{flex:1;min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-model-hub-cardCount{font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2);font-variant-numeric:tabular-nums}',
      '.dsh-model-hub-cardShort{font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-secondary,#b9b9c0)}',
      '.dsh-model-hub-cardArrow{font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-model-hub-detect{margin:10px 0 4px;padding:8px 9px;border-radius:var(--dsw-radius-sm,8px);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);background:var(--dsw-alias-bg-layer-1,#1f1f22);display:flex;flex-direction:column;gap:4px}',
      '.dsh-model-hub-detectTitle{font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary,#b9b9c0)}',
      '.dsh-model-hub-detectRow{display:flex;flex-wrap:wrap;gap:4px 8px}',
      '.dsh-model-hub-detectChip{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap}',
      '.dsh-model-hub-dot{width:6px;height:6px;border-radius:50%;display:inline-block;background:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-model-hub-dotOn{background:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-model-hub-dotOff{background:var(--dsw-alias-border-l1,#ffffff33)}',
      '.dsh-model-hub-rule{font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary,#b9b9c0);background:var(--dsw-alias-bg-layer-1,#1f1f22);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);border-radius:var(--dsw-radius-sm,8px);padding:8px 9px;margin:0 0 8px}',
      '.dsh-model-hub-tabs{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px}',
      '.dsh-model-hub-tab{all:unset;cursor:pointer;height:24px;padding:0 8px;border-radius:999px;font-size:11.5px;color:var(--dsw-alias-label-secondary,#b9b9c0);border:0.5px solid transparent}',
      '.dsh-model-hub-tab:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14)}',
      '.dsh-model-hub-tab[data-active="true"]{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-model-hub-chips{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px}',
      '.dsh-model-hub-chip{all:unset;cursor:pointer;height:22px;padding:0 7px;border-radius:999px;font-size:11px;color:var(--dsw-alias-label-secondary,#b9b9c0);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);white-space:nowrap}',
      '.dsh-model-hub-chip[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover,#ffffff14);color:var(--dsw-alias-label-primary,#e8e8ea);border-color:var(--dsw-alias-border-l1,#ffffff33)}',
      '.dsh-model-hub-list{display:flex;flex-direction:column;gap:6px}',
      '.dsh-model-hub-item{cursor:pointer;border-radius:var(--dsw-radius-sm,8px);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);background:var(--dsw-alias-bg-layer-1,#1f1f22);padding:8px 9px;display:flex;flex-direction:column;gap:3px;min-width:0}',
      '.dsh-model-hub-item:hover{border-color:var(--dsw-alias-border-l1,#ffffff33)}',
      '.dsh-model-hub-itemHead{display:flex;align-items:center;gap:5px;min-width:0;flex-wrap:wrap}',
      '.dsh-model-hub-name{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-primary,#e8e8ea);word-break:break-word}',
      '.dsh-model-hub-badge{flex:none;display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;font-size:10.5px;line-height:1;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap}',
      '.dsh-model-hub-badgeBrand{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-model-hub-desc{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#b9b9c0);word-break:break-word}',
      '.dsh-model-hub-meta{font-size:11px;line-height:1.45;color:var(--dsw-alias-label-tertiary,#9a9aa2);word-break:break-word}',
      '.dsh-model-hub-spacer{flex:1}',
      '.dsh-model-hub-scoreGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin-top:4px}',
      '.dsh-model-hub-scoreCell{border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);border-radius:var(--dsw-radius-sm,8px);padding:5px 6px;display:flex;flex-direction:column;gap:1px;background:var(--dsw-alias-bg-layer-2,#26262b)}',
      '.dsh-model-hub-scoreLabel{font-size:10px;color:var(--dsw-alias-label-tertiary,#9a9aa2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-model-hub-scoreValue{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,#e8e8ea);font-variant-numeric:tabular-nums}',
      '.dsh-model-hub-section{display:flex;flex-direction:column;gap:2px;margin-top:5px}',
      '.dsh-model-hub-sectionTitle{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary,#b9b9c0)}',
      '.dsh-model-hub-ul{margin:0;padding-left:16px;font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary,#b9b9c0)}',
      '.dsh-model-hub-ul li{word-break:break-word}',
      '.dsh-model-hub-empty{padding:18px 6px;text-align:center;font-size:12px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-model-hub-err{margin:0 12px 6px;padding:7px 9px;border-radius:var(--dsw-radius-sm,8px);font-size:11.5px;line-height:1.5;color:var(--dsw-alias-state-error-primary,#f56c6c);background:var(--dsw-alias-bg-layer-1,#1f1f22);border:0.5px solid var(--dsw-alias-state-error-primary,#f56c6c);display:flex;align-items:center;gap:6px}',
      '.dsh-model-hub-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0 0}',
      '.dsh-model-hub-overlay{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:#00000066;padding:16px}',
      '.dsh-model-hub-modal{box-sizing:border-box;width:min(460px,94vw);max-height:86vh;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:13px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2,#26262b);color:var(--dsw-alias-label-primary,#e8e8ea);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);font-size:12px;line-height:1.55;box-shadow:0 12px 40px #00000059}',
      '.dsh-model-hub-modalHead{display:flex;align-items:center;gap:8px}',
      '.dsh-model-hub-modalTitle{flex:1;font-size:13.5px;font-weight:600}',
      '.dsh-model-hub-note{font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary,#b9b9c0);margin:0}',
      '.dsh-model-hub-field{display:flex;flex-direction:column;gap:3px;min-width:0}',
      '.dsh-model-hub-fieldRow{display:flex;gap:8px;flex-wrap:wrap}',
      '.dsh-model-hub-fieldRow .dsh-model-hub-field{flex:1;min-width:120px}',
      '.dsh-model-hub-label{font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-model-hub-input,.dsh-model-hub-textarea,.dsh-model-hub-select{box-sizing:border-box;width:100%;min-width:0;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:inherit;font:inherit;font-size:12px;padding:5px 7px;outline:0}',
      '.dsh-model-hub-input,.dsh-model-hub-select{height:28px}',
      '.dsh-model-hub-textarea{min-height:52px;resize:vertical}',
    ].join('\n')

    /* ----------------------------- render helpers ----------------------------- */

    function badge(text, key, tone) {
      return h('span', { key: key || text, className: ROOT + '-badge' + (tone ? ' ' + ROOT + '-badge' + tone : '') }, text)
    }

    function renderScoreGrid(model, t) {
      return h('div', { key: 'scores', className: ROOT + '-scoreGrid' }, SCORE_KEYS.map((key) => {
        const value = scoreOf(model, key)
        return h('div', { key: key, className: ROOT + '-scoreCell' }, [
          h('span', { key: 'l', className: ROOT + '-scoreLabel' }, t('score.' + key)),
          h('span', { key: 'v', className: ROOT + '-scoreValue' }, value > 0 ? fmtScore(value) : '—'),
        ])
      }))
    }

    function renderListSection(titleKey, items, t, key) {
      const list = Array.isArray(items) ? items : []
      if (list.length === 0) return null
      return h('div', { key: key, className: ROOT + '-section' }, [
        h('span', { key: 'title', className: ROOT + '-sectionTitle' }, t(titleKey)),
        h('ul', { key: 'ul', className: ROOT + '-ul' }, list.map((item, i) => h('li', { key: i }, item))),
      ])
    }

    function statusBadge(model, t) {
      const status = STATUSES.includes(model.status) ? model.status : 'idle'
      return badge(t('status.' + status), 'status', status === 'active' ? 'Brand' : '')
    }

    function modalityBadge(model, t) {
      const modality = MODALITIES.includes(model.modality) ? model.modality : 'text'
      return badge(t('modality.' + modality), 'modality')
    }

    function modelCard(model, t, expanded) {
      const badges = [statusBadge(model, t), modalityBadge(model, t)]
      const metaParts = []
      if (model.vendor) metaParts.push(model.vendor)
      if (model.platform && model.platform !== model.vendor) metaParts.push(model.platform)
      if (model.where) metaParts.push(model.where)
      return h('div', {
        key: model.id,
        className: ROOT + '-item',
        role: 'button',
        tabIndex: 0,
        onClick: () => model.onOpen(model.id),
        onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); model.onOpen(model.id) } },
      }, [
        h('div', { key: 'head', className: ROOT + '-itemHead' }, [
          h('span', { key: 'name', className: ROOT + '-name' }, model.name),
          ...badges,
          h('span', { key: 'spacer', className: ROOT + '-spacer' }),
          h('span', { key: 'score', className: ROOT + '-meta' }, fill(t, 'detail.overall', {}) + ' ' + (scoreOf(model, 'overall') > 0 ? fmtScore(scoreOf(model, 'overall')) : t('card.unrated'))),
        ]),
        metaParts.length > 0 ? h('div', { key: 'meta', className: ROOT + '-meta' }, metaParts.join(' · ')) : null,
        model.description ? h('div', { key: 'desc', className: ROOT + '-desc' }, model.description) : null,
        expanded ? renderScoreGrid(model, t) : null,
        expanded ? renderListSection('detail.pros', model.pros, t, 'pros') : null,
        expanded ? renderListSection('detail.cons', model.cons, t, 'cons') : null,
        expanded ? renderListSection('detail.best', model.bestScenes, t, 'best') : null,
        expanded ? renderListSection('detail.avoid', model.avoidScenes, t, 'avoid') : null,
        h('div', { key: 'link', className: ROOT + '-meta' }, t('detail.link')),
      ])
    }

    function renderDetection(detection, t) {
      if (!detection) return null
      const dm = detection.defaultModel
      const providerChips = (detection.providers || []).map((p) => h('span', {
        key: p.id, className: ROOT + '-detectChip',
        title: (p.sources || []).join(' · '),
      }, [
        h('span', { key: 'dot', className: ROOT + '-dot ' + (p.connected ? ROOT + '-dotOn' : ROOT + '-dotOff') }),
        h('span', { key: 'name' }, p.name + ' · ' + (p.connected ? t('detection.providerOn') : t('detection.providerOff'))),
      ]))
      const localList = []
      if (detection.localServers) {
        if (detection.localServers.ollama) localList.push('Ollama')
        if (detection.localServers.lmStudio) localList.push('LM Studio')
        if (detection.localServers.llamaCpp) localList.push('llama.cpp')
      }
      return h('div', { key: 'detect', className: ROOT + '-detect' }, [
        h('div', { key: 'title', className: ROOT + '-detectTitle' }, t('detection.title')),
        h('div', { key: 'default', className: ROOT + '-meta' }, dm && (dm.model || dm.provider) ? fill(t, 'detection.default', { model: [dm.model, dm.provider].filter(Boolean).join(' · ') }) : t('detection.noDefault')),
        h('div', { key: 'providers', className: ROOT + '-detectRow' }, providerChips),
        h('div', { key: 'local', className: ROOT + '-meta' }, localList.length > 0 ? fill(t, 'detection.localFound', { list: localList.join(' / ') }) : t('detection.localNone')),
      ])
    }

    function blankForm(defaults) {
      const base = defaults || {}
      return {
        id: '',
        name: '',
        vendor: '',
        platform: '',
        location: base.location === 'local' ? 'local' : 'cloud',
        modality: MODALITIES.includes(base.modality) ? base.modality : 'text',
        status: 'idle',
        model: '',
        where: '',
        description: '',
        scores: { overall: '', quality: '', speed: '', cost: '', chinese: '', tools: '', multimodal: '' },
        pros: '',
        cons: '',
        bestScenes: '',
        avoidScenes: '',
        source: '',
        notes: '',
      }
    }

    function toForm(model) {
      const scores = {}
      for (const key of SCORE_KEYS) {
        const value = scoreOf(model, key)
        scores[key] = value > 0 ? String(value) : ''
      }
      return {
        id: model.id || '',
        name: model.name || '',
        vendor: model.vendor || '',
        platform: model.platform || '',
        location: model.location === 'local' ? 'local' : 'cloud',
        modality: MODALITIES.includes(model.modality) ? model.modality : 'text',
        status: STATUSES.includes(model.status) ? model.status : 'idle',
        model: model.model || '',
        where: model.where || '',
        description: model.description || '',
        scores,
        pros: (model.pros || []).join('\n'),
        cons: (model.cons || []).join('\n'),
        bestScenes: (model.bestScenes || []).join('\n'),
        avoidScenes: (model.avoidScenes || []).join('\n'),
        source: model.source || '',
        notes: model.notes || '',
      }
    }

    function linesOf(text) {
      return String(text || '').split('\n').map((s) => s.trim()).filter((s) => s !== '')
    }

    function ModelEditor(props) {
      const t = props.t
      const editor = props.editor
      const [form, setForm] = useState(() => editor.mode === 'edit' ? toForm(editor.model) : blankForm(editor.defaults))
      const [saving, setSaving] = useState(false)
      const [error, setError] = useState('')
      useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape' && !saving) { e.preventDefault(); props.onClose() } }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [saving])
      const setField = (key, value) => setForm((prev) => Object.assign({}, prev, { [key]: value }))
      const setScore = (key, value) => setForm((prev) => Object.assign({}, prev, { scores: Object.assign({}, prev.scores, { [key]: value }) }))
      const save = async () => {
        if (saving) return
        if (String(form.name || '').trim() === '') { setError(t('editor.nameRequired')); return }
        const scores = {}
        for (const key of SCORE_KEYS) {
          const raw = form.scores[key]
          const value = raw === '' || raw === undefined ? 0 : Number(raw)
          if (!Number.isFinite(value) || value < 0 || value > 5) { setError(t('editor.scoreRange')); return }
          scores[key] = value
        }
        const lists = { pros: linesOf(form.pros), cons: linesOf(form.cons), bestScenes: linesOf(form.bestScenes), avoidScenes: linesOf(form.avoidScenes) }
        for (const key of Object.keys(lists)) {
          if (lists[key].length > 8 || lists[key].some((x) => x.length > 200)) { setError(t('editor.listLimit')); return }
        }
        setSaving(true); setError('')
        try {
          const payload = {
            name: form.name,
            vendor: form.vendor,
            platform: form.platform,
            location: form.location,
            modality: form.modality,
            status: form.status,
            model: form.model,
            where: form.where,
            description: form.description,
            scores,
            pros: lists.pros,
            cons: lists.cons,
            bestScenes: lists.bestScenes,
            avoidScenes: lists.avoidScenes,
            source: form.source,
            notes: form.notes,
          }
          await props.onSave(editor.mode === 'edit' ? { action: 'update', id: editor.id, model: payload } : { action: 'create', model: payload })
        } catch (e) {
          setError(fill(t, 'editor.saveFailed', { msg: String((e && e.message) || e) }))
        } finally {
          setSaving(false)
        }
      }
      const input = (key, placeholder) => h('input', {
        key: key, className: ROOT + '-input', type: 'text', value: form[key] || '',
        maxLength: FIELD_MAX[key] || undefined, autoFocus: key === 'name',
        placeholder: placeholder || '', onChange: (e) => setField(key, e.target.value),
      })
      const textarea = (key, rows) => h('textarea', {
        key: key, className: ROOT + '-textarea', rows: rows || 2, value: form[key] || '',
        maxLength: FIELD_MAX[key] || undefined,
        onChange: (e) => setField(key, e.target.value),
      })
      const field = (labelKey, control, key) => h('label', { key: key || labelKey, className: ROOT + '-field' }, [
        h('span', { key: 'l', className: ROOT + '-label' }, t(labelKey)),
        control,
      ])
      const select = (key, options, labelPrefix) => h('select', {
        key: key, className: ROOT + '-select', value: form[key] || '',
        onChange: (e) => setField(key, e.target.value),
      }, options.map((opt) => h('option', { key: opt, value: opt }, t(labelPrefix + opt))))
      return h('div', { key: 'overlay', className: ROOT + '-overlay', onClick: (e) => { if (e.target === e.currentTarget && !saving) props.onClose() } }, [
        h('div', { key: 'modal', className: ROOT + '-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': editor.mode === 'edit' ? t('editor.editTitle') : t('editor.createTitle') }, [
          h('div', { key: 'head', className: ROOT + '-modalHead' }, [
            h('span', { key: 'title', className: ROOT + '-modalTitle' }, editor.mode === 'edit' ? t('editor.editTitle') : t('editor.createTitle')),
            h('button', { key: 'close', type: 'button', className: ROOT + '-ghost', disabled: saving, onClick: props.onClose }, t('editor.cancel')),
          ]),
          h('div', { key: 'row1', className: ROOT + '-fieldRow' }, [
            field('editor.field.name', input('name'), 'name'),
            field('editor.field.vendor', input('vendor'), 'vendor'),
          ]),
          h('div', { key: 'row2', className: ROOT + '-fieldRow' }, [
            field('editor.field.platform', input('platform'), 'platform'),
            field('editor.field.model', input('model'), 'model'),
          ]),
          h('div', { key: 'row3', className: ROOT + '-fieldRow' }, [
            field('editor.field.location', select('location', LOCATIONS, 'location.'), 'location'),
            field('editor.field.modality', select('modality', MODALITIES, 'modality.'), 'modality'),
            field('editor.field.status', select('status', STATUSES, 'status.'), 'status'),
          ]),
          field('editor.field.where', input('where'), 'where'),
          field('editor.field.description', textarea('description', 2), 'description'),
          h('div', { key: 'scoreHint', className: ROOT + '-meta' }, t('editor.scoreHint')),
          h('div', { key: 'scores', className: ROOT + '-scoreGrid' }, SCORE_KEYS.map((key) => field('score.' + key, h('input', {
            key: 'i', className: ROOT + '-input', type: 'number', min: '0', max: '5', step: '0.1',
            value: form.scores[key] || '', onChange: (e) => setScore(key, e.target.value),
          }), 'score_' + key))),
          h('div', { key: 'hint', className: ROOT + '-meta' }, t('editor.listsHint')),
          field('editor.field.pros', textarea('pros', 2), 'pros'),
          field('editor.field.cons', textarea('cons', 2), 'cons'),
          field('editor.field.bestScenes', textarea('bestScenes', 2), 'bestScenes'),
          field('editor.field.avoidScenes', textarea('avoidScenes', 2), 'avoidScenes'),
          field('editor.field.source', input('source'), 'source'),
          field('editor.field.notes', textarea('notes', 2), 'notes'),
          error !== '' ? h('div', { key: 'err', className: ROOT + '-err', role: 'alert', style: { margin: 0 } }, error) : null,
          h('div', { key: 'actions', className: ROOT + '-row', style: { marginTop: 0, justifyContent: 'flex-end' } }, [
            h('span', { key: 'spacer', className: ROOT + '-spacer' }),
            h('button', { key: 'cancel', type: 'button', className: ROOT + '-ghost', disabled: saving, onClick: props.onClose }, t('editor.cancel')),
            h('button', { key: 'save', type: 'button', className: ROOT + '-primary', disabled: saving, onClick: save }, saving ? t('editor.saving') : t('editor.save')),
          ]),
        ]),
      ])
    }

    /* ------------------------------- components ------------------------------- */

    function Panel(props) {
      const t = translator(props)
      const tRef = useRef(t)
      tRef.current = t
      const [library, setLibrary] = useState(null)
      const [detection, setDetection] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [stale, setStale] = useState(false)
      const [view, setView] = useState('home')
      const [modality, setModality] = useState('all')
      const [status, setStatus] = useState('all')
      const [detailId, setDetailId] = useState('')
      const [notesOpen, setNotesOpen] = useState(false)
      const [editor, setEditor] = useState(null)
      const live = useRef(true)
      const seqRef = useRef(0)
      const abortRef = useRef(null)

      const load = useCallback(async (silent) => {
        const seq = ++seqRef.current
        if (abortRef.current) { try { abortRef.current.abort() } catch {} }
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        abortRef.current = controller
        let timer = null
        if (controller) timer = setTimeout(() => { try { controller.abort() } catch {} }, 15000)
        try {
          const opts = { headers: { accept: 'application/json' }, cache: 'no-store' }
          if (controller) opts.signal = controller.signal
          const response = await fetch(API + '/library', opts)
          const payload = await response.json().catch(() => ({}))
          if (!response.ok || payload.ok !== true) throw new Error(payload.message || ('HTTP ' + response.status))
          if (!live.current || seq !== seqRef.current) return
          setLibrary(payload.library)
          setDetection(payload.detection || null)
          setError('')
          setStale(false)
        } catch (e) {
          if (!live.current || seq !== seqRef.current) return
          if (silent) setStale(true)
          else setError(fill(tRef.current, 'panel.error', { msg: String((e && e.message) || e) }))
        } finally {
          if (timer) clearTimeout(timer)
          if (live.current && seq === seqRef.current) setLoading(false)
        }
      }, [])

      useEffect(() => {
        live.current = true
        void load(false)
        const timer = setInterval(() => { void load(true) }, 15000)
        return () => {
          live.current = false
          clearInterval(timer)
          if (abortRef.current) { try { abortRef.current.abort() } catch {} }
        }
      }, [load])

      useEffect(() => {
        if (!notesOpen) return undefined
        const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); setNotesOpen(false) } }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [notesOpen])

      useEffect(() => {
        if (!library) return
        if (detailId !== '' && !library.models.some((m) => m.id === detailId)) setDetailId('')
      }, [library, detailId])

      const saveAction = useCallback(async (body) => {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        let timer = null
        if (controller) timer = setTimeout(() => { try { controller.abort() } catch {} }, 15000)
        try {
          const opts = { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
          if (controller) opts.signal = controller.signal
          const response = await fetch(API + '/action', opts)
          const payload = await response.json().catch(() => ({}))
          if (!response.ok || payload.ok !== true) throw new Error(payload.message || ('HTTP ' + response.status))
          // invalidate any in-flight load so an old poll cannot overwrite the saved library
          seqRef.current += 1
          if (abortRef.current) { try { abortRef.current.abort() } catch {} }
          if (live.current) {
            if (payload.library) setLibrary(payload.library)
            if (payload.detection) setDetection(payload.detection)
            setError('')
            setStale(false)
            setLoading(false)
          }
          setEditor(null)
          if (body.action === 'create' && payload.result && payload.result.model) setDetailId(payload.result.model.id)
          if (body.action === 'update' && body.id) setDetailId(body.id)
        } finally {
          if (timer) clearTimeout(timer)
        }
      }, [])

      const models = (library && library.models) || []
      const detailModel = detailId ? models.find((m) => m.id === detailId) || null : null
      const viewTitle = view === 'local' ? t('view.local.title') : view === 'cloud' ? t('view.cloud.title') : view === 'eval' ? t('view.eval.title') : t('panel.title')
      const title = detailModel ? detailModel.name : viewTitle

      const openView = (next) => { setView(next); setModality('all'); setStatus('all'); setDetailId('') }
      const back = () => {
        if (detailId !== '') { setDetailId(''); return }
        setView('home'); setModality('all'); setStatus('all')
      }
      const openDetail = (id) => setDetailId(id)

      let content = null
      if (view === 'home' && detailId === '') {
        if (!library) {
          content = h('div', { key: 'home', className: ROOT + '-body' }, [
            h('div', { key: 'intro', className: ROOT + '-intro' }, t('home.intro')),
            h('div', { key: 'empty', className: ROOT + '-empty' }, error !== '' ? t('panel.failedEmpty') : t('panel.loading')),
          ])
        } else {
          const localCount = models.filter((m) => m.location === 'local').length
          const cloud = models.filter((m) => m.location === 'cloud')
          const cloudStats = { active: cloud.filter((m) => m.status === 'active').length, idle: cloud.filter((m) => m.status === 'idle').length, unused: cloud.filter((m) => m.status === 'unused').length }
          const evalCount = models.length
          const cards = [
            { id: 'local', title: t('home.local.title'), short: t('home.local.short'), count: fill(t, 'home.local.count', { n: localCount }) },
            { id: 'cloud', title: t('home.cloud.title'), short: t('home.cloud.short'), count: fill(t, 'home.cloud.count', { n: cloud.length }), summary: fill(t, 'home.cloud.summary', cloudStats) },
            { id: 'eval', title: t('home.eval.title'), short: t('home.eval.short'), count: fill(t, 'home.eval.count', { n: evalCount }) },
          ]
          content = h('div', { key: 'home', className: ROOT + '-body' }, [
            h('div', { key: 'intro', className: ROOT + '-intro' }, t('home.intro')),
            h('div', { key: 'cards', className: ROOT + '-cards' }, cards.map((c) => h('button', {
              key: c.id, type: 'button', className: ROOT + '-card', onClick: () => openView(c.id),
            }, [
              h('span', { key: 'head', className: ROOT + '-cardHead' }, [
                h('span', { key: 'icon', className: ROOT + '-cardIcon' }, h(CategoryIcon, { id: c.id, size: 15 })),
                h('span', { key: 'title', className: ROOT + '-cardTitle' }, c.title),
              ]),
              h('span', { key: 'count', className: ROOT + '-cardCount' }, c.count),
              h('span', { key: 'short', className: ROOT + '-cardShort' }, c.short),
              c.summary ? h('span', { key: 'summary', className: ROOT + '-cardShort' }, c.summary) : null,
              h('span', { key: 'arrow', className: ROOT + '-cardArrow' }, t('detail.link')),
            ]))),
            h('div', { key: 'row', className: ROOT + '-row' }, [
              h('button', { key: 'add', type: 'button', className: ROOT + '-ghost', onClick: () => setEditor({ mode: 'create', defaults: { location: 'cloud', modality: 'text' } }) }, t('panel.add')),
            ]),
            renderDetection(detection, t),
          ])
        }
      } else if (!library) {
        content = h('div', { key: 'detail', className: ROOT + '-body' }, [
          h('div', { key: 'empty', className: ROOT + '-empty' }, error !== '' ? t('panel.failedEmpty') : t('panel.loading')),
        ])
      } else if (detailModel) {
        const meta = []
        const addMeta = (labelKey, value) => { if (value) meta.push([t(labelKey), value]) }
        addMeta('detail.vendor', detailModel.vendor)
        addMeta('detail.platform', detailModel.platform)
        addMeta('detail.model', detailModel.model)
        addMeta('detail.where', detailModel.where)
        addMeta('detail.source', detailModel.source)
        const sep = t('detail.vendor') === 'Vendor' ? ': ' : '：'
        const descBox = detailModel.description ? h('div', { key: 'rule', className: ROOT + '-rule' }, detailModel.description) : null
        content = h('div', { key: 'detail', className: ROOT + '-body' }, [
          descBox,
          h('div', { key: 'item', className: ROOT + '-item', style: { cursor: 'default' } }, [
            h('div', { key: 'head', className: ROOT + '-itemHead' }, [
              h('span', { key: 'name', className: ROOT + '-name' }, detailModel.name),
              statusBadge(detailModel, t),
              modalityBadge(detailModel, t),
              badge(t('location.' + (detailModel.location === 'local' ? 'local' : 'cloud')), 'loc'),
            ]),
            meta.length > 0 ? h('div', { key: 'meta', className: ROOT + '-meta' }, meta.map((pair) => pair[0] + sep + pair[1]).join(' · ')) : null,
            renderScoreGrid(detailModel, t),
            renderListSection('detail.pros', detailModel.pros, t, 'pros'),
            renderListSection('detail.cons', detailModel.cons, t, 'cons'),
            renderListSection('detail.best', detailModel.bestScenes, t, 'best'),
            renderListSection('detail.avoid', detailModel.avoidScenes, t, 'avoid'),
            detailModel.notes ? h('div', { key: 'notes', className: ROOT + '-section' }, [
              h('span', { key: 'title', className: ROOT + '-sectionTitle' }, t('detail.notes')),
              h('div', { key: 'txt', className: ROOT + '-desc' }, detailModel.notes),
            ]) : null,
            detailModel.updatedAt ? h('div', { key: 'updated', className: ROOT + '-meta' }, fill(t, 'detail.updated', { time: fmtTime(detailModel.updatedAt) })) : null,
            h('div', { key: 'rows', className: ROOT + '-row' }, [
              h('button', { key: 'edit', type: 'button', className: ROOT + '-primary', onClick: () => setEditor({ mode: 'edit', id: detailModel.id, model: detailModel }) }, t('detail.edit')),
            ]),
          ]),
        ])
      } else {
        const detectText = detection && detection.localModelFound ? t('view.local.found') : t('view.local.notFound')
        const ruleKey = view === 'local' ? 'view.local.rule' : view === 'cloud' ? 'view.cloud.rule' : 'view.eval.rule'
        const rule = fill(t, ruleKey, { detect: detectText })
        let list = models.slice()
        if (view === 'local') list = list.filter((m) => m.location === 'local')
        else if (view === 'cloud') list = list.filter((m) => m.location === 'cloud')
        if (modality !== 'all') list = list.filter((m) => m.modality === modality)
        if (status !== 'all') list = list.filter((m) => m.status === status)
        if (view === 'eval') list.sort((a, b) => scoreOf(b, 'overall') - scoreOf(a, 'overall') || a.name.localeCompare(b.name))
        const tabs = h('div', { key: 'tabs', className: ROOT + '-tabs', role: 'tablist' }, ['all'].concat(MODALITIES).map((key) => h('button', {
          key: key, type: 'button', role: 'tab', 'aria-selected': modality === key, className: ROOT + '-tab', 'data-active': modality === key, onClick: () => setModality(key),
        }, t('modality.' + key))))
        const chips = h('div', { key: 'chips', className: ROOT + '-chips' }, ['all'].concat(STATUSES).map((key) => h('button', {
          key: key, type: 'button', 'aria-pressed': status === key, className: ROOT + '-chip', 'data-active': status === key, onClick: () => setStatus(key),
        }, key === 'all' ? t('status.all') : t('status.' + key))))
        let emptyText = null
        if (list.length === 0) {
          if (modality === 'world3d' && status === 'all') emptyText = t('empty.world3d')
          else if (modality !== 'all' || status !== 'all') emptyText = t('empty.filter')
          else if (view === 'local') emptyText = t('empty.local')
          else if (view === 'cloud') emptyText = t('empty.cloud')
          else emptyText = t('empty.eval')
        }
        content = h('div', { key: 'view', className: ROOT + '-body' }, [
          h('div', { key: 'rule', className: ROOT + '-rule' }, rule),
          tabs,
          chips,
          emptyText ? h('div', { key: 'empty', className: ROOT + '-empty' }, emptyText) : null,
          list.length > 0 ? h('div', { key: 'list', className: ROOT + '-list' }, list.map((m) => modelCard(Object.assign({}, m, { onOpen: openDetail }), t, view === 'eval'))) : null,
          h('div', { key: 'row', className: ROOT + '-row' }, [
            h('button', { key: 'add', type: 'button', className: ROOT + '-ghost', onClick: () => setEditor({ mode: 'create', defaults: { location: view === 'local' ? 'local' : 'cloud', modality: modality === 'all' ? 'text' : modality } }) }, t('panel.add')),
          ]),
        ])
      }

      const staleBlock = stale && library
        ? h('div', { key: 'stale', className: ROOT + '-meta', role: 'status', style: { margin: '0 12px 6px' } }, fill(t, 'panel.stale', { time: fmtTime(library.updatedAt) }))
        : null

      return h('div', { className: ROOT }, [
        h('style', { key: 'css' }, CSS),
        h('div', { key: 'head', className: ROOT + '-head' }, [
          (view !== 'home' || detailId !== '') ? h('button', { key: 'back', type: 'button', className: ROOT + '-ghost', onClick: back }, t('detail.back')) : null,
          h('span', { key: 'title', className: ROOT + '-title' }, title),
          h('button', { key: 'notes', type: 'button', className: ROOT + '-ghost', onClick: () => setNotesOpen(true) }, t('panel.notes')),
          h('button', { key: 'refresh', type: 'button', className: ROOT + '-ghost', disabled: loading, onClick: () => { setLoading(true); void load(false) } }, loading ? t('panel.refreshing') : t('panel.refresh')),
        ]),
        h('div', { key: 'sub', className: ROOT + '-sub' }, [
          h('span', { key: 'txt', className: ROOT + '-subDot' }, library ? fill(t, 'panel.updatedAt', { time: fmtTime(library.updatedAt) }) : (error !== '' ? t('panel.failedSub') : t('panel.loading'))),
        ]),
        staleBlock,
        error !== '' ? h('div', { key: 'err', className: ROOT + '-err', role: 'alert' }, [
          h('span', { key: 'msg', style: { flex: 1 } }, error),
          h('button', { key: 'retry', type: 'button', className: ROOT + '-ghost', onClick: () => { setLoading(true); void load(false) } }, t('panel.retry')),
        ]) : null,
        content,
        editor ? h(ModelEditor, {
          key: 'editor_' + (editor.id || 'new'),
          t: t,
          editor: editor,
          onClose: () => setEditor(null),
          onSave: saveAction,
        }) : null,
        notesOpen ? h('div', { key: 'overlay', className: ROOT + '-overlay', onClick: (e) => { if (e.target === e.currentTarget) setNotesOpen(false) } }, [
          h('div', { key: 'modal', className: ROOT + '-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('notes.title') }, [
            h('div', { key: 'mh', className: ROOT + '-modalHead' }, [
              h('span', { key: 'mt', className: ROOT + '-modalTitle' }, t('notes.title')),
              h('button', { key: 'mc', type: 'button', className: ROOT + '-ghost', autoFocus: true, onClick: () => setNotesOpen(false) }, t('notes.close')),
            ]),
            ['notes.intro', 'notes.location', 'notes.status', 'notes.modality', 'notes.eval', 'notes.detect'].map((key) => h('p', { key: key, className: ROOT + '-note' }, t(key))),
          ]),
        ]) : null,
      ])
    }

    function PanelTitle(props) {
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
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'model-hub: dictionaries')
        const definition = {
          id: PKG,
          kind: KIND,
          priority: 'extension',
          title: () => tr('tab.title'),
          guide: [{
            id: 'model-hub',
            order: 48,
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
          }, Panel)))
          disposers.push(ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
            name: 'sidebar.right.pane.tab.title',
            key: PKG,
            locale: NS,
          }, PanelTitle)))
          return () => {
            for (let i = disposers.length - 1; i >= 0; i -= 1) {
              try { disposers[i]() } catch { /* keep releasing the rest */ }
            }
          }
        }, 'model-hub: tab')
      },
    }
  },
})
