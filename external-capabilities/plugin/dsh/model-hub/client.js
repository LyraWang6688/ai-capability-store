/**
 * Client half of the Model Hub panel (model-hub).
 *
 * Right sidebar tab: one page with three embedded Feishu Bitable views
 * (本地模型 / 云端模型 / 模型评测) from the 「模型库」 table.
 * The views are fixed URLs on my.feishu.cn; data stays in Feishu.
 */
window.__ModuleLoader__.load({
  id: '@lyra_wang/dsh-model-hub',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState } = React

    const PKG = '@lyra_wang/dsh-model-hub'
    const KIND = 'model-hub'
    const NS = 'modelHub'
    const ROOT = 'dsh-model-hub'
    const BASE = 'https://my.feishu.cn/base/ZNjDb9TrpalLuCsw0macCeVdnld?table=tbltzojrU0qGT8OO&view='
    const VIEWS = [
      { id: 'local', titleKey: 'section.local.title', descKey: 'section.local.desc', url: BASE + 'vewvHFbvZH' },
      { id: 'cloud', titleKey: 'section.cloud.title', descKey: 'section.cloud.desc', url: BASE + 'vew6iwQwPf' },
      { id: 'eval', titleKey: 'section.eval.title', descKey: 'section.eval.desc', url: BASE + 'vewIdzFaZR' },
    ]

    /* --------------------------------- copy --------------------------------- */

    const ZH = {
      'tab.title': '模型台',
      'tab.description': '模型汇总台：本地 / 云端模型与模型评测（嵌入飞书多维表格视图）',
      'guide.title': '模型汇总台',
      'guide.description': '本地模型、云端模型、模型评测：嵌入飞书多维表格「模型库」的三个视图',
      'panel.title': '模型汇总台',
      'panel.refresh': '刷新',
      'panel.subtitle': '数据来自飞书多维表格「模型库」· 本地 / 云端 / 评测 三个视图',
      'panel.open': '在飞书打开 ↗',
      'panel.frameTitle': '{name} · 飞书多维表格',
      'panel.hint': '提示：如果表格显示飞书登录页，请先在面板里登录一次飞书（DSH 与浏览器不共享登录态）；也可以点右上角「在飞书打开」。',
      'section.local.title': '本地模型',
      'section.local.desc': '本机部署 · Ollama / LM Studio / llama.cpp 等',
      'section.cloud.title': '云端模型',
      'section.cloud.desc': 'API 接入 · DeepSeek / 豆包 / 千问 / 智谱 / Kimi 等',
      'section.eval.title': '模型评测',
      'section.eval.desc': '按综合分排序 · 评分 / 优缺点 / 推荐场景',
    }

    const EN = {
      'tab.title': 'Models',
      'tab.description': 'Model Hub: local / cloud models and reviews (embedded Feishu Bitable views)',
      'guide.title': 'Model Hub',
      'guide.description': 'Local models, cloud models and reviews: three views of the Feishu Bitable 「模型库」',
      'panel.title': 'Model Hub',
      'panel.refresh': 'Refresh',
      'panel.subtitle': 'Data from the Feishu Bitable 「模型库」 · local / cloud / reviews views',
      'panel.open': 'Open in Feishu ↗',
      'panel.frameTitle': '{name} · Feishu Bitable',
      'panel.hint': 'Tip: if the table shows a Feishu sign-in page, sign in to Feishu inside the panel once (DSH and your browser do not share sessions); or use “Open in Feishu”.',
      'section.local.title': 'Local models',
      'section.local.desc': 'On this machine · Ollama / LM Studio / llama.cpp',
      'section.cloud.title': 'Cloud models',
      'section.cloud.desc': 'API access · DeepSeek / Doubao / Qwen / GLM / Kimi',
      'section.eval.title': 'Model reviews',
      'section.eval.desc': 'Sorted by overall score · scores / pros & cons / scenarios',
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

    /* --------------------------------- icons --------------------------------- */

    function Glyph(props) {
      const size = props && props.size ? props.size : 16
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
        h('rect', { key: 'a', x: 6.5, y: 6.5, width: 11, height: 11, rx: 2 }),
        h('rect', { key: 'b', x: 10, y: 10, width: 4, height: 4, rx: 1 }),
        h('path', { key: 'c', d: 'M9 3v3.5M15 3v3.5M9 17.5V21M15 17.5V21M3 9h3.5M3 15h3.5M17.5 9H21M17.5 15H21' }),
      ])
    }

    /* --------------------------------- styles -------------------------------- */

    const CSS = [
      '.dsh-model-hub{position:relative;box-sizing:border-box;height:100%;min-height:0;display:flex;flex-direction:column;color:var(--dsw-alias-label-primary,#e8e8ea);font:13px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI",sans-serif}',
      '.dsh-model-hub *{box-sizing:border-box}',
      '.dsh-model-hub-head{flex:none;display:flex;align-items:center;gap:6px;padding:10px 12px 2px}',
      '.dsh-model-hub-title{flex:1;min-width:0;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-model-hub-ghost{all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;height:24px;padding:0 8px;border-radius:var(--dsw-radius-sm,8px);font-size:12px;color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap}',
      '.dsh-model-hub-ghost:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14);color:var(--dsw-alias-label-primary,#e8e8ea)}',
      '.dsh-model-hub-ghost:focus-visible{outline:2px solid var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);outline-offset:2px}',
      '.dsh-model-hub-sub{flex:none;padding:0 12px 8px;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-model-hub-body{flex:1;min-height:0;overflow-y:auto;padding:0 12px 14px;overscroll-behavior:contain;display:flex;flex-direction:column;gap:14px}',
      '.dsh-model-hub-section{flex:none;display:flex;flex-direction:column;gap:6px}',
      '.dsh-model-hub-sectionHead{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}',
      '.dsh-model-hub-sectionTitle{font-size:13px;font-weight:600;white-space:nowrap}',
      '.dsh-model-hub-sectionDesc{flex:1;min-width:0;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-model-hub-open{flex:none;font-size:11px;color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);text-decoration:none;white-space:nowrap}',
      '.dsh-model-hub-open:hover{text-decoration:underline}',
      '.dsh-model-hub-frameWrap{position:relative;flex:none;height:520px;border-radius:10px;overflow:hidden;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);background:#fff}',
      '.dsh-model-hub-frame{display:block;width:100%;height:100%;border:0;background:#fff}',
      '.dsh-model-hub-hint{flex:none;font-size:11px;line-height:1.55;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
    ].join('\n')

    /* ------------------------------- components ------------------------------- */

    function Panel(props) {
      const t = translator(props)
      const [nonce, setNonce] = useState(0)
      return h('div', { className: ROOT }, [
        h('style', { key: 'css' }, CSS),
        h('div', { key: 'head', className: ROOT + '-head' }, [
          h('span', { key: 'title', className: ROOT + '-title' }, t('panel.title')),
          h('button', { key: 'refresh', type: 'button', className: ROOT + '-ghost', onClick: () => setNonce((n) => n + 1) }, t('panel.refresh')),
        ]),
        h('div', { key: 'sub', className: ROOT + '-sub' }, t('panel.subtitle')),
        h('div', { key: 'body', className: ROOT + '-body' }, [
          VIEWS.map((v) => h('section', { key: v.id, className: ROOT + '-section' }, [
            h('div', { key: 'head', className: ROOT + '-sectionHead' }, [
              h('span', { key: 'title', className: ROOT + '-sectionTitle' }, t(v.titleKey)),
              h('span', { key: 'desc', className: ROOT + '-sectionDesc' }, t(v.descKey)),
              h('a', { key: 'open', className: ROOT + '-open', href: v.url, target: '_blank', rel: 'noopener noreferrer' }, t('panel.open')),
            ]),
            h('div', { key: 'wrap', className: ROOT + '-frameWrap' }, [
              h('iframe', {
                key: v.id + '_' + nonce,
                className: ROOT + '-frame',
                src: v.url,
                title: fill(t, 'panel.frameTitle', { name: t(v.titleKey) }),
                loading: 'eager',
                referrerPolicy: 'no-referrer',
                allow: 'clipboard-read; clipboard-write',
              }),
            ]),
          ])),
          h('div', { key: 'hint', className: ROOT + '-hint' }, t('panel.hint')),
        ]),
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
