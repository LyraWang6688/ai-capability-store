# 创作台

从素材到公众号草稿的岗位工作台。复用 `orchestrations/wechat/wechat-article`：

```text
write → layout → chart → upload
```

## 数据源

- `wechat-drafts/*/meta.json`：标题、摘要、栏目、状态。
- `wechat-drafts/*/source.md`：素材。
- `wechat-drafts/*/v*-正文.md`：已写但未定稿的正文。
- `wechat-drafts/*/content.html`：已排版成品。
- `assets/cover.*`：封面。
- 飞书「选题管理 / 素材库」：后续接入，不在 v0 强制。

## 阶段映射

| 目录里有什么 | 阶段 | 下一步 |
|---|---|---|
| 只有 `source.md` | 待成稿 | 写初稿 |
| 有 `v*-正文.md` | 待定稿 | 定稿 → 补 `meta.json` → 排版 |
| 有 `content.html` + `meta.json` | 待发 | 发布前检查 → 上传草稿 |
| `meta.status: published` | 已发 | 复盘阅读 / 转发 |

## 状态

`counters`：total / ready / draft / source / published / no_meta / oldest_days。

## 闸门

- 发布前必须人工确认。
- 不自动群发。
- 引用必须带链接。
- 只读草稿目录；写回要走 MCP 或单独授权。
