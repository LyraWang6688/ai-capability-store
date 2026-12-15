#!/usr/bin/env python3
"""Render the DSH investment review workbench from state/investment.json.

Read-only. Writes $WORKBENCH_RUNTIME/investment.html.
"""
from __future__ import annotations

import html
import json
import os
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RUNTIME = Path(
    os.environ.get("WORKBENCH_RUNTIME", Path.home() / "Documents/workplace/workbench-runtime")
)
STATE = RUNTIME / "state" / "investment.json"
DETAIL = RUNTIME / "state" / "investment_detail.json"
OUT = RUNTIME / "investment.html"


def yuan(value, signed=False, digits=2):
    if value is None:
        return "—"
    sign = ""
    if value < 0:
        sign = "-"
    elif signed and value > 0:
        sign = "+"
    return f"{sign}¥{abs(value):,.{digits}f}"


def pct(value, signed=True):
    if value is None:
        return "—"
    sign = "+" if signed and value > 0 else ""
    return f"{sign}{value:.2f}%"


def esc(value):
    return html.escape(str(value), quote=True)


def as_display_time(value):
    try:
        return datetime.fromisoformat(value).strftime("%Y-%m-%d %H:%M")
    except Exception:
        return str(value)


CSS = """
:root {
  --paper: #f5f2ea;
  --card: #fffdf8;
  --ink: #1b1b1d;
  --muted: #6d6a63;
  --line: #e3dccd;
  --navy: #1e3a5f;
  --navy-soft: #e9eef5;
  --amber: #b45309;
  --green: #15803d;
  --red: #b91c1c;
  --shadow: 0 12px 40px rgba(30, 35, 45, .06);
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  padding: 36px 28px 64px;
  background:
    radial-gradient(1100px 520px at 12% -8%, #eef3f8 0, transparent 60%),
    radial-gradient(900px 460px at 92% 0%, #f7efe2 0, transparent 55%),
    var(--paper);
  color: var(--ink);
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif;
  line-height: 1.55;
}
.wrap { max-width: 1280px; margin: 0 auto; }
.eyebrow { font-size: 11px; letter-spacing: .2em; color: var(--navy); font-weight: 800; }
h1 { margin: 10px 0 6px; font-size: 40px; line-height: 1.12; letter-spacing: -.035em; }
.lead { color: var(--muted); font-size: 14px; max-width: 720px; }
.topline { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; }
.badge {
  flex: 0 0 auto; border: 1px solid var(--line); background: rgba(255,255,255,.7);
  border-radius: 14px; padding: 10px 14px; font-size: 12px; color: var(--muted);
  min-width: 220px;
}
.badge strong { display: block; color: var(--ink); font-size: 13px; margin-bottom: 2px; }
.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin: 26px 0 22px; }
.card-link {
  display: block; text-decoration: none; color: inherit;
  background: var(--card); border: 1px solid var(--line); border-radius: 18px;
  padding: 18px; box-shadow: var(--shadow); transition: transform .15s ease, border-color .15s ease;
}
.card-link:hover { transform: translateY(-2px); border-color: #cfc5b3; }
.card-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.card-title { font-size: 16px; font-weight: 750; }
.card-desc { color: var(--muted); font-size: 12px; margin-top: 6px; }
.icon {
  width: 38px; height: 38px; border-radius: 12px; background: var(--navy-soft);
  display: grid; place-items: center; font-size: 18px;
}
.arrow { color: var(--navy); font-size: 18px; }
.grid { display: grid; grid-template-columns: 1.55fr 1fr; gap: 18px; align-items: start; }
.panel {
  background: var(--card); border: 1px solid var(--line); border-radius: 20px;
  padding: 22px; box-shadow: var(--shadow);
}
.panel h2 { margin: 0; font-size: 18px; letter-spacing: -.01em; }
.panel .sub { color: var(--muted); font-size: 12px; margin-top: 3px; }
.section-title { font-size: 11px; letter-spacing: .16em; color: var(--muted); font-weight: 800; margin: 20px 0 8px; }
.item { border-top: 1px solid var(--line); padding: 14px 0; display: grid; grid-template-columns: 34px 1fr auto; gap: 12px; }
.item:first-of-type { border-top: 0; padding-top: 4px; }
.num { font-size: 12px; font-weight: 800; color: var(--muted); padding-top: 2px; }
.item-title { font-size: 14px; font-weight: 750; }
.item-reason { color: var(--muted); font-size: 12.5px; margin-top: 3px; }
.item-next { color: var(--navy); font-size: 12px; margin-top: 5px; }
.pill {
  display: inline-block; border: 1px solid var(--line); border-radius: 999px;
  padding: 3px 9px; font-size: 11px; color: var(--muted); margin-right: 5px;
}
.pill.amber { border-color: #f0d2a8; background: #fdf4e7; color: var(--amber); }
.pill.green { border-color: #c8e6d2; background: #effaf3; color: var(--green); }
.pill.red { border-color: #f0c9c9; background: #fdf0f0; color: var(--red); }
.btn {
  border: 1px solid var(--line); background: #fff; color: var(--ink);
  border-radius: 10px; padding: 7px 10px; font-size: 12px; cursor: pointer;
  transition: background .15s ease, border-color .15s ease;
}
.btn:hover { background: var(--navy-soft); border-color: #c9d5e5; }
.kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
.kpi { background: #f8f5ec; border-radius: 14px; padding: 13px 14px; }
.kpi .n { font-size: 24px; font-weight: 800; letter-spacing: -.03em; }
.kpi .l { color: var(--muted); font-size: 11px; margin-top: 2px; }
.pos { color: var(--red); }
.neg { color: var(--green); }
.note { color: var(--muted); font-size: 12px; margin-top: 12px; }
.rule { border: 0; border-top: 1px solid var(--line); margin: 18px 0; }
.pipeline { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px; }
.step { position: relative; padding: 14px 14px 14px 16px; border-radius: 14px; background: #f8f5ec; }
.step.active { background: var(--navy); color: #fff; }
.step .k { font-size: 11px; opacity: .65; letter-spacing: .12em; }
.step .t { font-size: 14px; font-weight: 750; margin-top: 4px; }
.step .d { font-size: 11.5px; opacity: .75; margin-top: 4px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.actions .btn { padding: 9px 12px; border-radius: 999px; background: var(--card); }
.market-bar { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin:0 0 18px; padding:12px 16px; border:1px solid var(--line); border-radius:14px; background:rgba(255,255,255,.65); font-size:12px; color:var(--muted); }
.market-label { font-weight:800; color:var(--ink); letter-spacing:.08em; font-size:11px; }
.market-item { color:var(--ink); }
.market-item b { margin-right:4px; }
.market-empty { color:var(--amber); font-weight:650; }
.market-help { margin-left:auto; color:var(--muted); }
.table-wrap { overflow-x:auto; }
.holdings { width:100%; border-collapse:collapse; font-size:12.5px; margin-top:12px; min-width:760px; }
.holdings th { text-align:left; color:var(--muted); font-size:10.5px; letter-spacing:.08em; font-weight:800; padding:0 8px 8px; border-bottom:1px solid var(--line); }
.holdings td { padding:9px 8px; border-top:1px solid var(--line); vertical-align:middle; }
.holdings td.num2 { font-variant-numeric:tabular-nums; white-space:nowrap; }
.split { display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-top:16px; }
.dist-row { display:grid; grid-template-columns:96px 1fr 44px; gap:8px; align-items:center; margin:7px 0; font-size:12px; }
.dist-name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dist-track { height:7px; background:#eee9de; border-radius:99px; overflow:hidden; }
.dist-track i { display:block; height:100%; background:var(--navy); border-radius:99px; }
.dist-val { text-align:right; color:var(--muted); font-variant-numeric:tabular-nums; }
.missing { margin:8px 0 0; padding-left:18px; color:var(--muted); font-size:12.5px; }
.missing strong { color:var(--ink); }
.foot { margin-top: 26px; color: var(--muted); font-size: 12px; }
.toast {
  position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%) translateY(20px);
  background: #1b1b1d; color: #fff; border-radius: 999px; padding: 10px 16px;
  font-size: 12px; opacity: 0; pointer-events: none; transition: all .2s ease; z-index: 10;
}
.toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
@media (max-width: 1000px) {
  .cards, .grid, .pipeline, .split { grid-template-columns: 1fr; }
  .topline { flex-direction: column; }
  .market-help { margin-left: 0; }
  h1 { font-size: 32px; }
}
"""

