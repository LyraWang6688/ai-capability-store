# 投资台

收盘后的持仓体检工作台。复用 `orchestrations/investdesk/investdesk-daily-report`：

```text
quote-sync → investdesk-portfolio
```

## 数据源

- 飞书 Base「最新持仓」表，由 `lark-cli base +record-list` 只读导出为 ndjson。
- 价格由 `procedures/quote-sync` 在每个交易日 20:00 用 Wind 写入 Base。
- 表内**没有价格日期字段**；报告必须写清“读取时间”，不能伪造交易日期。

## 指标

| 指标 | 口径 |
|---|---|
| 总市值 | `sum(最新市值)` |
| 今日盈亏 | `sum(日盈亏)` |
| 今日收益率 | 今日盈亏 ÷ (总市值 − 今日盈亏) |
| Top3 集中度 | 市值前三之和 ÷ 总市值 |
| 数据缺口 | 最新价格缺失数 / 持有数量缺失数 |

## 状态

`counters`：holdings / total_mv / day_pnl / day_pct / top3_pct / missing_price / missing_qty。

## 闸门

- 只做提醒 / 复核，不给买卖指令，不构成投资建议。
- 金额只进 `$WORKBENCH_RUNTIME`，不进 Store、不进仓库。
- 不接行情爬虫；价格只认 `quote-sync` 写入。
- 数量缺失的标的必须点名，不能当 0 悄悄算掉。
