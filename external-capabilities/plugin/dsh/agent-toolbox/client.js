/**
 * Client half of the Agent Toolbox panel (agent-toolbox).
 *
 * One tab in the right sidebar: five category cards (MCP / CLI / Skill /
 * Computer Use / Connector). Clicking a card lists the concrete tools of that
 * category on this machine. All data comes from /plugins/agent-toolbox/*
 * registered by the host half.
 */
window.__ModuleLoader__.load({
  id: '@lyra_wang/dsh-agent-toolbox',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const PKG = '@lyra_wang/dsh-agent-toolbox'
    const KIND = 'agent-toolbox'
    const NS = 'agentToolbox'
    const ROOT = 'dsh-agent-toolbox'
    const API = '/plugins/agent-toolbox'

    /* --------------------------------- copy --------------------------------- */

    const ZH = {
      'tab.title': '工具箱',
      'tab.description': '智能体工具箱：MCP / CLI / Skill / Computer Use / Connector',
      'guide.title': '智能体工具箱',
      'guide.description': '查看本机智能体可用的工具：MCP、CLI、Skill、Computer Use、Connector',
      'panel.title': '智能体工具箱',
      'panel.refresh': '刷新',
      'panel.refreshing': '刷新中',
      'panel.notes': '分类说明',
      'panel.loading': '正在读取本机工具…',
      'panel.updatedAt': '更新于 {time} · 只读盘点，不会改动任何配置',
      'panel.error': '读取失败：{msg}',
      'panel.retry': '重试',
      'panel.stale': '刷新失败，显示的是上次数据（更新于 {time}）',
      'panel.failedSub': '未取得本机数据',
      'panel.failedEmpty': '读取本机工具失败，请点「重试」再试一次',
      'panel.intro': '本机智能体可用的工具，按 5 类盘点。点击卡片查看具体工具：',
      'category.open': '查看具体工具 →',
      'category.mcp.title': 'MCP',
      'category.mcp.short': '通过 MCP 协议接入的服务器与工具，含浏览器自动化',
      'category.mcp.rule': 'MCP（含浏览器自动化）：通过 MCP 协议接入的外部服务器及其具体工具，工具名为 mcp__<server>__<tool>。Chrome DevTools、Playwright 等浏览器自动化服务器也归在这里。',
      'category.mcp.count': '{n} 个服务器',
      'category.cli.title': 'CLI',
      'category.cli.short': '终端 / Shell 运行环境 + 本机安装的命令行工具',
      'category.cli.rule': 'CLI：终端 / Shell 运行环境（bash、terminal_*、run_code）和本机命令行工具（curl、git、jq、sqlite3、ffmpeg、lark-cli、gh、python3、node/pnpm…）都归这一类。终端是「运行环境」、curl 是「具体命令」，分两组展示；命令按本机 PATH 实时检测是否可用。',
      'category.cli.count': '{env} 项运行环境 · {n} 条命令（{ok} 可用）',
      'category.skill.title': 'Skill',
      'category.skill.short': '运行时技能目录：告诉智能体「怎么做」',
      'category.skill.rule': 'Skill：DSH 运行时技能目录里的全部技能（告诉智能体「怎么做」的操作指南），实时读取，展示名称、简介、来源与路径。',
      'category.skill.count': '{n} 个技能',
      'category.computerUse.title': 'Computer Use',
      'category.computerUse.short': '桌面操控：直接操作 Mac 原生应用与窗口',
      'category.computerUse.rule': 'Computer Use：cua 是系统级桌面操控工具（不是 MCP）——选择应用、读取无障碍状态、截图、鼠标键盘操作。使用前需按 computer-use 技能操作。',
      'category.computerUse.count': '1 个工具',
      'category.connector.title': 'Connector',
      'category.connector.short': '账号 / 应用型连接器',
      'category.connector.rule': 'Connector：按账号 / 应用归类的连接器——飞书、腾讯文档、企业微信、微信支付、公众号草稿、剪映。有的底层是 MCP（条目会标注「底层：MCP」），有的走 DSH 插件或 CLI；同一服务也可能同时出现在 MCP 卡片里。',
      'category.connector.count': '{n} 个连接器',
      'detail.back': '← 返回',
      'detail.search': '搜索 {cat}…',
      'detail.empty': '没有匹配的工具',
      'empty.mcp': '暂无 MCP 服务器',
      'empty.cli': '暂无命令',
      'empty.skill': '暂无技能',
      'empty.connector': '暂无连接器',
      'detail.available': '可用',
      'detail.missing': '未安装',
      'mcp.state.connected': '已连接',
      'mcp.state.connecting': '连接中',
      'mcp.state.reconnecting': '重连中',
      'mcp.state.waiting-credentials': '待凭据',
      'mcp.state.waiting-authorization': '待授权',
      'mcp.state.closed': '已关闭',
      'mcp.state.failed': '失败',
      'mcp.state.disabled': '未启用',
      'mcp.state.unknown': '未知',
      'mcp.tools.show': '查看 {n} 个工具',
      'mcp.tools.hide': '收起工具',
      'mcp.tools.badge': '{n} 个工具',
      'mcp.tools.pending': '正在探测工具列表…',
      'mcp.tools.refreshing': '正在刷新工具列表…',
      'mcp.tools.failed': '探测工具列表失败：{msg}',
      'mcp.tools.empty': '没有探测到工具',
      'mcp.tools.truncated': '仅显示前 {n} 个',
      'mcp.tools.offline': '服务器未连接，暂不探测工具',
      'mcp.tools.retry': '重试探测',
      'cli.runtime.title': '终端 / Shell（运行环境）',
      'cli.commands.available': '{ok}/{total} 可用',
      'skill.source.user-agents': '用户技能（~/.agents/skills）',
      'skill.source.user-dsh': '用户技能（~/.dsh/skills）',
      'skill.source.project-agents': '项目技能（AGENTS）',
      'skill.source.project-dsh': '项目技能（.dsh）',
      'skill.source.bundled': '内置技能',
      'skill.source.runtime': '运行时技能',
      'skill.source.custom': '自定义技能',
      'computerUse.prerequisite': '需配合技能：{name}',
      'computerUse.capabilities': '能力',
      'connector.installed': '已接入',
      'connector.notInstalled': '未检测到',
      'connector.underlying': '底层：{list}',
      'connector.packages': '安装包',
      'connector.evidence': '本机',
      'connector.mcp': 'MCP server',
      'connector.packagesLine': '安装包：{value}',
      'connector.evidenceLine': '本机：{value}',
      'connector.mcpLine': 'MCP server：{name} · {state}',
      'notes.title': '分类说明',
      'notes.close': '关闭',
      'notes.intro': '智能体工具箱按 5 类盘点本机智能体可用的工具：',
      'notes.mcp': '1. MCP（含浏览器自动化）：通过 MCP 协议接入的外部服务器与具体工具。Chrome DevTools、Playwright、剪映、腾讯文档、公众号草稿都在这里；点击服务器展开 mcp__<server>__<tool> 工具名。',
      'notes.cli': '2. CLI：终端 / Shell 运行环境（bash、terminal_*、run_code）+ 本机命令行工具（curl、git、jq、sqlite3、ffmpeg、lark-cli、gh、python3、node/pnpm…）。终端是环境、curl 是具体命令，同属 CLI，分两组展示。',
      'notes.skill': '3. Skill：DSH 运行时技能目录里的每一条技能（告诉智能体「怎么做」的操作指南）。',
      'notes.cu': '4. Computer Use：cua 系统级桌面操控（不是 MCP），操作 Mac 原生应用与窗口。',
      'notes.connector': '5. Connector：账号 / 应用型连接器（飞书、腾讯文档、企业微信、微信支付、公众号草稿、剪映）；有的底层是 MCP、插件或 CLI，条目上会标注。',
      'notes.overlap': '重叠说明：腾讯文档 / 公众号草稿 / 剪映既按协议出现在 MCP 卡片（服务器 + 工具），也按账号出现在 Connector 卡片（标注「底层：MCP」）；飞书同时在 CLI 的 lark-cli 与 Connector 里出现。',
      'notes.builtin': '未列入卡片的 DSH 内置底座能力（本地文件读写、联网检索、任务编排与调度、子智能体与后台任务、交互与运行时自省等）属于智能体自身底座，不归入这 5 类。界面类插件（AI 创作工作台、待办面板、收件箱等）同样不列入。',
    }

    const EN = {
      'tab.title': 'Toolbox',
      'tab.description': 'Agent Toolbox: MCP / CLI / Skill / Computer Use / Connector',
      'guide.title': 'Agent Toolbox',
      'guide.description': 'See the tools the agent can use on this machine: MCP, CLI, Skill, Computer Use, Connector',
      'panel.title': 'Agent Toolbox',
      'panel.refresh': 'Refresh',
      'panel.refreshing': 'Refreshing',
      'panel.notes': 'Classification',
      'panel.loading': 'Reading local tools…',
      'panel.updatedAt': 'Updated {time} · read-only inventory, no configuration is changed',
      'panel.error': 'Load failed: {msg}',
      'panel.retry': 'Retry',
      'panel.stale': 'Refresh failed; showing the last data (updated {time})',
      'panel.failedSub': 'No local data yet',
      'panel.failedEmpty': 'Failed to read the local tools. Click "Retry" to try again.',
      'panel.intro': 'Tools the agent can use on this machine, in five categories. Click a card to see the concrete tools:',
      'category.open': 'View tools →',
      'category.mcp.title': 'MCP',
      'category.mcp.short': 'Servers and tools exposed over MCP, including browser automation',
      'category.mcp.rule': 'MCP (incl. browser automation): external servers connected over the MCP protocol and their concrete tools, named mcp__<server>__<tool>. Browser automation servers such as Chrome DevTools and Playwright live here too.',
      'category.mcp.count': '{n} servers',
      'category.cli.title': 'CLI',
      'category.cli.short': 'Terminal / Shell runtime plus installed command-line tools',
      'category.cli.rule': 'CLI: the terminal / Shell runtime (bash, terminal_*, run_code) and local command-line tools (curl, git, jq, sqlite3, ffmpeg, lark-cli, gh, python3, node/pnpm…) both belong here. The terminal is the runtime, curl is a concrete command — shown as two groups; command availability is checked live on PATH.',
      'category.cli.count': '{env} runtime items · {n} commands ({ok} available)',
      'category.skill.title': 'Skill',
      'category.skill.short': 'Runtime skill catalog: how the agent does things',
      'category.skill.rule': 'Skill: every skill in the DSH runtime catalog (guides that tell the agent how to do something), read live with name, summary, source and path.',
      'category.skill.count': '{n} skills',
      'category.computerUse.title': 'Computer Use',
      'category.computerUse.short': 'Desktop control: drive native Mac apps and windows',
      'category.computerUse.rule': 'Computer Use: cua is system-level desktop control (not MCP) — pick apps, read accessibility state, take screenshots, click and type. Read the computer-use skill before using it.',
      'category.computerUse.count': '1 tool',
      'category.connector.title': 'Connector',
      'category.connector.short': 'Account / app connectors',
      'category.connector.rule': 'Connector: account / app-level connectors — Feishu, Tencent Docs, WeCom, WeChat Pay, WeChat Official Account drafts, Jianying. Some run over MCP (marked "underlying: MCP"), others via DSH plugins or CLI; the same service may also appear under MCP.',
      'category.connector.count': '{n} connectors',
      'detail.back': '← Back',
      'detail.search': 'Search {cat}…',
      'detail.empty': 'No matching tools',
      'empty.mcp': 'No MCP servers',
      'empty.cli': 'No commands',
      'empty.skill': 'No skills',
      'empty.connector': 'No connectors',
      'detail.available': 'Available',
      'detail.missing': 'Not installed',
      'mcp.state.connected': 'Connected',
      'mcp.state.connecting': 'Connecting',
      'mcp.state.reconnecting': 'Reconnecting',
      'mcp.state.waiting-credentials': 'Needs credentials',
      'mcp.state.waiting-authorization': 'Needs authorization',
      'mcp.state.closed': 'Closed',
      'mcp.state.failed': 'Failed',
      'mcp.state.disabled': 'Disabled',
      'mcp.state.unknown': 'Unknown',
      'mcp.tools.show': 'View {n} tools',
      'mcp.tools.hide': 'Hide tools',
      'mcp.tools.badge': '{n} tools',
      'mcp.tools.pending': 'Probing the tool list…',
      'mcp.tools.refreshing': 'Refreshing the tool list…',
      'mcp.tools.failed': 'Tool list probe failed: {msg}',
      'mcp.tools.empty': 'No tools discovered',
      'mcp.tools.truncated': 'Showing the first {n} tools only',
      'mcp.tools.offline': 'Server is not connected; tools are not probed',
      'mcp.tools.retry': 'Retry probe',
      'cli.runtime.title': 'Terminal / Shell (runtime)',
      'cli.commands.available': '{ok}/{total} available',
      'skill.source.user-agents': 'User skill (~/.agents/skills)',
      'skill.source.user-dsh': 'User skill (~/.dsh/skills)',
      'skill.source.project-agents': 'Project skill (AGENTS)',
      'skill.source.project-dsh': 'Project skill (.dsh)',
      'skill.source.bundled': 'Bundled skill',
      'skill.source.runtime': 'Runtime skill',
      'skill.source.custom': 'Custom skill',
      'computerUse.prerequisite': 'Use with skill: {name}',
      'computerUse.capabilities': 'Capabilities',
      'connector.installed': 'Connected',
      'connector.notInstalled': 'Not detected',
      'connector.underlying': 'Underlying: {list}',
      'connector.packages': 'Package',
      'connector.evidence': 'Local',
      'connector.mcp': 'MCP server',
      'connector.packagesLine': 'Package: {value}',
      'connector.evidenceLine': 'Local: {value}',
      'connector.mcpLine': 'MCP server: {name} · {state}',
      'notes.title': 'Classification',
      'notes.close': 'Close',
      'notes.intro': 'Agent Toolbox lists what the agent can use on this machine in five categories:',
      'notes.mcp': '1. MCP (incl. browser automation): external servers connected over the MCP protocol and their concrete tools. Chrome DevTools, Playwright, Jianying, Tencent Docs and WeChat drafts live here; expand a server to see mcp__<server>__<tool> tool names.',
      'notes.cli': '2. CLI: the terminal / Shell runtime (bash, terminal_*, run_code) plus local command-line tools (curl, git, jq, sqlite3, ffmpeg, lark-cli, gh, python3, node/pnpm…). The terminal is the environment and curl is a concrete command — both are CLI, shown as two groups.',
      'notes.skill': '3. Skill: every skill in the DSH runtime catalog (guides that tell the agent how to do something).',
      'notes.cu': '4. Computer Use: cua system-level desktop control (not MCP) for native Mac apps and windows.',
      'notes.connector': '5. Connector: account / app connectors (Feishu, Tencent Docs, WeCom, WeChat Pay, WeChat Official Account drafts, Jianying); some are built on MCP, plugins or CLI, marked on each entry.',
      'notes.overlap': 'Overlap: Tencent Docs / WeChat drafts / Jianying appear under MCP (server + tools) and under Connector (account, marked "underlying: MCP"); Feishu appears both as the lark-cli command under CLI and under Connector.',
      'notes.builtin': 'DSH built-in foundation capabilities not listed on the cards (local file read/write, web search/fetch, task orchestration and scheduling, subagents and background jobs, interaction and runtime introspection) are the agent foundation, not one of the five external tool categories. UI plugins (AI Creation Studio, pending queue, inbox…) are not listed either.',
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
    function mcpStateText(t, state) {
      const key = 'mcp.state.' + state
      const text = t(key)
      return text === key ? (state || t('mcp.state.unknown')) : text
    }

    /* --------------------------------- icons --------------------------------- */

    function Glyph(props) {
      const size = props && props.size ? props.size : 16
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
        h('rect', { key: 'b', x: 3, y: 8, width: 18, height: 12, rx: 2.5 }),
        h('path', { key: 'h', d: 'M8.5 8V6.2A2.2 2.2 0 0 1 10.7 4h2.6a2.2 2.2 0 0 1 2.2 2.2V8' }),
        h('path', { key: 'l', d: 'M3 13h18' }),
        h('path', { key: 'k', d: 'M10 13v2h4v-2' }),
      ])
    }

    function CategoryIcon(props) {
      const common = { width: props.size || 16, height: props.size || 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }
      if (props.id === 'mcp') {
        return h('svg', common, [
          h('circle', { key: 'c', cx: 12, cy: 12, r: 2.6 }),
          h('path', { key: 'p', d: 'M12 3v6.4M12 14.6V21M3 12h6.4M14.6 12H21M5.6 5.6l4 4M14.4 14.4l4 4M18.4 5.6l-4 4M9.6 14.4l-4 4' }),
        ])
      }
      if (props.id === 'cli') {
        return h('svg', common, [
          h('rect', { key: 'r', x: 3, y: 4, width: 18, height: 16, rx: 3 }),
          h('path', { key: 'p', d: 'M7 9.5l3 2.5-3 2.5M12.5 15H17' }),
        ])
      }
      if (props.id === 'skill') {
        return h('svg', common, [
          h('path', { key: 'p1', d: 'M5 5.5A2.5 2.5 0 0 1 7.5 3H20v15H7.5A2.5 2.5 0 0 0 5 20.5z' }),
          h('path', { key: 'p2', d: 'M5 20.5A2.5 2.5 0 0 1 7.5 18H20' }),
          h('path', { key: 'p3', d: 'M9 7.5h7M9 11h5' }),
        ])
      }
      if (props.id === 'computerUse') {
        return h('svg', common, [
          h('rect', { key: 'r', x: 3, y: 4, width: 18, height: 12, rx: 2.5 }),
          h('path', { key: 'p1', d: 'M9 20h6M12 16v4' }),
          h('path', { key: 'p2', d: 'M13 7.5l4.2 2.4-1.9.9-.9 1.9z' }),
        ])
      }
      return h('svg', common, [
        h('path', { key: 'p1', d: 'M10.5 13.5a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7l-1.3 1.3' }),
        h('path', { key: 'p2', d: 'M13.5 10.5a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 0 0 5.7 5.7l1.3-1.3' }),
      ])
    }

    /* --------------------------------- styles -------------------------------- */

    const CSS = [
      '.dsh-agent-toolbox{position:relative;box-sizing:border-box;height:100%;min-height:0;display:flex;flex-direction:column;',
      '  color:var(--dsw-alias-label-primary,#e8e8ea);',
      '  font:13px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI",sans-serif}',
      '.dsh-agent-toolbox *{box-sizing:border-box}',
      '.dsh-agent-toolbox-head{flex:none;display:flex;align-items:center;gap:6px;padding:10px 12px 4px;flex-wrap:wrap}',
      '.dsh-agent-toolbox-title{flex:1;min-width:0;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-agent-toolbox-ghost{all:unset;cursor:pointer;flex:none;display:inline-flex;align-items:center;height:24px;padding:0 8px;',
      '  border-radius:var(--dsw-radius-sm,8px);font-size:12px;color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap}',
      '.dsh-agent-toolbox-ghost:hover{background:var(--dsw-alias-interactive-bg-hover,#ffffff14);color:var(--dsw-alias-label-primary,#e8e8ea)}',
      '.dsh-agent-toolbox-ghost[disabled]{opacity:.45;cursor:default}',
      '.dsh-agent-toolbox-card:focus-visible,.dsh-agent-toolbox-ghost:focus-visible,.dsh-agent-toolbox-search:focus-visible{outline:2px solid var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);outline-offset:2px}',
      '.dsh-agent-toolbox-sub{flex:none;display:flex;align-items:center;gap:6px;padding:0 12px 6px;font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-agent-toolbox-body{flex:1;min-height:0;overflow:auto;padding:2px 12px 12px;overscroll-behavior:contain}',
      '.dsh-agent-toolbox-intro{font-size:12px;color:var(--dsw-alias-label-tertiary,#9a9aa2);padding:0 0 8px}',
      '.dsh-agent-toolbox-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}',
      '.dsh-agent-toolbox-card{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:5px;min-width:0;padding:10px 10px 9px;',
      '  border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1,#1f1f22);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a)}',
      '.dsh-agent-toolbox-card:hover{border-color:var(--dsw-alias-border-l1,#ffffff33)}',
      '.dsh-agent-toolbox-cardHead{display:flex;align-items:center;gap:6px;min-width:0}',
      '.dsh-agent-toolbox-cardIcon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:8px;',
      '  background:var(--dsw-alias-interactive-bg-hover,#ffffff14);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-agent-toolbox-cardTitle{flex:1;min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dsh-agent-toolbox-cardCount{font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2);font-variant-numeric:tabular-nums}',
      '.dsh-agent-toolbox-cardShort{font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-secondary,#b9b9c0)}',
      '.dsh-agent-toolbox-cardArrow{font-size:11px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-agent-toolbox-rule{font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary,#b9b9c0);',
      '  background:var(--dsw-alias-bg-layer-1,#1f1f22);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);',
      '  border-radius:var(--dsw-radius-sm,8px);padding:8px 9px;margin:0 0 8px}',
      '.dsh-agent-toolbox-search{width:100%;height:28px;border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);border-radius:var(--dsw-radius-sm,8px);',
      '  background:transparent;color:inherit;font:inherit;font-size:12px;padding:0 9px;outline:0;margin:0 0 8px}',
      '.dsh-agent-toolbox-search:focus{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-agent-toolbox-search::placeholder{color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-agent-toolbox-group{display:flex;align-items:center;gap:6px;margin:10px 0 6px;font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary,#b9b9c0)}',
      '.dsh-agent-toolbox-group:first-child{margin-top:0}',
      '.dsh-agent-toolbox-list{display:flex;flex-direction:column;gap:6px}',
      '.dsh-agent-toolbox-item{border-radius:var(--dsw-radius-sm,8px);border:0.5px solid var(--dsw-alias-border-l3,#ffffff1a);',
      '  background:var(--dsw-alias-bg-layer-1,#1f1f22);padding:8px 9px;display:flex;flex-direction:column;gap:3px;min-width:0}',
      '.dsh-agent-toolbox-itemHead{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}',
      '.dsh-agent-toolbox-name{font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:600;color:var(--dsw-alias-label-primary,#e8e8ea);word-break:break-word}',
      '.dsh-agent-toolbox-desc{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#b9b9c0);word-break:break-word}',
      '.dsh-agent-toolbox-meta{font-size:11px;line-height:1.45;color:var(--dsw-alias-label-tertiary,#9a9aa2);word-break:break-word}',
      '.dsh-agent-toolbox-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px}',
      '.dsh-agent-toolbox-badge{flex:none;display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;font-size:10.5px;line-height:1;',
      '  border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);color:var(--dsw-alias-label-secondary,#b9b9c0);white-space:nowrap}',
      '.dsh-agent-toolbox-badgeBrand{border-color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color,#4d8dff)}',
      '.dsh-agent-toolbox-badgeError{border-color:var(--dsw-alias-state-error-primary,#f56c6c);color:var(--dsw-alias-state-error-primary,#f56c6c)}',
      '.dsh-agent-toolbox-spacer{flex:1}',
      '.dsh-agent-toolbox-tools{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;max-height:220px;overflow:auto}',
      '.dsh-agent-toolbox-tool{display:inline-flex;align-items:center;max-width:100%;padding:2px 6px;border-radius:6px;background:var(--dsw-alias-interactive-bg-hover,#ffffff14);',
      '  font:10.5px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-secondary,#b9b9c0);word-break:break-all}',
      '.dsh-agent-toolbox-empty{padding:18px 6px;text-align:center;font-size:12px;color:var(--dsw-alias-label-tertiary,#9a9aa2)}',
      '.dsh-agent-toolbox-err{margin:0 12px 6px;padding:7px 9px;border-radius:var(--dsw-radius-sm,8px);font-size:11.5px;line-height:1.5;',
      '  color:var(--dsw-alias-state-error-primary,#f56c6c);background:var(--dsw-alias-bg-layer-1,#1f1f22);border:0.5px solid var(--dsw-alias-state-error-primary,#f56c6c);',
      '  display:flex;align-items:center;gap:6px}',
      '.dsh-agent-toolbox-overlay{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:#00000066;padding:16px}',
      '.dsh-agent-toolbox-modal{box-sizing:border-box;width:min(460px,94vw);max-height:82vh;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:13px;',
      '  border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2,#26262b);color:var(--dsw-alias-label-primary,#e8e8ea);',
      '  border:0.5px solid var(--dsw-alias-border-l3,#ffffff1f);font-size:12px;line-height:1.55;box-shadow:0 12px 40px #00000059}',
      '.dsh-agent-toolbox-modalHead{display:flex;align-items:center;gap:8px}',
      '.dsh-agent-toolbox-modalTitle{flex:1;font-size:13.5px;font-weight:600}',
      '.dsh-agent-toolbox-note{font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary,#b9b9c0);margin:0}',
    ].join('\n')

    /* -------------------------------- helpers -------------------------------- */

    function badge(text, key, tone) {
      return h('span', { key: key || text, className: ROOT + '-badge' + (tone ? ' ' + ROOT + '-badge' + tone : '') }, text)
    }

    function categoryCards(snapshot, t) {
      const mcp = (snapshot && snapshot.mcp) || []
      const cli = (snapshot && snapshot.cli) || { runtime: [], commands: [] }
      const skills = (snapshot && snapshot.skills) || []
      const connectors = (snapshot && snapshot.connectors) || []
      const runtime = cli.runtime || []
      const commands = cli.commands || []
      const okCount = commands.filter((c) => c.available).length
      return [
        { id: 'mcp', title: t('category.mcp.title'), short: t('category.mcp.short'), count: fill(t, 'category.mcp.count', { n: mcp.length }), rule: t('category.mcp.rule') },
        { id: 'cli', title: t('category.cli.title'), short: t('category.cli.short'), count: fill(t, 'category.cli.count', { env: runtime.length, n: commands.length, ok: okCount }), rule: t('category.cli.rule') },
        { id: 'skill', title: t('category.skill.title'), short: t('category.skill.short'), count: fill(t, 'category.skill.count', { n: skills.length }), rule: t('category.skill.rule') },
        { id: 'computerUse', title: t('category.computerUse.title'), short: t('category.computerUse.short'), count: t('category.computerUse.count'), rule: t('category.computerUse.rule') },
        { id: 'connector', title: t('category.connector.title'), short: t('category.connector.short'), count: fill(t, 'category.connector.count', { n: connectors.length }), rule: t('category.connector.rule') },
      ]
    }

    function renderMcpDetail(snapshot, t, search, expanded, setExpanded, onForce) {
      const q = search.trim().toLowerCase()
      const servers = (snapshot.mcp || []).filter((s) => {
        if (q === '') return true
        const hay = [s.name, s.hint || '', s.state || '', mcpStateText(t, s.state), ...(s.tools || [])].join('\n').toLowerCase()
        return hay.includes(q)
      })
      if (servers.length === 0) return h('div', { key: 'empty', className: ROOT + '-empty' }, t(q === '' ? 'empty.mcp' : 'detail.empty'))
      return h('div', { key: 'list', className: ROOT + '-list' }, servers.map((s) => {
        const allTools = s.tools || []
        const filteredTools = q === '' ? allTools : allTools.filter((name) => name.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || String(s.hint || '').toLowerCase().includes(q))
        const showTools = q !== '' ? filteredTools.length > 0 : !!expanded[s.name]
        const stateText = mcpStateText(t, s.state)
        const tone = s.state === 'connected' ? 'Brand' : ((s.state === 'failed' || s.state === 'closed') ? 'Error' : '')
        const badges = [badge(stateText, 'state', tone)]
        if (s.toolCount !== null && s.toolCount !== undefined) badges.push(badge(fill(t, 'mcp.tools.badge', { n: s.toolCount }), 'count'))
        const toggle = q === '' && allTools.length > 0 ? h('button', {
          key: 'toggle', type: 'button', className: ROOT + '-ghost', 'aria-expanded': showTools,
          onClick: () => setExpanded((prev) => Object.assign({}, prev, { [s.name]: !prev[s.name] })),
        }, showTools ? t('mcp.tools.hide') : fill(t, 'mcp.tools.show', { n: allTools.length })) : null
        const toolArea = []
        if (s.toolsState === 'pending') toolArea.push(h('div', { key: 'pending', className: ROOT + '-meta' }, t('mcp.tools.pending')))
        else if (s.toolsState === 'refreshing') toolArea.push(h('div', { key: 'refreshing', className: ROOT + '-meta' }, t('mcp.tools.refreshing')))
        else if (s.toolsState === 'failed') toolArea.push(h('div', { key: 'failed', className: ROOT + '-itemHead' }, [
          h('span', { key: 'msg', className: ROOT + '-meta', style: { flex: 1 } }, fill(t, 'mcp.tools.failed', { msg: s.toolsError || '' })),
          h('button', { key: 'retry', type: 'button', className: ROOT + '-ghost', onClick: onForce }, t('mcp.tools.retry')),
        ]))
        else if (s.toolsState === 'offline') toolArea.push(h('div', { key: 'offline', className: ROOT + '-meta' }, t('mcp.tools.offline')))
        else if (s.toolsState === 'disabled') toolArea.push(h('div', { key: 'disabled', className: ROOT + '-meta' }, t('mcp.state.disabled')))
        if (showTools && filteredTools.length > 0) {
          toolArea.push(h('div', { key: 'tools', className: ROOT + '-tools' }, filteredTools.map((name, i) => h('span', { key: name + '_' + i, className: ROOT + '-tool' }, name))))
        }
        if (showTools && s.truncated) toolArea.push(h('div', { key: 'trunc', className: ROOT + '-meta' }, fill(t, 'mcp.tools.truncated', { n: allTools.length })))
        if (s.toolsState === 'ok' && allTools.length === 0) toolArea.push(h('div', { key: 'none', className: ROOT + '-meta' }, t('mcp.tools.empty')))
        return h('div', { key: s.name, className: ROOT + '-item' }, [
          h('div', { key: 'head', className: ROOT + '-itemHead' }, [
            h('span', { key: 'name', className: ROOT + '-name' }, s.name),
            ...badges,
            h('span', { key: 'spacer', className: ROOT + '-spacer' }),
            toggle,
          ]),
          s.hint ? h('div', { key: 'hint', className: ROOT + '-desc' }, s.hint) : null,
          s.stateDetail ? h('div', { key: 'detail', className: ROOT + '-meta' }, s.stateDetail) : null,
          ...toolArea,
        ])
      }))
    }

    function renderCliDetail(snapshot, t, search) {
      const q = search.trim().toLowerCase()
      const cli = snapshot.cli || { runtime: [], commands: [] }
      const match = (name, description) => q === '' || (name + ' ' + description).toLowerCase().includes(q)
      const runtime = (cli.runtime || []).filter((item) => match(item.name, item.description))
      const commands = (cli.commands || []).filter((item) => match(item.name, item.description) || String(item.path || '').toLowerCase().includes(q) || String(item.group || '').toLowerCase().includes(q))
      const blocks = []
      if (runtime.length > 0) {
        blocks.push(h('div', { key: 'runtime' }, [
          h('div', { key: 'title', className: ROOT + '-group' }, t('cli.runtime.title')),
          h('div', { key: 'list', className: ROOT + '-list' }, runtime.map((item) => h('div', { key: item.name, className: ROOT + '-item' }, [
            h('div', { key: 'head', className: ROOT + '-itemHead' }, [
              h('span', { key: 'name', className: ROOT + '-name' }, item.name),
              badge(t('detail.available'), 'ok', 'Brand'),
            ]),
            h('div', { key: 'desc', className: ROOT + '-desc' }, item.description),
          ]))),
        ]))
      }
      const groupOrder = []
      const grouped = {}
      for (const item of commands) {
        if (!grouped[item.groupId]) {
          grouped[item.groupId] = { title: item.group, items: [] }
          groupOrder.push(item.groupId)
        }
        grouped[item.groupId].items.push(item)
      }
      for (const gid of groupOrder) {
        const g = grouped[gid]
        const okCount = g.items.filter((x) => x.available).length
        blocks.push(h('div', { key: 'group_' + gid }, [
          h('div', { key: 'title', className: ROOT + '-group' }, g.title + ' · ' + fill(t, 'cli.commands.available', { ok: okCount, total: g.items.length })),
          h('div', { key: 'list', className: ROOT + '-list' }, g.items.map((item) => h('div', { key: item.name, className: ROOT + '-item' }, [
            h('div', { key: 'head', className: ROOT + '-itemHead' }, [
              h('span', { key: 'name', className: ROOT + '-name' }, item.name),
              badge(item.available ? t('detail.available') : t('detail.missing'), 'state', item.available ? 'Brand' : ''),
            ]),
            h('div', { key: 'desc', className: ROOT + '-desc' }, item.description),
            item.path ? h('div', { key: 'path', className: ROOT + '-meta ' + ROOT + '-mono' }, item.path) : null,
          ]))),
        ]))
      }
      if (blocks.length === 0) return h('div', { key: 'empty', className: ROOT + '-empty' }, t(q === '' ? 'empty.cli' : 'detail.empty'))
      return h('div', { key: 'cli' }, blocks)
    }

    function renderSkillDetail(snapshot, t, search) {
      const q = search.trim().toLowerCase()
      const skills = (snapshot.skills || []).filter((s) => {
        if (q === '') return true
        const sourceKey = 'skill.source.' + s.source
        const sourceText = t(sourceKey) === sourceKey ? s.source : t(sourceKey)
        return [s.name, s.description, s.whenToUse, s.source, sourceText, s.path].join('\n').toLowerCase().includes(q)
      })
      if (skills.length === 0) return h('div', { key: 'empty', className: ROOT + '-empty' }, t(q === '' ? 'empty.skill' : 'detail.empty'))
      return h('div', { key: 'list', className: ROOT + '-list' }, skills.map((s) => {
        const sourceKey = 'skill.source.' + s.source
        const sourceText = t(sourceKey) === sourceKey ? (s.source || t('skill.source.custom')) : t(sourceKey)
        return h('div', { key: s.name, className: ROOT + '-item' }, [
          h('div', { key: 'head', className: ROOT + '-itemHead' }, [
            h('span', { key: 'name', className: ROOT + '-name' }, s.name),
            badge(sourceText, 'source'),
          ]),
          s.description ? h('div', { key: 'desc', className: ROOT + '-desc' }, s.description) : null,
          s.path ? h('div', { key: 'path', className: ROOT + '-meta ' + ROOT + '-mono' }, s.path) : null,
        ])
      }))
    }

    function renderComputerUseDetail(snapshot, t, search) {
      const cu = snapshot.computerUse || {}
      const q = search.trim().toLowerCase()
      const tool = String(cu.tool || 'cua')
      const caps = (cu.capabilities || []).filter((c) => q === '' || c.toLowerCase().includes(q) || tool.includes(q) || String(cu.description || '').toLowerCase().includes(q))
      if (q !== '' && caps.length === 0) return h('div', { key: 'empty', className: ROOT + '-empty' }, t('detail.empty'))
      return h('div', { key: 'list', className: ROOT + '-list' }, [
        h('div', { key: tool, className: ROOT + '-item' }, [
          h('div', { key: 'head', className: ROOT + '-itemHead' }, [
            h('span', { key: 'name', className: ROOT + '-name' }, tool),
            badge(t('category.computerUse.title'), 'kind', 'Brand'),
          ]),
          cu.description ? h('div', { key: 'desc', className: ROOT + '-desc' }, cu.description) : null,
          cu.prerequisite ? h('div', { key: 'prereq', className: ROOT + '-meta' }, fill(t, 'computerUse.prerequisite', { name: cu.prerequisite })) : null,
          h('div', { key: 'capTitle', className: ROOT + '-meta' }, t('computerUse.capabilities')),
          h('div', { key: 'caps', className: ROOT + '-tools' }, caps.map((c, i) => h('span', { key: c + '_' + i, className: ROOT + '-tool' }, c))),
        ]),
      ])
    }

    function renderConnectorDetail(snapshot, t, search) {
      const q = search.trim().toLowerCase()
      const list = (snapshot.connectors || []).filter((c) => q === '' || [c.name, c.description, (c.packages || []).map((p) => p.name + ' ' + p.version).join(' '), (c.evidence || []).join(' '), (c.mcpServers || []).map((m) => m.name + ' ' + mcpStateText(t, m.state)).join(' '), (c.underlying || []).join(' ')].join('\n').toLowerCase().includes(q))
      if (list.length === 0) return h('div', { key: 'empty', className: ROOT + '-empty' }, t(q === '' ? 'empty.connector' : 'detail.empty'))
      return h('div', { key: 'list', className: ROOT + '-list' }, list.map((c) => {
        const metaLines = []
        for (const p of (c.packages || [])) metaLines.push(fill(t, 'connector.packagesLine', { value: p.name + ' ' + p.version }))
        for (const e of (c.evidence || [])) metaLines.push(fill(t, 'connector.evidenceLine', { value: e }))
        for (const m of (c.mcpServers || [])) metaLines.push(fill(t, 'connector.mcpLine', { name: m.name, state: mcpStateText(t, m.state) }))
        return h('div', { key: c.id, className: ROOT + '-item' }, [
          h('div', { key: 'head', className: ROOT + '-itemHead' }, [
            h('span', { key: 'name', className: ROOT + '-name' }, c.name),
            badge(c.installed ? t('connector.installed') : t('connector.notInstalled'), 'installed', c.installed ? 'Brand' : ''),
          ]),
          h('div', { key: 'desc', className: ROOT + '-desc' }, c.description),
          metaLines.length > 0 ? h('div', { key: 'meta', className: ROOT + '-meta' }, metaLines.join(' · ')) : null,
          (c.underlying && c.underlying.length > 0) ? h('div', { key: 'under', className: ROOT + '-meta' }, fill(t, 'connector.underlying', { list: c.underlying.join(' / ') })) : null,
        ])
      }))
    }

    /* ------------------------------- components ------------------------------- */

    function Panel(props) {
      const t = translator(props)
      const tRef = useRef(t)
      tRef.current = t
      const [snapshot, setSnapshot] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [stale, setStale] = useState(false)
      const [category, setCategory] = useState('')
      const [search, setSearch] = useState('')
      const [notesOpen, setNotesOpen] = useState(false)
      const [expanded, setExpanded] = useState({})
      const live = useRef(true)
      const seqRef = useRef(0)
      const abortRef = useRef(null)
      const sessionId = typeof props.sessionId === 'string' ? props.sessionId : ''

      const load = useCallback(async (silent, force) => {
        const seq = seqRef.current + 1
        seqRef.current = seq
        if (abortRef.current) {
          try { abortRef.current.abort() } catch { /* ignore */ }
        }
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
        abortRef.current = controller
        let timer = null
        if (controller) timer = setTimeout(() => { try { controller.abort() } catch { /* ignore */ } }, 15000)
        const url = API + '/snapshot?sessionId=' + encodeURIComponent(sessionId) + (force ? '&refresh=1' : '')
        try {
          const fetchOptions = { headers: { accept: 'application/json' }, cache: 'no-store' }
          if (controller) fetchOptions.signal = controller.signal
          const response = await fetch(url, fetchOptions)
          const payload = await response.json().catch(() => ({}))
          if (!response.ok || payload.ok !== true) throw new Error(payload.message || ('HTTP ' + response.status))
          if (!live.current || seq !== seqRef.current) return
          setSnapshot(payload.snapshot)
          setError('')
          setStale(false)
        } catch (e) {
          if (!live.current || seq !== seqRef.current) return
          const msg = String((e && e.message) || e)
          if (silent) setStale(true)
          else setError(fill(tRef.current, 'panel.error', { msg: msg }))
        } finally {
          if (timer) clearTimeout(timer)
          if (live.current && seq === seqRef.current) setLoading(false)
        }
      }, [sessionId])

      useEffect(() => {
        live.current = true
        void load(false, false)
        const timer = setInterval(() => { void load(true, false) }, 8000)
        return () => {
          live.current = false
          clearInterval(timer)
          if (abortRef.current) {
            try { abortRef.current.abort() } catch { /* ignore */ }
          }
        }
      }, [load])

      const forceRefresh = useCallback(() => {
        setLoading(true)
        void load(false, true)
      }, [load])

      useEffect(() => {
        if (!notesOpen) return undefined
        const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); setNotesOpen(false) } }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [notesOpen])

      const cards = categoryCards(snapshot, t)
      const current = cards.find((c) => c.id === category) || null
      const openCategory = (id) => { setCategory(id); setSearch(''); setExpanded({}) }
      const back = () => { setCategory(''); setSearch('') }

      let content = null
      if (category === '' || !current) {
        if (!snapshot) {
          content = h('div', { key: 'home', className: ROOT + '-body' }, [
            h('div', { key: 'intro', className: ROOT + '-intro' }, t('panel.intro')),
            h('div', { key: 'empty', className: ROOT + '-empty' }, error !== '' ? t('panel.failedEmpty') : t('panel.loading')),
          ])
        } else {
          content = h('div', { key: 'home', className: ROOT + '-body' }, [
            h('div', { key: 'intro', className: ROOT + '-intro' }, t('panel.intro')),
            h('div', { key: 'cards', className: ROOT + '-cards' }, cards.map((c) => h('button', {
              key: c.id, type: 'button', className: ROOT + '-card', onClick: () => openCategory(c.id),
            }, [
              h('span', { key: 'head', className: ROOT + '-cardHead' }, [
                h('span', { key: 'icon', className: ROOT + '-cardIcon' }, h(CategoryIcon, { id: c.id, size: 15 })),
                h('span', { key: 'title', className: ROOT + '-cardTitle' }, c.title),
              ]),
              h('span', { key: 'count', className: ROOT + '-cardCount' }, c.count),
              h('span', { key: 'short', className: ROOT + '-cardShort' }, c.short),
              h('span', { key: 'open', className: ROOT + '-cardArrow' }, t('category.open')),
            ]))),
          ])
        }
      } else {
        let detailContent = null
        if (!snapshot) {
          detailContent = h('div', { key: 'loading', className: ROOT + '-empty' }, error !== '' ? t('panel.failedEmpty') : t('panel.loading'))
        } else if (category === 'mcp') {
          detailContent = renderMcpDetail(snapshot, t, search, expanded, setExpanded, forceRefresh)
        } else if (category === 'cli') {
          detailContent = renderCliDetail(snapshot, t, search)
        } else if (category === 'skill') {
          detailContent = renderSkillDetail(snapshot, t, search)
        } else if (category === 'computerUse') {
          detailContent = renderComputerUseDetail(snapshot, t, search)
        } else if (category === 'connector') {
          detailContent = renderConnectorDetail(snapshot, t, search)
        }
        content = h('div', { key: 'detail', className: ROOT + '-body' }, [
          h('div', { key: 'rule', className: ROOT + '-rule' }, current.rule),
          h('input', {
            key: 'search', className: ROOT + '-search', type: 'search',
            placeholder: fill(t, 'detail.search', { cat: current.title }),
            'aria-label': fill(t, 'detail.search', { cat: current.title }),
            value: search, onChange: (e) => setSearch(e.target.value),
          }),
          detailContent,
        ])
      }

      const warnings = (snapshot && snapshot.warnings) || []
      const warningBlock = warnings.length > 0
        ? h('div', { key: 'warnings', className: ROOT + '-meta', style: { margin: '0 12px 6px' } }, warnings.join(' · '))
        : null
      const staleBlock = stale && snapshot
        ? h('div', { key: 'stale', className: ROOT + '-meta', role: 'status', style: { margin: '0 12px 6px' } }, fill(t, 'panel.stale', { time: fmtTime(snapshot.generatedAt) }))
        : null

      return h('div', { className: ROOT }, [
        h('style', { key: 'css' }, CSS),
        h('div', { key: 'head', className: ROOT + '-head' }, [
          category !== '' ? h('button', { key: 'back', type: 'button', className: ROOT + '-ghost', onClick: back }, t('detail.back')) : null,
          h('span', { key: 'title', className: ROOT + '-title' }, category === '' || !current ? t('panel.title') : current.title),
          h('button', { key: 'notes', type: 'button', className: ROOT + '-ghost', onClick: () => setNotesOpen(true) }, t('panel.notes')),
          h('button', { key: 'refresh', type: 'button', className: ROOT + '-ghost', disabled: loading, onClick: forceRefresh }, loading ? t('panel.refreshing') : t('panel.refresh')),
        ]),
        h('div', { key: 'sub', className: ROOT + '-sub' }, [
          h('span', { key: 'txt', className: ROOT + '-subDot' }, snapshot ? fill(t, 'panel.updatedAt', { time: fmtTime(snapshot.generatedAt) }) : (error !== '' ? t('panel.failedSub') : t('panel.loading'))),
        ]),
        staleBlock,
        error !== '' ? h('div', { key: 'err', className: ROOT + '-err', role: 'alert' }, [
          h('span', { key: 'msg', style: { flex: 1 } }, error),
          h('button', { key: 'retry', type: 'button', className: ROOT + '-ghost', onClick: forceRefresh }, t('panel.retry')),
        ]) : null,
        warningBlock,
        content,
        notesOpen ? h('div', { key: 'overlay', className: ROOT + '-overlay', onClick: (e) => { if (e.target === e.currentTarget) setNotesOpen(false) } }, [
          h('div', { key: 'modal', className: ROOT + '-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('notes.title') }, [
            h('div', { key: 'mh', className: ROOT + '-modalHead' }, [
              h('span', { key: 'mt', className: ROOT + '-modalTitle' }, t('notes.title')),
              h('button', { key: 'mc', type: 'button', className: ROOT + '-ghost', autoFocus: true, onClick: () => setNotesOpen(false) }, t('notes.close')),
            ]),
            ['notes.intro', 'notes.mcp', 'notes.cli', 'notes.skill', 'notes.cu', 'notes.connector', 'notes.overlap', 'notes.builtin'].map((key) => h('p', { key: key, className: ROOT + '-note' }, t(key))),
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
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'agent-toolbox: dictionaries')
        const definition = {
          id: PKG,
          kind: KIND,
          priority: 'extension',
          title: () => tr('tab.title'),
          guide: [{
            id: 'agent-toolbox',
            order: 47,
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
        }, 'agent-toolbox: tab')
      },
    }
  },
})