JS = """
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}
function copyText(text, label) {
  const done = () => toast(label + ' 已复制，去 DSH 对话粘贴执行');
  const fallback = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
    } catch (err) {
      toast('复制失败，请手动选择指令');
    }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(fallback);
  } else {
    fallback();
  }
}
document.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-prompt]');
  if (!btn) return;
  event.preventDefault();
  copyText(btn.getAttribute('data-prompt'), btn.getAttribute('data-label') || '指令');
});
"""


def prompt_for(item):
    if item.get("id") == "investment:qty":
        return (
            "核对当前持仓里没有持有数量的标的：先把它们逐个列出来，"
            "再判断是空仓、漏填还是数据同步问题；不要用 0 代替缺失。"
            "只做核对建议，不改飞书表。"
        )
    if item.get("id") == "investment:attribution":
        return (
            "按今日盈亏贡献拆解当前持仓：列出拖累前三和拉动前三，"
            "每个都给金额、占比和可核验依据；再查这几只今天的公告/新闻，"
            "判断是否基本面变化。没有变化就只记录，不给买卖指令。"
        )
    return item.get("next_action") or "按投资台口径复核当前持仓。"


def item_html(item, index):
    status = item.get("status") or "review"
    pill_class = {"review": "amber", "ok": "green", "blocked": "red"}.get(status, "")
    label = {"review": "待复核", "ok": "正常", "blocked": "阻断"}.get(status, status)
    prompt = prompt_for(item)
    return f"""
      <div class="item">
        <div class="num">{index:02d}</div>
        <div>
          <div class="item-title">{esc(item.get('title') or '')}</div>
          <div class="item-reason">{esc(item.get('reason') or '')}</div>
          <div class="item-next">下一步：{esc(item.get('next_action') or '')}</div>
        </div>
        <div>
          <span class="pill {pill_class}">{label}</span>
          <button class="btn" data-prompt="{esc(prompt)}" data-label="{esc(item.get('title') or '复核')}">复制指令</button>
        </div>
      </div>"""


