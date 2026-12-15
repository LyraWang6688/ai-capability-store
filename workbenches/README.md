# Workbenches（实例层）

**和 `skills/` 同级的运行实例目录，不是第五个资产域。**

`workbenches/` 消费 Store 里已登记的 Skill / Procedure / Capability / Orchestration，
把它们组装成“一个岗位的界面 + 状态 + 下一步”。它自己**不登记 registry、不打 tag**，
因为工作台不是可独立安装的资产，而是资产的一个运行实例。

## 两个工作台

| 工作台 | 目录 | 复用的编排 | 数据源 |
|---|---|---|---|
| 创作台 | `creation/` | `orchestrations/wechat/wechat-article` | `wechat-drafts/*/meta.json` |
| 投资台 | `investment/` | `orchestrations/investdesk/investdesk-daily-report` | 飞书 Base「最新持仓」的 ndjson 快照 |

## 目录

```
workbenches/
├── README.md
├── kernel/
│   ├── build_state.py        # 采集 + 计算 + 生成
│   ├── state.schema.json     # 统一状态契约
│   └── brief.md              # 简报模板
├── creation/
│   └── README.md             # 创作台：数据源、阶段、闸门
├── investment/
│   └── README.md             # 投资台：口径、指标、边界
└── references/
    └── doubao-workbench-research.md  # 豆包工作台公开信息调研
```

## 调研

- [豆包工作台调研](references/doubao-workbench-research.md)：时间线、21 个场景、开放平台三类插件与三个发布域，以及对两个工作台选型的判断。

## 跑一次

```bash
python3 -m venv workbench-runtime/.venv
workbench-runtime/.venv/bin/pip install -r workbenches/kernel/requirements.txt

workbench-runtime/.venv/bin/python workbenches/kernel/build_state.py
python3 workbenches/kernel/build_investment_detail.py
python3 workbenches/kernel/build_investment_page.py

open ~/Documents/workplace/workbench-runtime/overview.html
open ~/Documents/workplace/workbench-runtime/investment.html
```

运行态（state / briefs / overview.html / investment.html）写到 `$WORKBENCH_RUNTIME`，
默认 `~/Documents/workplace/workbench-runtime`，**不进 Store**。

投资复核台是 `investment.html`：首屏是“今天复核什么”，下面是复核队列、今日组合、大盘占位、
持仓明细（市值前 10 / 平台分布 / 资产种类 / 4 只数据缺口）。
页面上的“复制指令”按钮会把对应的复核 prompt 复制到剪贴板，粘贴到 DSH 对话里执行。

明细数据来自两个本地快照：`$HOLDINGS_NDJSON`（默认 `/tmp/dsh-holdings.ndjson`）和
`$PLATFORMS_NDJSON`（默认 `/tmp/dsh-platforms.ndjson`）。本机没有 `WIND_API_KEY`，
大盘显示“未取到”，不伪造指数。

## 为什么不是 Skill

- Skill 回答“怎么做”，会被模型在任意任务里调用；工作台回答“今天这个岗位该做什么”，有固定队列、状态和界面。
- 工作台复用的是已经存在的 orchestration，不复制实现；把它做成 Skill 会让“实例”和“方法”混在一起。
- 工作台可以有很多实例（创作、投资、以后招聘/运营），共享同一个 kernel；Skill 是方法，不是实例。

## 边界

- 默认只读：不写飞书 Base、不改草稿 `meta.json`、不发布。
- 金额、草稿、个人路径只进 runtime；Store 里只放 kernel 与 schema。
- 投资台只做提醒 / 复核，不构成投资建议。
