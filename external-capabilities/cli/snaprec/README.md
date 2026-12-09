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

## 悬浮球（SnapRec.app）

给不习惯记快捷键的人：桌面右下角一个小球，四个按钮。

| 按钮 | 行为 |
|---|---|
| **开始录制** | 软件没开就先拉起 Screen Studio，再弹出录制控制条（⌘⌥3） |
| **打开 / 关闭软件** | 同一颗按钮，按 Screen Studio 是否在跑切换文字；关闭前若检测到正在录制，会二次确认 |
| **预览** | 打开最近一次录制的项目 |
| **上传飞书** | 把最新录制上传到配置好的飞书文件夹 |

### 设计取舍

- **悬浮球开机自启，Screen Studio 不自启**：屏录软件常驻占内存，按需启动更省
- **不提供「停止录制」**：录制条只存在几秒，直接点软件上的停止更快也更可靠
- 球本身不模拟键盘，按键都交给 CLI，权限只需授给球一次

### 构建与安装

```bash
cd gui
bash build.sh                      # 产出 gui/build/SnapRec.app
cp -R gui/build/SnapRec.app ~/Applications/
```

开机自启（LaunchAgent），把 REPLACE_HOME 换成你的用户目录：

```
cat > ~/Library/LaunchAgents/com.hanmei.snaprec.ball.plist <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.hanmei.snaprec.ball</string>
  <key>ProgramArguments</key><array><string>REPLACE_HOME/Applications/SnapRec.app/Contents/MacOS/SnapRec</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><false/>
</dict></plist>
PLIST
launchctl load ~/Library/LaunchAgents/com.hanmei.snaprec.ball.plist
```

> 每次重新编译 SnapRec.app，macOS 的辅助功能授权都会失效（按程序指纹认），需要到系统设置里删掉旧的再重新添加。

> 悬浮球**不发布到 npm**，只在本仓库保留源码。