def build_page(state):
    c = state.get("counters") or {}
    items = state.get("items") or []
    as_of = as_display_time(state.get("as_of") or "")
    freshness = (state.get("source") or {}).get("freshness") or ""
    day_pct = c.get("day_pct")
    day_class = "pos" if (day_pct or 0) > 0 else ("neg" if (day_pct or 0) < 0 else "")
    missing = c.get("missing_qty") or 0
    top3 = c.get("top3_pct")
    headline = f"{c.get('holdings', 0)} 只持仓，先看 {missing} 个数据缺口和今日拖累。" if missing else f"{c.get('holdings', 0)} 只持仓，今天先做一次复核。"
    queue = "".join(item_html(item, i + 1) for i, item in enumerate(items)) or '<p class="note">没有阻断项。</p>'
    review_count = sum(1 for item in items if item.get("status") != "ok")

    detail = {}
    if DETAIL.exists():
        try:
            detail = json.loads(DETAIL.read_text(encoding="utf-8"))
        except Exception:
            detail = {}
    market = detail.get("market") or {}
    top = detail.get("top") or []
    platforms = detail.get("platforms") or []
    asset_types = detail.get("asset_types") or []
    missing_names = detail.get("missing_qty") or []

    if market.get("available") and market.get("items"):
        market_items = []
        for item in market["items"]:
            name = item.get("name") or item.get("指数名称") or ""
            value = item.get("price") or item.get("最新价") or ""
            change = item.get("pct") or item.get("涨跌幅")
            cls = "pos" if (change or 0) > 0 else ("neg" if (change or 0) < 0 else "")
            market_items.append(
                f'<span class="market-item"><b>{esc(name)}</b>{esc(value)} <em class="{cls}">{pct(change)}</em></span>'
            )
        market_html = "".join(market_items)
    else:
        market_html = (
            f'<span class="market-empty">未取到</span>'
            f'<span class="market-help">{esc(market.get("reason") or "本机未接入大盘数据")}</span>'
        )

    def holding_rows_html(rows):
        out = []
        for h in rows:
            pnl = h.get("pnl")
            cls = "pos" if (pnl or 0) > 0 else ("neg" if (pnl or 0) < 0 else "")
            pnl_text = yuan(pnl, signed=True) if pnl is not None else "—"
            out.append(
                f'<tr><td><strong>{esc(h.get("name"))}</strong></td>'
                f'<td>{esc(h.get("code"))}</td>'
                f'<td class="num2">{yuan(h.get("mv"))}</td>'
                f'<td class="num2 {cls}">{pnl_text}</td>'
                f'<td class="num2">{h.get("pct", 0):.1f}%</td>'
                f'<td>{esc(h.get("platform"))}</td>'
                f'<td>{esc(h.get("asset"))}</td></tr>'
            )
        return "".join(out)

    def dist_html(rows):
        out = []
        for row in rows:
            width = max(0.0, min(100.0, float(row.get("pct") or 0)))
            out.append(
                f'<div class="dist-row"><span class="dist-name">{esc(row.get("name"))}</span>'
                f'<div class="dist-track"><i style="width:{width:.1f}%"></i></div>'
                f'<span class="dist-val">{width:.1f}%</span></div>'
            )
        return "".join(out) or '<div class="note">—</div>'

    holdings_rows = holding_rows_html(top)
    platform_html = dist_html(platforms)
    asset_html = dist_html(asset_types)
    missing_html = "".join(
        f'<li><strong>{esc(m.get("name"))}</strong> <span>{esc(m.get("code"))}</span></li>'
        for m in missing_names
    ) or '<li>无</li>'
    missing_prompt = "核对以下没有持有数量的标的：" + "、".join(
        f"{m.get('name')}（{m.get('code')}）" for m in missing_names
    ) + "。先判断是空仓、漏填还是数据同步问题；不要用 0 代替缺失，只做核对建议，不改飞书表。"

    actions = [
        ("收盘复盘", "按 收盘 → 归因 → 复核 的顺序做今天的持仓复盘：先确认数据时点，再拆今日盈亏贡献，最后列出 3 条值得复核的事。只做提醒，不给买卖指令。"),
        ("持仓体检", "做一次持仓体检：看总市值、今日/累计盈亏、Top3 集中度、平台和资产种类分布；指出超过阈值的项和数据缺口。不给买卖指令。"),
        ("风险扫描", "扫描当前持仓的风险：单日波动、单票贡献、集中度、缺价/缺数量、QDII 净值延迟；按优先级列出需要复核的项。只做提醒。"),
        ("看备选", "看备选池：按当前组合的缺口和关注方向，列出值得研究的标的和理由；只做研究参考，不给买卖指令，不自动写入。"),
    ]
    action_html = "".join(
        f'<button class="btn" data-prompt="{esc(prompt)}" data-label="{esc(label)}">{esc(label)}</button>'
        for label, prompt in actions
    )

    steps = [
        ("01", "收盘", "同步是否跑完、价格时点", ""),
        ("02", "归因", "今日盈亏拆到前三", ""),
        ("03", "复核", "缺口 / 集中度 / 异动", "active"),
        ("04", "复盘", "周/月记录与决策", ""),
    ]
    steps_html = "".join(
        f'<div class="step {active}"><div class="k">{num}</div><div class="t">{title}</div><div class="d">{desc}</div></div>'
        for num, title, desc, active in steps
    )

    return f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>投资复核台 · {esc(as_of)}</title>
