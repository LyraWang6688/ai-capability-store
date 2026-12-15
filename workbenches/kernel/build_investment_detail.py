#!/usr/bin/env python3
"""Build the investment detail used by investment.html.

Reads the holdings/platform ndjson snapshots and investment state.
Writes state/investment_detail.json. Read-only for every source.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

RUNTIME = Path(
    os.environ.get("WORKBENCH_RUNTIME", Path.home() / "Documents/workplace/workbench-runtime")
)
HOLDINGS = Path(os.environ.get("HOLDINGS_NDJSON", "/tmp/dsh-holdings.ndjson"))
PLATFORMS = Path(os.environ.get("PLATFORMS_NDJSON", "/tmp/dsh-platforms.ndjson"))
STATE = RUNTIME / "state" / "investment.json"
OUT = RUNTIME / "state" / "investment_detail.json"


def num(value):
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        text = value.replace(",", "").replace("%", "").strip()
        try:
            return float(text)
        except ValueError:
            return None
    return None


def first_text(value, default="未标注"):
    if isinstance(value, list):
        for item in value:
            if isinstance(item, dict):
                for key in ("text", "name", "title", "value"):
                    if item.get(key):
                        return str(item[key])
            elif item:
                return str(item)
    elif value:
        return str(value)
    return default


def first_id(value):
    if isinstance(value, list):
        for item in value:
            if isinstance(item, dict) and item.get("id"):
                return str(item["id"])
            if isinstance(item, str) and item.startswith("rec"):
                return item
    return ""


def read_ndjson(path):
    rows = []
    if not path.exists():
        return rows
    with path.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                try:
                    rows.append(json.loads(line))
                except json.JSONDecodeError:
                    pass
    return rows


def load_json(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def main():
    state = load_json(STATE, {})
    rows = read_ndjson(HOLDINGS)
    platform_map = {
        row.get("record_id"): row.get("平台")
        for row in read_ndjson(PLATFORMS)
        if row.get("record_id") and row.get("平台")
    }

    total_mv = 0.0
    holdings = []
    missing = []
    platform_totals = {}
    asset_totals = {}

    for row in rows:
        mv = num(row.get("最新市值")) or 0.0
        pnl = num(row.get("日盈亏"))
        qty = num(row.get("持有数量"))
        total_mv += mv

        platform = platform_map.get(first_id(row.get("投资平台")), first_text(row.get("投资平台")))
        asset = first_text(row.get("资产种类"))

        if qty is None:
            missing.append({"name": row.get("名称") or row.get("代码") or "未命名", "code": row.get("代码") or ""})

        holdings.append(
            {
                "name": row.get("名称") or row.get("代码") or "未命名",
                "code": row.get("代码") or "",
                "mv": round(mv, 2),
                "pnl": round(pnl, 2) if pnl is not None else None,
                "qty": qty,
                "platform": platform,
                "asset": asset,
            }
        )
        platform_totals[platform] = platform_totals.get(platform, 0.0) + mv
        asset_totals[asset] = asset_totals.get(asset, 0.0) + mv

    holdings.sort(key=lambda item: item["mv"], reverse=True)
    for item in holdings:
        item["pct"] = round(item["mv"] / total_mv * 100, 1) if total_mv else 0.0

    def distribution(totals):
        items = [
            {"name": name, "mv": round(mv, 2), "pct": round(mv / total_mv * 100, 1) if total_mv else 0.0}
            for name, mv in totals.items()
            if mv > 0
        ]
        items.sort(key=lambda item: item["mv"], reverse=True)
        return items

    market = {
        "available": False,
        "reason": "本机未配置 WIND_API_KEY；大盘由 GitHub Actions 的 quote-sync 用 Wind 同步，页面不伪造指数。",
        "items": [],
    }

    payload = {
        "as_of": state.get("as_of") or "",
        "counters": state.get("counters") or {},
        "market": market,
        "top": holdings[:10],
        "platforms": distribution(platform_totals),
        "asset_types": distribution(asset_totals),
        "missing_qty": missing,
    }

    RUNTIME.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.chmod(OUT, 0o600)
    print(f"detail -> {OUT}")


if __name__ == "__main__":
    main()
