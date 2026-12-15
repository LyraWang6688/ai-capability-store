#!/usr/bin/env python3
"""Build the workbench state from local sources.

Reads the Store registries, WeChat draft folders and a holdings ndjson snapshot.
Writes state/*.json, briefs/*.md and overview.html. Read-only for every source.
"""
from __future__ import annotations

import html
import json
import os
import re
from collections import Counter
from datetime import date, datetime
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
STORE = Path(os.environ.get("AI_CAPABILITY_STORE", ROOT.parent))
RUNTIME = Path(
    os.environ.get("WORKBENCH_RUNTIME", Path.home() / "Documents/workplace/workbench-runtime")
)
DRAFTS = Path(
    os.environ.get(
        "WECHAT_DRAFTS",
        Path.home() / "Documents/lyra Wang/Personal IP/WeChat Official Account/wechat-drafts",
    )
)
HOLDINGS = Path(os.environ.get("HOLDINGS_NDJSON", "/tmp/dsh-holdings.ndjson"))
STATE = RUNTIME / "state"
BRIEFS = RUNTIME / "briefs"
TODAY = date.today()
NOW = datetime.now().astimezone()


def num(value):
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        text = value.replace(",", "").replace("%", "").strip()
        if text in ("", "-", "—"):
            return None
        try:
            return float(text)
        except ValueError:
            return None
    return None


def as_date(value):
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        try:
            return date.fromisoformat(value[:10])
        except ValueError:
            return None
    return None


