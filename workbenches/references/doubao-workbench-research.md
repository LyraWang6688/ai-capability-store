# 豆包工作台调研（2026-11 ~ 12）

> 调研时间：2026-12-07 ~ 2026-12-08
> 性质：公开信息整理 + 分析，不是豆包官方文档。
> 结论先行：**「工作台」的价值不在 21 个模板，而在它把「技能 + 插件 + 权限 + 偏好」打包成了可分发单元。**

## 1. 事实

### 1.1 上线节奏

| 日期 | 事件 |
|---|---|
| 2026-08-25 | 豆包工作正式发布，独立 Agent 产品，与飞书打通 |
| 11-04 | 接入抖音生活服务经营、巨量本地推、TikTok for Business 插件 |
| 11-12 | 扩大第三方模型：Kimi K3.1 Pro、GLM 5.3、DeepSeek V4.1 Flash 等 |
| **11-16** | **工作台上线，首批 21 个专业场景，仅电脑版（豆包工作 / 豆包电脑版）** |
| 11-18 | 官方数据：上线三个月 DAU 破 800 万，企业客户 ARR 破 20 亿元 |
| 11-24 | 下调额度倍率：DeepSeek V4.1 Flash、豆包 2.1 Lite 降到 0.01 |
| 11-27 | 剪映官方插件独家上线 |
| 11-30 | 即梦插件、即梦短剧创作插件独家接入 |
| 12-03 | 「AI 同事」向企业客户正式开放，千余家企业接入 |
| 12-07 | 剪映插件上线一周使用破 1000 万，累计超 1500 万（公关口径） |

### 1.2 工作台是什么

官方定义：为专业工作场景提供的**专属 AI 工作空间**。拆开看是三层：

1. **任务入口**：首页直接给高频任务，如金融投研的公告解读、业绩分析、市场简报、公司研究。
2. **预置技能 / 插件 / 数据**：金融接万得、同花顺、国泰海通；教师接学科网；设计自动建画布。
3. **偏好与要求**：创建工作台时填名称、选技能插件、补充工作要求和偏好，保存后可自用或分享。

首批 21 个场景，公开报道点名约 12 个：金融投研、医生、教师、创意设计、增长营销、品牌营销、写作、人力资源、财务行政、求职发展、法律事务、数据分析。其余未逐一披露。

边界：医生工作台只做科研辅助与循证参考，不做诊断处方；金融分析不构成投资建议。

### 1.3 开放平台：三类插件、三个发布域

豆包开放平台提供 **Doubao Dev CLI（dbx）**，Node.js 22.13+，可开发：

| 类型 | 形态 | 界面 | 发布 |
|---|---|---|---|
| 标准协议插件 | Skill / MCP / CLI | 无原生界面，可走 MCP Apps | 个人 / 商店 / 企业 |
| 豆包小程序插件 | 原生 Widget 卡片 + Full Page 全页 | 有 | **仅商店** |
| 定制工作台 | 欢迎语、自定义首页、预装 Skill/插件、接 MCP | 有首页 | 个人 / 商店 / 企业 |

发布域：

- **个人自用**：保存即生效，不审核；不能 `dbx dev` / `dbx audit`。
- **商店发布**：需企业资质、合规声明、平台审核；公开上架。
- **企业专属**：企业管理员审核，按可见范围分发；官方文档标注该链路仍在灰度。

几个硬约束：

- 发布域首次保存草稿后不可切换；个人工程不能升级为企业/商店工程。
- 个人域与企业域不支持豆包小程序插件；要原生卡片/全页只能走商店。
- 定制工作台是“配置 + 预装”，不是任意 App；复杂界面仍要小程序插件。
- CLI 仍是 RC/canary，文档 12-07 还在更新，接口会动。

### 1.4 数据与价格

- DAU 800 万、企业 ARR 20 亿元（官方，11-18）。
- 超八成日常任务可免费用；DeepSeek V4.1 Flash 与豆包 2.1 Lite 倍率 0.01。
- 50 项任务实测：DeepSeek V4.1 Flash 平均 0.065 元/任务；GLM 5.3 约 3.13 元；Kimi K3.1 Pro 约 3.99 元。
- 新用户 30 天体验会员；签到额度 200/天，周一翻倍，30 天累计 8800。

## 2. 判断

### 2.1 21 个模板是内容，dbx 才是生态

21 个模板是官方自己装配的“预装应用”；dbx + 三个发布域是让别人来建工作台的入口。前者是内容，后者是分发。

### 2.2 工作台是“职业化分发”的单位

过去行业 SaaS 想把能力塞进豆包，只能做一个插件；现在可以把“插件 + 技能 + 首页 + 欢迎语 + 偏好”打包成一个岗位工位，卖给企业。工作台从“豆包的功能”变成“一个分发单位”。

### 2.3 降低的是配置门槛，不是专业门槛

工作台解决“不知道用哪个技能、怎么配”；不解决“模型能不能把活干对”。数据授权决定深度：金融要终端账号、教师靠学科网、医疗只做辅助。没有授权的工作台很容易退化成“提示词模板 + 入口”。

### 2.4 生态仍早期

- CLI 是 RC，canary 日常构建；
- 企业专属链路灰度；
- 商店要企业资质与审核；
- 个人域没有原生界面。

适合先做“个人自用 + 只读观察”，不适合现在押重注做公开产品。

## 3. 对我们两个工作台的意义