<style>{CSS}</style>
</head>
<body>
<div class="wrap">
  <div class="topline">
    <div>
      <div class="eyebrow">DSH WORKBENCH · INVESTMENT DESK</div>
      <h1>今天复核什么？</h1>
      <div class="lead">{esc(headline)}</div>
    </div>
    <div class="badge">
      <strong>数据时点 · {esc(as_of)}</strong>
      {esc(freshness)}<br>
      表内无价格日期字段，以飞书表为准
    </div>
  </div>

  <div class="cards">
    <a class="card-link" href="#holdings">
      <div class="card-top"><div class="icon">◧</div><div class="arrow">↗</div></div>
      <div class="card-title">看持仓</div>
      <div class="card-desc">总市值、今日盈亏、集中度、数据缺口</div>
    </a>
    <a class="card-link" href="#queue">
      <div class="card-top"><div class="icon">◉</div><div class="arrow">↗</div></div>
      <div class="card-title">看异动</div>
      <div class="card-desc">今日拖累/拉动、缺失项、口径提醒</div>
    </a>
    <a class="card-link" href="#actions">
      <div class="card-top"><div class="icon">⌁</div><div class="arrow">↗</div></div>
      <div class="card-title">看备选</div>
      <div class="card-desc">研究参考、候选池、下一步动作</div>
    </a>
  </div>

  <div class="market-bar">
    <span class="market-label">大盘</span>
    {market_html}
  </div>

  <div class="grid">
    <section class="panel" id="queue">
      <h2>复核队列</h2>
      <div class="sub">{review_count} 条待复核 · 按阻塞 &gt; 时效 &gt; 价值排序</div>
      <div class="section-title">TODAY</div>
      {queue}
    </section>

    <aside class="panel">
      <h2>今日组合</h2>
      <div class="sub">只读快照 · 不构成投资建议</div>
      <div class="kpis">
        <div class="kpi"><div class="n">{yuan(c.get('total_mv'))}</div><div class="l">总市值</div></div>
        <div class="kpi"><div class="n {day_class}">{yuan(c.get('day_pnl'), signed=True)}</div><div class="l">今日盈亏</div></div>
        <div class="kpi"><div class="n {day_class}">{pct(day_pct)}</div><div class="l">今日收益率</div></div>
        <div class="kpi"><div class="n">{f"{top3:.1f}%" if top3 is not None else '—'}</div><div class="l">Top3 集中度</div></div>
      </div>
      <hr class="rule">
      <div class="section-title">数据缺口</div>
      <div class="note">缺价 {c.get('missing_price', 0)} 只 · 缺数量 {missing} 只 · 持仓 {c.get('holdings', 0)} 只</div>
      <div class="note">QDII 净值 T-1/T-2 属正常延迟，不当成抓取失败。</div>
    </aside>
  </div>

  <section class="panel" style="margin-top:18px">
    <h2>一条主线</h2>
    <div class="sub">收盘 → 归因 → 复核 → 复盘</div>
    <div class="pipeline">{steps_html}</div>
    <div class="section-title">快捷动作</div>
    <div class="actions" id="actions">{action_html}</div>
  </section>

  <section class="panel" id="holdings" style="margin-top:18px">
    <h2>持仓明细</h2>
    <div class="sub">按市值前 10 · 全量 {c.get('holdings', 0)} 只 · 数据时点 {esc(as_of)}</div>
    <div class="table-wrap">
      <table class="holdings">
        <thead><tr><th>标的</th><th>代码</th><th>市值</th><th>今日</th><th>占比</th><th>平台</th><th>类型</th></tr></thead>
        <tbody>{holdings_rows}</tbody>
      </table>
    </div>
    <div class="split">
      <div>
        <div class="section-title">平台分布</div>
        {platform_html}
      </div>
      <div>
        <div class="section-title">资产种类</div>
        {asset_html}
      </div>
    </div>
    <div class="section-title">数据缺口 · {len(missing_names)} 只没有持有数量</div>
    <ul class="missing">{missing_html}</ul>
    <div class="actions">
      <button class="btn" data-prompt="{esc(missing_prompt)}" data-label="缺口核对">复制缺口核对指令</button>
    </div>
  </section>

  <div class="foot">
    数据：飞书 Base「最新持仓」· Wind 同步 · 读取于 {esc(as_of)}。金额只在本机运行态，页面不写回 Base。<br>
    今日盈亏 = 昨收 → 最新价；累计盈亏 = 成本 → 最新价。颜色按 A 股习惯：红涨绿跌。只做提醒 / 复核，不构成投资建议，不给买卖指令。
  </div>
</div>
<div class="toast" id="toast"></div>
<script>{JS}</script>
</body>
</html>
"""


def main():
    data = json.loads(STATE.read_text(encoding="utf-8"))
    OUT.write_text(build_page(data), encoding="utf-8")
    os.chmod(OUT, 0o600)
    print(f"page -> {OUT}")


if __name__ == "__main__":
    main()