def iso(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return str(value)


def money(value, digits=2):
    if value is None:
        return "—"
    sign = "-" if value < 0 else ""
    return f"{sign}¥{abs(value):,.{digits}f}"


def pct(value):
    if value is None:
        return "—"
    return f"{value:+.2f}%"


def pct_abs(value):
    if value is None:
        return "—"
    return f"{value:.1f}%"


def load_yaml(rel):
    path = STORE / rel
    if not path.exists():
        return {}
    with path.open("r", encoding="utf-8") as fh:
        return yaml.safe_load(fh) or {}


def status_counts(records):
    counts = Counter()
    for record in records:
        counts[record.get("status") or "unknown"] += 1
    return dict(counts)


def write_json(name, payload):
    STATE.mkdir(parents=True, exist_ok=True)
    path = STATE / name
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.chmod(path, 0o600)


def write_text(name, text):
    BRIEFS.mkdir(parents=True, exist_ok=True)
    path = BRIEFS / name
    path.write_text(text, encoding="utf-8")
    os.chmod(path, 0o600)


DOMAINS = [
    ("skills", "skills/registry.yaml", "skills", "Skill"),
    ("procedures", "procedures/registry.yaml", "procedures", "Procedure"),
    ("capabilities", "external-capabilities/registry.yaml", "capabilities", "Capability"),
    ("automations", "automations/registry.yaml", "automations", "Automation"),
    ("orchestrations", "orchestrations/registry.yaml", "orchestrations", "Orchestration"),
]


def build_store():
    domains = {}
    recent = []
    total = 0
    status_total = Counter()

    for key, rel, record_key, label in DOMAINS:
        data = load_yaml(rel)
        raw = data.get(record_key) or {}
        records = []
        for name, rec in raw.items():
            rec = rec if isinstance(rec, dict) else {}
            status = rec.get("status") or "unknown"
            status_total[status] += 1
            records.append(
                {
                    "name": rec.get("name") or name,
                    "path": rec.get("path") or "",
                    "status": status,
                    "version": str(rec.get("version") or ""),
                    "updated": iso(rec.get("updated") or ""),
                    "trigger": rec.get("trigger") or rec.get("trigger_kind") or "",
                    "goal": rec.get("goal") or rec.get("description") or "",
                }
            )
        total += len(records)
        domains[key] = {
            "label": label,
            "count": len(records),
            "statuses": status_counts(records),
            "records": records,
        }
        recent.extend(records)

    recent.sort(key=lambda item: item.get("updated") or "", reverse=True)
    orchestrations = {r["name"]: r for r in domains["orchestrations"]["records"]}
    workbenches = {}
    for name, key in (("wechat-article", "creation"), ("investdesk-daily-report", "investment")):
        rec = orchestrations.get(name)
        workbenches[key] = {
            "orchestration": name,
            "status": rec.get("status") if rec else "missing",
            "updated": rec.get("updated") if rec else "",
        }

    testing = status_total.get("testing", 0)
    items = [
        {
            "id": "store:entry",
            "title": "Store 没有统一入口",
            "status": "review",
            "priority": 1,
            "reason": f"{total} 个资产分散在 5 个域，靠目录浏览无法感知全貌",
            "next_action": "打开 overview.html；跑顺后固化为右侧栏面板",
            "evidence": ["workbenches/overview.html"],
        }
    ]
    if testing:
        items.append(
            {
                "id": "store:testing",
                "title": f"{testing} 个资产仍是 testing",
                "status": "open",
                "priority": 3,
                "reason": "testing 不等于可分发；对外前要过一次验收",
                "next_action": "挑两个工作台真正用到的资产先转 active",
                "evidence": ["skills/registry.yaml", "procedures/registry.yaml"],
            }
        )
    items.append(
        {
            "id": "store:workbench",
            "title": "两个工作台还没有自己的编排记录",
            "status": "open",
            "priority": 2,
            "reason": "创作/投资复用了已有 orchestration，但工作台本身不是 Store 里的资产",
            "next_action": "补 orchestration 或在现有记录里加 workbench 字段，别新造一层",
            "evidence": ["orchestrations/wechat/wechat-article", "orchestrations/investdesk/investdesk-daily-report"],
        }
    )

    return {
        "workbench": "store",
        "as_of": NOW.isoformat(timespec="seconds"),
        "source": {
            "name": str(STORE),
            "kind": "registry",
            "freshness": f"读取于 {NOW.strftime('%Y-%m-%d %H:%M')}",
            "notes": ["只读 registry", "不复制资产实现"],
        },
        "counters": {
            "assets": total,
            "domains": len(DOMAINS),
            "skills": domains["skills"]["count"],
            "procedures": domains["procedures"]["count"],
            "capabilities": domains["capabilities"]["count"],
            "automations": domains["automations"]["count"],
            "orchestrations": domains["orchestrations"]["count"],
            "testing": testing,
            "active": status_total.get("active", 0) + status_total.get("available", 0),
        },
        "domains": domains,
        "recent": recent[:8],
        "workbenches": workbenches,
        "items": items,
        "gates": ["Store 是唯一源码，不在别处复制", "对外发布走 registry / 版本 / 验收"],
        "meta": {"status_total": dict(status_total)},
    }


TEXT_RE = re.compile(r"(正文|^v\d+)")


def title_from_text(folder: Path, files):
    for name in files:
        if not name.endswith(".md"):
            continue
        if not (TEXT_RE.search(name) or name == "source.md"):
            continue
        try:
            with (folder / name).open("r", encoding="utf-8") as fh:
                for _ in range(20):
                    line = fh.readline()
                    if not line:
                        break
                    if line.startswith("# "):
                        return line[2:].strip()
        except OSError:
            continue
    return None


def scan_draft(folder: Path):
    meta = {}
    meta_path = folder / "meta.json"
    if meta_path.exists():
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            meta = {}

    files = sorted(p.name for p in folder.iterdir() if p.is_file()) if folder.exists() else []
    dirs = sorted(p.name for p in folder.iterdir() if p.is_dir()) if folder.exists() else []
    has_html = "content.html" in files
    has_source = "source.md" in files
    has_text = any(TEXT_RE.search(name) and name.endswith(".md") for name in files)
    cover = any(name.startswith("cover") for name in files)
    if not cover and "assets" in dirs:
        cover = any("cover" in name for name in (p.name for p in (folder / "assets").iterdir()))

    status = (meta.get("status") or "").lower()
    if status == "published":
        stage = "published"
    elif has_html and meta:
        stage = "ready"
    elif has_text:
        stage = "draft"
    elif has_source:
        stage = "source"
    else:
        stage = "unknown"

    updated = as_date(meta.get("updated_at"))
    if updated is None:
        stamps = [p.stat().st_mtime for p in folder.iterdir() if p.is_file()] if folder.exists() else []
        if stamps:
            updated = date.fromtimestamp(max(stamps))
    stale_days = max(0, (TODAY - updated).days) if updated else None

    return {
        "slug": folder.name,
        "title": meta.get("title") or title_from_text(folder, files) or folder.name,
        "stage": stage,
        "status": status or "draft",
        "updated": updated.isoformat() if updated else "",
        "stale_days": stale_days,
        "cover": cover,
        "files": files,
        "has_meta": bool(meta),
        "has_html": has_html,
    }


def build_creation():
    folders = []
    if DRAFTS.exists():
        folders = sorted(p for p in DRAFTS.iterdir() if p.is_dir() and not p.name.startswith("."))

    drafts = [scan_draft(folder) for folder in folders]
    by_stage = Counter(d["stage"] for d in drafts)
    items = []
    for draft in drafts:
        stage = draft["stage"]
        if stage == "ready":
            priority = 1
            status = "review"
            if draft["cover"]:
                next_action = "发布前检查（标题 / 摘要 / 图片 / 链接）→ 上传草稿"
                reason = f"成品已放 {draft['stale_days']} 天，封面齐"
            else:
                next_action = "补封面 → 发布前检查 → 上传"
                reason = f"成品已放 {draft['stale_days']} 天，缺封面"
        elif stage == "draft":
            priority = 2
            status = "open"
            next_action = "定稿 → 补 meta.json → 排版"
            reason = "有正文稿，但没有 meta/HTML"
        elif stage == "source":
            priority = 3
            status = "open"
            next_action = "写初稿（source.md 已有素材）"
            reason = "只有素材，没有正文"
        elif stage == "published":
            priority = 9
            status = "done"
            next_action = "复盘阅读 / 转发 / 选题复用"
            reason = "已发布"
        else:
            priority = 5
            status = "review"
            next_action = "确认这个目录是什么，归档或补素材"
            reason = "目录里没有可识别的工作文件"

        items.append(
            {
                "id": f"draft:{draft['slug']}",
                "title": draft["title"],
                "status": status,
                "priority": priority,
                "reason": reason,
                "next_action": next_action,
                "stale_days": draft["stale_days"] or 0,
                "evidence": [f"{DRAFTS.name}/{draft['slug']}/{name}" for name in draft["files"][:6]],
                "meta": draft,
            }
        )

    items.sort(key=lambda item: (item["priority"], -(item.get("stale_days") or 0)))
    no_meta = sum(1 for d in drafts if not d["has_meta"] and d["stage"] != "published")
    if no_meta:
        items.append(
            {
                "id": "creation:meta",
                "title": f"{no_meta} 篇没有 meta.json",
                "status": "review",
                "priority": 2,
                "reason": "没有 meta 就无法进入飞书/发布链路，也无法算状态",
                "next_action": "给有正文的篇目补 title / digest / column / status",
                "evidence": ["wechat-drafts/*/meta.json"],
            }
        )

    return {
        "workbench": "creation",
        "as_of": NOW.isoformat(timespec="seconds"),
        "source": {
            "name": str(DRAFTS),
            "kind": "files",
            "freshness": f"扫描于 {NOW.strftime('%Y-%m-%d %H:%M')}",
            "notes": ["只读草稿目录", "未写 meta.json / 未上传"],
        },
        "counters": {
            "total": len(drafts),
            "ready": by_stage.get("ready", 0),
            "draft": by_stage.get("draft", 0),
            "source": by_stage.get("source", 0),
            "published": by_stage.get("published", 0),
            "no_meta": no_meta,
            "oldest_days": max((d["stale_days"] or 0) for d in drafts) if drafts else 0,
        },
        "items": items,
        "gates": ["发布前必须人工确认", "不自动群发", "引用必须带链接"],
        "meta": {"folders": [d["slug"] for d in drafts]},
    }


def build_investment():
    if not HOLDINGS.exists():
        return {
            "workbench": "investment",
            "as_of": NOW.isoformat(timespec="seconds"),
            "source": {"name": str(HOLDINGS), "kind": "feishu-base", "freshness": "未读取"},
            "counters": {"holdings": 0, "total_mv": None, "day_pnl": None, "day_pct": None,
                         "top3_pct": None, "missing_price": 0, "missing_qty": 0},
            "items": [
                {
                    "id": "investment:data",
                    "title": "还没有读到持仓",
                    "status": "blocked",
                    "priority": 1,
                    "reason": f"{HOLDINGS} 不存在",
                    "next_action": "运行 lark-cli base +record-list 生成 ndjson 后重跑",
                    "evidence": [],
                }
            ],
            "gates": ["不构成投资建议", "金额只在本机运行态"],
        }

    rows = []
    with HOLDINGS.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                try:
                    rows.append(json.loads(line))
                except json.JSONDecodeError:
                    continue

    total_mv = 0.0
    day_pnl = 0.0
    missing_price = 0
    missing_qty = 0
    movers = []

    for row in rows:
        price = num(row.get("最新价格"))
        qty = num(row.get("持有数量"))
        mv = num(row.get("最新市值"))
        pnl = num(row.get("日盈亏"))
        name = row.get("名称") or row.get("代码") or "未命名"

        if price is None or price <= 0:
            missing_price += 1
        if qty is None:
            missing_qty += 1
        if mv is not None:
            total_mv += mv
        if pnl is not None:
            day_pnl += pnl
            movers.append({"name": name, "pnl": pnl, "code": row.get("代码") or ""})

    prev_mv = total_mv - day_pnl
    day_pct = (day_pnl / prev_mv * 100) if prev_mv else None

    mvs = sorted((num(row.get("最新市值")) for row in rows if num(row.get("最新市值")) is not None), reverse=True)
    top3_pct = (sum(mvs[:3]) / total_mv * 100) if total_mv and len(mvs) >= 3 else None

    items = []
    if missing_price:
        items.append(
            {
                "id": "investment:price",
                "title": f"{missing_price} 只没有最新价格",
                "status": "review",
                "priority": 1,
                "reason": "价格缺失会让市值按 0 计，报表会失真",
                "next_action": "检查 quote-sync 最近一次同步；不要手填价格",
                "evidence": ["飞书 Base 最新价格字段"],
            }
        )
    if missing_qty:
        items.append(
            {
                "id": "investment:qty",
                "title": f"{missing_qty} 只没有持有数量",
                "status": "review",
                "priority": 1,
                "reason": "数量缺失的标的市值会按 0 计，必须点名",
                "next_action": f"核对这 {missing_qty} 只的数量；确认是空仓还是漏填",
                "evidence": ["飞书 Base 持有数量字段"],
            }
        )
    if day_pct is not None and abs(day_pct) >= 3:
        items.append(
            {
                "id": "investment:move",
                "title": f"单日波动 {pct(day_pct)}",
                "status": "review",
                "priority": 2,
                "reason": "超过 3% 阈值，值得看一次归因",
                "next_action": "拆今日盈亏贡献，找前三只拖累/拉动",
                "evidence": ["飞书 Base 日盈亏字段"],
            }
        )
    if top3_pct is not None and top3_pct >= 60:
        items.append(
            {
                "id": "investment:concentration",
                "title": f"Top3 集中度 {top3_pct:.1f}%",
                "status": "review",
                "priority": 2,
                "reason": "超过 60% 阈值，单票波动会主导组合",
                "next_action": "看一眼 Top3 的相关性和仓位上限",
                "evidence": ["飞书 Base 最新市值字段"],
            }
        )

    movers.sort(key=lambda m: m["pnl"])
    losers = [m for m in movers if m["pnl"] < 0][:3]
    if losers:
        names = "、".join(f"{m['name']}（{money(m['pnl'])}）" for m in losers)
        items.append(
            {
                "id": "investment:attribution",
                "title": "今日拖累前三",
                "status": "review",
                "priority": 2,
                "reason": names,
                "next_action": "看公告/新闻，确认是否基本面变化；没有变化就只记录",
                "evidence": ["飞书 Base 日盈亏字段"],
            }
        )

    if not items:
        items.append(
            {
                "id": "investment:ok",
                "title": "没有阻断项",
                "status": "ok",
                "priority": 5,
                "reason": "价格、数量、波动、集中度都在阈值内",
                "next_action": "按周复盘即可",
                "evidence": [],
            }
        )

    items.sort(key=lambda item: item["priority"])

    return {
        "workbench": "investment",
        "as_of": NOW.isoformat(timespec="seconds"),
        "source": {
            "name": "飞书 Base「最新持仓」",
            "kind": "feishu-base",
            "freshness": f"读取于 {NOW.strftime('%Y-%m-%d %H:%M')}；表内无价格日期字段",
            "notes": ["lark-cli +record-list 只读", "金额只落本机运行态"],
        },
        "counters": {
            "holdings": len(rows),
            "total_mv": round(total_mv, 2),
            "day_pnl": round(day_pnl, 2),
            "day_pct": round(day_pct, 2) if day_pct is not None else None,
            "top3_pct": round(top3_pct, 1) if top3_pct is not None else None,
            "missing_price": missing_price,
            "missing_qty": missing_qty,
        },
        "items": items,
        "gates": ["不构成投资建议，只做提醒 / 复核", "金额只在本机运行态", "不接行情爬虫"],
        "meta": {"movers": movers[:5]},
    }


def brief_creation(state):
    c = state["counters"]
    lines = [
        f"# 创作台 · {TODAY.isoformat()}",
        "",
        f"> 数据时点：{state['source']['freshness']}",
        f"> 一句话：{c['total']} 篇在库，{c['ready']} 篇成品没发，最久一篇放了 {c['oldest_days']} 天。",
        "",
        "## 总量",
        f"- 待发（有 HTML + meta）：{c['ready']}",
        f"- 待定稿（有正文）：{c['draft']}",
        f"- 待成稿（只有素材）：{c['source']}",
        f"- 已发布：{c['published']}",
        f"- 缺 meta：{c['no_meta']}",
        "",
        "## 下一步",
    ]
    lines += [f"- **{i['title']}** — {i['next_action']}（{i['reason']}）" for i in state["items"][:6]]
    lines += ["", "## 缺口"]
    lines += [f"- {i['title']}：{i['reason']}" for i in state["items"] if i["id"] == "creation:meta"] or ["- 无"]
    lines += ["", "## 需要你拍板", "- 先发哪一篇？我的建议：先 ai-subscription-5h，它放得最久、成品最全。"]
    return "\n".join(lines) + "\n"


def brief_investment(state):
    c = state["counters"]
    lines = [
        f"# 投资台 · {TODAY.isoformat()}",
        "",
        f"> 数据时点：{state['source']['freshness']}",
        f"> 一句话：{c['holdings']} 只持仓，今日 {pct(c.get('day_pct'))}，数据缺口 {c['missing_price']} 个价格 / {c['missing_qty']} 个数量。",
        "",
        "## 总量",
        f"- 总市值：{money(c.get('total_mv'))}",
        f"- 今日盈亏：{money(c.get('day_pnl'))}（{pct(c.get('day_pct'))}）",
        f"- Top3 集中度：{pct_abs(c.get('top3_pct'))}",
        "",
        "## 异常 / 缺口",
    ]
    lines += [f"- **{i['title']}** — {i['reason']}" for i in state["items"] if i["status"] != "ok"] or ["- 无阻断项"]
    lines += ["", "## 下一步"]
    lines += [f"- {i['next_action']}" for i in state["items"][:4]]
    lines += ["", "## 边界", "- 不构成投资建议；只做提醒 / 复核；不接行情爬虫。"]
    return "\n".join(lines) + "\n"


def brief_store(state):
    c = state["counters"]
    lines = [
        f"# Store 总览 · {TODAY.isoformat()}",
        "",
        f"> 数据时点：{state['source']['freshness']}",
        f"> 一句话：{c['assets']} 个资产，{c['skills']} Skill / {c['procedures']} Procedure / {c['capabilities']} Capability / {c['automations']} Automation / {c['orchestrations']} Orchestration。",
        "",
        "## 域",
    ]
    for key in ("skills", "procedures", "capabilities", "automations", "orchestrations"):
        d = state["domains"][key]
        lines.append(f"- {d['label']}：{d['count']}（{', '.join(f'{k} {v}' for k, v in d['statuses'].items())}）")
    lines += ["", "## 工作台编排"]
    for key, wb in state["workbenches"].items():
        lines.append(f"- {key}：{wb['orchestration']}（{wb['status']}，{wb['updated']}）")
    lines += ["", "## 最近更新"]
    lines += [f"- {rec['name']}（{rec['status']}，{rec['updated'] or '—'}）" for rec in state["recent"][:6]]
    lines += ["", "## 缺口"]
    lines += [f"- **{i['title']}** — {i['next_action']}" for i in state["items"] if i["status"] != "ok"]
    return "\n".join(lines) + "\n"


CSS = """
:root { --paper:#f4f1ea; --card:#fffdf8; --ink:#1d1d1f; --muted:#6b6b70; --line:#e4ded2; --accent:#c2410c; --green:#15803d; --amber:#b45309; --red:#b91c1c; }
* { box-sizing:border-box; }
body { margin:0; padding:40px 28px 56px; background:var(--paper); color:var(--ink); font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Noto Sans SC","Segoe UI",sans-serif; line-height:1.55; }
.wrap { max-width:1360px; margin:0 auto; }
.eyebrow { font-size:12px; letter-spacing:.18em; color:var(--accent); font-weight:700; }
h1 { margin:6px 0 4px; font-size:34px; letter-spacing:-.02em; }
.meta { color:var(--muted); font-size:13px; }
.grid { display:grid; grid-template-columns:1.05fr 1fr 1fr; gap:18px; margin-top:26px; }
.card { background:var(--card); border:1px solid var(--line); border-radius:18px; padding:22px; }
.card h2 { margin:0; font-size:18px; }
.card .sub { color:var(--muted); font-size:12px; margin-top:4px; }
.kpis { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:16px 0; }
.kpi { background:#f8f4ea; border-radius:12px; padding:10px 12px; }
.kpi .n { font-size:22px; font-weight:700; letter-spacing:-.02em; }
.kpi .l { color:var(--muted); font-size:11px; margin-top:2px; }
.section-title { font-size:11px; letter-spacing:.14em; color:var(--muted); margin:18px 0 8px; font-weight:700; }
.item { border-top:1px solid var(--line); padding:10px 0; }
.item:first-of-type { border-top:0; }
.item .t { font-size:13px; font-weight:600; }
.item .r { color:var(--muted); font-size:12px; margin-top:3px; }
.item .a { color:var(--accent); font-size:12px; margin-top:4px; }
a { color: var(--accent); }
.dot { display:inline-block; width:7px; height:7px; border-radius:50%; margin-right:6px; }
.review .dot { background:var(--amber); } .open .dot { background:var(--accent); } .ok .dot { background:var(--green); } .blocked .dot { background:var(--red); } .done .dot { background:var(--muted); }
.pos { color:var(--red); } .neg { color:var(--green); }
.muted { color:var(--muted); }
.pill { display:inline-block; border:1px solid var(--line); border-radius:999px; padding:2px 8px; font-size:11px; color:var(--muted); margin-right:4px; }
.foot { margin-top:26px; color:var(--muted); font-size:12px; }
@media (max-width:1000px) { .grid { grid-template-columns:1fr; } }
"""


def esc(value):
    return html.escape(str(value))


def item_html(item):
    status = item.get("status") or "open"
    return (
        f'<div class="item {esc(status)}">'
        f'<div class="t"><span class="dot"></span>{esc(item["title"])}</div>'
        f'<div class="r">{esc(item.get("reason") or "")}</div>'
        f'<div class="a">{esc(item.get("next_action") or "")}</div>'
        f"</div>"
    )


def build_html(store, creation, investment):
    c = creation["counters"]
    inv = investment["counters"]
    sc = store["counters"]

    domain_rows = ""
    for key in ("skills", "procedures", "capabilities", "automations", "orchestrations"):
        d = store["domains"][key]
        statuses = " ".join(f'<span class="pill">{esc(k)} {v}</span>' for k, v in d["statuses"].items())
        domain_rows += (
            f'<div class="item"><div class="t">{esc(d["label"])} · {d["count"]}</div>'
            f'<div class="r">{statuses}</div></div>'
        )

    creation_items = "".join(item_html(i) for i in creation["items"][:5])
    investment_items = "".join(item_html(i) for i in investment["items"][:5])

    day_pct = inv.get("day_pct")
    day_class = "pos" if (day_pct or 0) > 0 else ("neg" if (day_pct or 0) < 0 else "")
    top3 = inv.get("top3_pct")

    return f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>工作台总览 · {TODAY.isoformat()}</title>
<style>{CSS}</style>
</head>
<body>
<div class="wrap">
  <div class="eyebrow">DSH WORKBENCH</div>
  <h1>工作台总览</h1>
  <div class="meta">{esc(store["as_of"][:16].replace("T", " "))} · 本地运行态 · 只读</div>
  <div class="grid">
    <article class="card">
      <h2>Store</h2>
      <div class="sub">开发台 · 资产全貌</div>
      <div class="kpis">
        <div class="kpi"><div class="n">{sc["assets"]}</div><div class="l">资产</div></div>
        <div class="kpi"><div class="n">{sc["orchestrations"]}</div><div class="l">编排</div></div>
        <div class="kpi"><div class="n">{sc["testing"]}</div><div class="l">testing</div></div>
      </div>
      <div class="section-title">按域</div>
      {domain_rows}
      <div class="section-title">工作台编排</div>
      <div class="item"><div class="t">创作台</div><div class="r">wechat-article · {esc(store["workbenches"]["creation"]["status"])}</div></div>
      <div class="item"><div class="t">投资台</div><div class="r">investdesk-daily-report · {esc(store["workbenches"]["investment"]["status"])}</div></div>
    </article>
    <article class="card">
      <h2>创作台</h2>
      <div class="sub">从素材到发布 · {esc(creation["source"]["freshness"])}</div>
      <div class="kpis">
        <div class="kpi"><div class="n">{c["ready"]}</div><div class="l">待发</div></div>
        <div class="kpi"><div class="n">{c["draft"]}</div><div class="l">待定稿</div></div>
        <div class="kpi"><div class="n">{c["source"]}</div><div class="l">待成稿</div></div>
      </div>
      <div class="section-title">下一步</div>
      {creation_items}
      <div class="section-title">缺</div>
      <div class="item"><div class="t">{c["no_meta"]} 篇没有 meta.json</div><div class="r">没有 meta 就进不了发布链路</div></div>
    </article>
    <article class="card">
      <h2>投资台</h2>
      <div class="sub">收盘体检 · {esc(investment["source"]["freshness"])}</div>
      <div class="kpis">
        <div class="kpi"><div class="n">{inv["holdings"]}</div><div class="l">持仓</div></div>
        <div class="kpi"><div class="n {day_class}">{pct(day_pct)}</div><div class="l">今日</div></div>
        <div class="kpi"><div class="n">{pct_abs(top3)}</div><div class="l">Top3</div></div>
      </div>
      <div class="item"><div class="t">总市值 {money(inv.get("total_mv"))}</div><div class="r">今日 {money(inv.get("day_pnl"))}（{pct(day_pct)}）</div></div>
      <div class="item"><div class="t">数据缺口</div><div class="r">{inv["missing_price"]} 个价格 · {inv["missing_qty"]} 个数量</div></div>
      <div class="section-title">待复核</div>
      {investment_items}
      <div class="item"><div class="t"><a href="investment.html">打开复核台 →</a></div><div class="r">复核队列 / 今日组合 / 快捷指令</div></div>
    </article>
  </div>
  <div class="foot">数据来源：ai-capability-store registries · wechat-drafts · 飞书 Base（lark-cli 只读）。本页是本地运行态，已 gitignore；金额不进入仓库。投资部分不构成投资建议。</div>
</div>
</body>
</html>
"""


def main():
    STATE.mkdir(parents=True, exist_ok=True)
    BRIEFS.mkdir(parents=True, exist_ok=True)

    store = build_store()
    creation = build_creation()
    investment = build_investment()

    overview = {
        "as_of": NOW.isoformat(timespec="seconds"),
        "store": store["counters"],
        "creation": creation["counters"],
        "investment": investment["counters"],
        "workbenches": store["workbenches"],
    }

    write_json("store.json", store)
    write_json("creation.json", creation)
    write_json("investment.json", investment)
    write_json("overview.json", overview)

    for name, state in (("store", store), ("creation", creation), ("investment", investment)):
        text = {"store": brief_store, "creation": brief_creation, "investment": brief_investment}[name](state)
        write_text(f"{TODAY.isoformat()}-{name}.md", text)

    html_path = RUNTIME / "overview.html"
    html_path.write_text(build_html(store, creation, investment), encoding="utf-8")
    os.chmod(html_path, 0o600)

    print(f"state  -> {STATE}")
    print(f"briefs -> {BRIEFS}")
    print(f"html   -> {html_path}")
    print(f"store  : {store['counters']}")
    print(f"create : {creation['counters']}")
    print(f"invest : {investment['counters']}")


if __name__ == "__main__":
    main()
