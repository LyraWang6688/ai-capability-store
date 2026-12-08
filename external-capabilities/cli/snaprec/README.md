# snaprec

> macOS 一键录屏 + 上传飞书。底层驱动 Screen Studio。

## 安装

```bash
npm i -g snaprec
```

仅支持 macOS（Apple 芯片）。从源码构建需要 Xcode Command Line Tools。

## 配置目标文件夹（必须）

```bash
export SNAPREC_FEISHU_FOLDER=<飞书文件夹 token>
# 或写 ~/.snaprec/config.json：{"feishu_folder":"<token>"}
```

token 取飞书云盘链接 /drive/folder/ 后面那一段。

## 用法

```bash
snaprec start      # 开始录屏（⌘⌥3，自动拉起 Screen Studio）
snaprec stop       # 结束录屏（⌘⌃↩）
snaprec list       # 最近录制的文件
snaprec upload     # 上传最新一条到飞书
snaprec config     # 查看配置
```

## 前提

1. 已安装并登录 Screen Studio
2. 已安装并登录 lark-cli（上传用）
3. 首次 start 需授予「辅助功能」权限

## 构建

```bash
bash build.sh
```

## License

MIT