| 工作台 | 更适合的载体 | 原因 |
|---|---|---|
| 创作台 | DSH | 依赖本地 `wechat-drafts`、公众号后台登录态、排版规范，豆包定制工作台拿不到 |
| 投资台 | 豆包（个人/企业） | 数据在飞书 Base，价格有 Wind 同步，天然适合接 MCP/插件做岗位工位 |

我们现在的做法：**DSH 当主工作台（自由、能碰本地文件），豆包当分发面（办公上下文、给同事用）**。先不把两个都搬过去，等 DSH 里的循环跑顺，再挑适合公开的部分去装配。

## 4. 来源

- 新华网：豆包工作正式发布（2026-08-25）  
  https://www.news.cn/tech/20260825/1c13b806a0a946a9981e95f0c238e98c/c.html
- 光明网：豆包工作上线 21 个专业“工作台”（2026-11-16）  
  https://m.gmw.cn/2026-11/16/content_39103180.htm
- 光明网：办公 Agent 的下半场（2026-11-20，分析）  
  https://m.gmw.cn/toutiao/2026-11/20/content_39111912.htm
- 华尔街见闻：21 个场景工作台（2026-11-16，细节最多）  
  https://awtmt.com/articles/3786017
- 雷峰网：金融/医生/教师/设计四个工作台拆解（2026-11-16）  
  https://www.leiphone.com/category/industrynews/hnSL5YwUtQjerTRK.html
- 证券时报：DAU 800 万、ARR 20 亿（2026-11-18）  
  https://stcn.com/article/detail/4342725.html
- 36氪：额度倍率与 88% 免费实测（2026-11-24）  
  https://eu.36kr.com/zh/p/4082307978744707
- 上证报：即梦插件接入（2026-11-30）  
  https://www.cnstock.com/commonDetail/835810
- 光明网：AI 同事向企业开放（2026-12-03）  
  https://m.gmw.cn/toutiao/2026-12/03/content_39137857.htm
- 上游新闻：剪映插件一周破千万（2026-12-07）  
  https://www.163.com/dy/article/LDIB9FBR053469M5.html
- 豆包 Dev CLI 文档（2026-12-07 更新）  
  https://open.feishu.cn/document/plugin-docs-center/build/prepare-dev-env-dbx-cli?lang=zh-CN
- 插件/定制工作台开发流程（2026-12-07 更新）  
  https://open.feishu.cn/document/skills-and-plugins/development-process/overview?lang=zh-CN

## 5. 怎么自建

### 5.1 产品内创建（零代码）

豆包工作 PC → 工作台 → 右上角「创建」：

1. 填名称；
2. 选常用技能和插件；
3. 补工作要求与偏好；
4. 保存 / 分享。

适合个人先验证，不需要代码；不能自定义首页、导航、模型，也不能预装账号范围外的资源。

### 5.2 工程化创建（dbx）

环境：Node.js ≥ 22.13，安装 CLI：

```bash
npm install -g @doubao-dev/cli@rc
dbx auth login
```

创建个人工作台：

```bash
dbx init my-workbench --source personal --workbench
cd my-workbench
```

商店 / 企业把 `--source personal` 换成 `store` / `enterprise`。

生成的核心文件：

```text
project.json
plugin.json
com.doubao/workbench/manifest.json
com.doubao/workbench/preinstall-resources.json   # 可选
mcp.json                                          # 可选
com.doubao/workbench/web/home.html                # 仅 takeover 首页
```

最小 `manifest.json`（overlay 对话首页）：

```json
{
  "schemaVersion": "1.0",
  "additionalContext": "你是投资台助手，优先依据飞书持仓与 Wind 价格回答，不编造数据。",
  "reconfig": {
    "home": {
      "mode": "overlay",
      "welcome": { "title": "投资台" }
    }
  }
}
```

再按需加：

- `preinstall-resources.json`：`dbx workbench resource search "..." --source official store --json` 查到的 `type/id/source`；
- `mcp.json`：真实 HTTPS MCP 端点；
- `nav.rail` / `composer.actionbar` / `settings.more-menu`：侧栏、输入框快捷入口、头像菜单；
- `home.mode: takeover` + `web/home.html`：自定义首页，必须完成 `app.connect()` 宿主握手。

调试与发布：

```bash
dbx dev --workbench      # 商店 / 企业；个人不支持 dev
dbx upload               # 个人：保存即生效；商店/企业：保存草稿
dbx audit                # 仅商店 / 企业
```

PC 验收：工作台 → 「插件 · 技能 · 工作台」→「工作台」→ 打开个人版/开发版。

### 5.3 硬限制

- 工作台包**不能内置业务 Skill、App、CLI、Hooks**；已有能力通过 `preinstall-resources.json` 预装。
- 个人域没有原生小程序界面；要卡片/全页只能做豆包小程序插件（仅商店）。
- takeover 首页禁 `localStorage` / `cookie` / `history.pushState`，有 CSP 与 10 MiB 限制；不完成握手会白屏。
- MCP 必须是真实 HTTPS 端点；禁止内网穿透/隧道。
- 个人工程不能升级为商店/企业；发布域首次保存后不可切换。

## 6. 未核实 / 会变的部分

- “业内首个”是官方与媒体口径，未独立核实。
- 21 个场景的完整名单未全部公开，本文只列公开点名部分。
- 企业专属发布链路仍在灰度，规则可能调整。
- 剪映 1500 万为公关口径；1000 万/周为官方公布数据。
- 额度倍率、免费比例会随商业化策略变化。
