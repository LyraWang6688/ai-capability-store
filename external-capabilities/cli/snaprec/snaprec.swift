import Foundation
import CoreGraphics
import AppKit

let VERSION = "0.3.6"
let PROJECTS = "\(NSHomeDirectory())/Screen Studio Projects"
let STATE_DIR = "\(NSHomeDirectory())/.snaprec"
let STATE_FILE = "\(STATE_DIR)/uploaded.json"
let CONFIG_FILE = "\(STATE_DIR)/config.json"

func out(_ s: String) { print(s) }
func fail(_ s: String) -> Never { FileHandle.standardError.write((s + "\n").data(using: .utf8)!); exit(1) }

func configFolder() -> String {
    if let e = ProcessInfo.processInfo.environment["SNAPREC_FEISHU_FOLDER"], !e.isEmpty { return e }
    if let d = try? Data(contentsOf: URL(fileURLWithPath: CONFIG_FILE)),
       let o = try? JSONSerialization.jsonObject(with: d) as? [String: String],
       let f = o["feishu_folder"], !f.isEmpty { return f }
    fail("""
    未配置飞书目标文件夹。二选一：
      1) export SNAPREC_FEISHU_FOLDER=<你的飞书文件夹 token>
      2) 写 ~/.snaprec/config.json：{"feishu_folder":"<token>"}
    文件夹 token = 飞书云盘链接 /drive/folder/ 后面那一段。
    """)
}

func loadState() -> [String: Int] {
    guard let d = try? Data(contentsOf: URL(fileURLWithPath: STATE_FILE)),
          let o = try? JSONSerialization.jsonObject(with: d) as? [String: Int] else { return [:] }
    return o
}
func saveState(_ s: [String: Int]) {
    try? FileManager.default.createDirectory(atPath: STATE_DIR, withIntermediateDirectories: true)
    if let d = try? JSONSerialization.data(withJSONObject: s) { try? d.write(to: URL(fileURLWithPath: STATE_FILE)) }
}

func runOsa(_ script: String) {
    let pr = Process()
    pr.executableURL = URL(fileURLWithPath: "/usr/bin/osascript")
    pr.arguments = ["-e", script]
    let pipe = Pipe()
    pr.standardOutput = pipe
    pr.standardError = pipe
    try? pr.run()
    pr.waitUntilExit()
}

func pressCmdOpt(_ code: Int) {
    runOsa("tell application \"System Events\" to key code \(code) using {command down, option down}")
}

func pressCmdCtrlReturn() {
    runOsa("tell application \"System Events\" to key code 36 using {command down, control down}")
}
func postKey(_ keyCode: CGKeyCode, _ flags: CGEventFlags) {
    let src = CGEventSource(stateID: .hidSystemState)
    guard let down = CGEvent(keyboardEventSource: src, virtualKey: keyCode, keyDown: true),
          let up = CGEvent(keyboardEventSource: src, virtualKey: keyCode, keyDown: false) else {
        fail("无法创建键盘事件")
    }
    down.flags = flags
    up.flags = flags
    down.post(tap: .cghidEventTap)
    up.post(tap: .cghidEventTap)
}

func screenStudioRunning() -> Bool {
    NSWorkspace.shared.runningApplications.contains { ($0.bundleIdentifier ?? "").contains("screenstudio") }
}

func screenStudioHasBar() -> Bool {
    guard let app = NSWorkspace.shared.runningApplications.first(where: { ($0.bundleIdentifier ?? "").contains("screenstudio") }) else { return false }
    let ax = AXUIElementCreateApplication(app.processIdentifier)
    var wins: CFTypeRef?
    guard AXUIElementCopyAttributeValue(ax, kAXWindowsAttribute as CFString, &wins) == .success,
          let arr = wins as? [AXUIElement] else { return false }
    for w in arr {
        var t: CFTypeRef?
        if AXUIElementCopyAttributeValue(w, kAXTitleAttribute as CFString, &t) == .success,
           let s = t as? String, s.contains("Start Recording") { return true }
    }
    return false
}
func ensureScreenStudio() {
    if screenStudioRunning() { return }
    out("Screen Studio 没在运行，正在启动（首次约 5-10 秒）…")
    let pr = Process()
    pr.executableURL = URL(fileURLWithPath: "/usr/bin/open")
    pr.arguments = ["-a", "Screen Studio"]
    try? pr.run()
    pr.waitUntilExit()
    var waited = 0.0
    while waited < 25 && !screenStudioRunning() {
        Thread.sleep(forTimeInterval: 0.5)
        waited += 0.5
    }
    // 等它把全局快捷键注册上
    Thread.sleep(forTimeInterval: 3.0)
}

struct Rec { let url: URL; let size: Int; let mtime: Date; let key: String }

func recordingsPool() -> [Rec] {
    let fm = FileManager.default
    guard let names = try? fm.contentsOfDirectory(atPath: PROJECTS) else { return [] }
    var list: [Rec] = []
    func push(_ path: String, _ key: String) {
        guard let a = try? fm.attributesOfItem(atPath: path),
              let size = a[.size] as? Int,
              let mtime = a[.modificationDate] as? Date else { return }
        list.append(Rec(url: URL(fileURLWithPath: path), size: size, mtime: mtime, key: key))
    }
    for n in names {
        let full = PROJECTS + "/" + n
        let lower = n.lowercased()
        if lower.hasSuffix(".mp4") {
            let sz = (try? fm.attributesOfItem(atPath: full))?[.size] as? Int ?? 0
            push(full, n + "|" + String(sz))
        } else if lower.hasSuffix(".screenstudio") {
            let rec = full + "/recording"
            guard let inner = try? fm.contentsOfDirectory(atPath: rec) else { continue }
            var bestPath: String? = nil
            var bestSize = -1
            for f in inner where f.lowercased().hasSuffix(".mp4") {
                let fp = rec + "/" + f
                let sz = (try? fm.attributesOfItem(atPath: fp))?[.size] as? Int ?? 0
                if sz > bestSize { bestSize = sz; bestPath = fp }
            }
            if let bp = bestPath { push(bp, n + "|" + String(bestSize)) }
        }
    }
    return list.sorted { $0.mtime > $1.mtime }
}

func recentRecordings(limit: Int = 10) -> [Rec] {
    Array(recordingsPool().prefix(limit))
}

func cmdLatest() {
    guard let r = recordingsPool().first else { fail("没有找到录制文件") }
    out(r.url.path)
}

func human(_ b: Int) -> String { String(format: "%.1f MB", Double(b) / 1024 / 1024) }

/// 找 ffmpeg
func ffmpegPath() -> String? {
    let c = ["/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg", "/usr/bin/ffmpeg"]
    for x in c where FileManager.default.isExecutableFile(atPath: x) { return x }
    return nil
}

/// 大文件压到 1080p，返回临时文件路径（失败返回 nil）
func compressTo1080p(_ rec: Rec) -> String? {
    guard let ff = ffmpegPath() else { out("没找到 ffmpeg，跳过压缩"); return nil }
    let outDir = NSTemporaryDirectory() + "snaprec-compress"
    try? FileManager.default.createDirectory(atPath: outDir, withIntermediateDirectories: true)
    let base = rec.url.deletingPathExtension().lastPathComponent
    let outPath = outDir + "/" + base + "-1080p.mp4"
    try? FileManager.default.removeItem(atPath: outPath)
    out("压缩中（1080p）… 原始 " + human(rec.size))
    let p = Process()
    p.executableURL = URL(fileURLWithPath: ff)
    p.arguments = ["-y", "-v", "error", "-i", rec.url.path,
                   "-vf", "scale=-2:1080,fps=" + String(customFps ?? COMPRESS_FPS),
                   "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
                   "-c:a", "aac", "-b:a", "128k",
                   "-movflags", "+faststart", outPath]
    let pipe = Pipe()
    p.standardOutput = pipe
    p.standardError = pipe
    do { try p.run() } catch { out("压缩启动失败"); return nil }
    _ = pipe.fileHandleForReading.readDataToEndOfFile()
    p.waitUntilExit()
    guard p.terminationStatus == 0, FileManager.default.fileExists(atPath: outPath) else {
        out("压缩失败（保留原文件）"); return nil
    }
    let sz = (try? FileManager.default.attributesOfItem(atPath: outPath)[.size] as? Int) ?? 0
    out("压缩完成：" + human(sz))
    return outPath
}

/// 超过这个体积才压缩
let COMPRESS_THRESHOLD = 80 * 1024 * 1024
/// 压缩默认降到 30fps（可用 --fps 覆盖）
let COMPRESS_FPS = 30
var customFps: Int? = nil
func upload(_ rec: Rec, folder: String, dryRun: Bool) -> Bool {
    var dir = rec.url.deletingLastPathComponent().path
    var name = rec.url.lastPathComponent
    var tempPath: String? = nil
    let df = DateFormatter()
    df.dateFormat = "yyyyMMdd-HHmm"
    let display = "录制-" + df.string(from: rec.mtime) + ".mp4"
    if !noCompress && rec.size > COMPRESS_THRESHOLD {
        if let c = compressTo1080p(rec) {
            tempPath = c
            dir = (c as NSString).deletingLastPathComponent
            name = (c as NSString).lastPathComponent
        }
    }
    defer { if let t = tempPath { try? FileManager.default.removeItem(atPath: t) } }
    let args = ["drive", "+upload", "--file", name, "--name", display, "--folder-token", folder, "--as", "user", "--format", "json"]
    if dryRun {
        out("[dry-run] 将在 " + dir + " 执行: lark-cli " + args.joined(separator: " "))
        return true
    }
    let p = Process()
    p.executableURL = URL(fileURLWithPath: "/usr/bin/env")
    p.arguments = ["lark-cli"] + args
    p.currentDirectoryURL = URL(fileURLWithPath: dir)
    let pipe = Pipe()
    p.standardOutput = pipe
    p.standardError = pipe
    do { try p.run() } catch { out("启动 lark-cli 失败: " + String(describing: error)); return false }
    let data = pipe.fileHandleForReading.readDataToEndOfFile()
    p.waitUntilExit()
    let text = String(data: data, encoding: .utf8) ?? ""
    if text.contains("\"ok\": true") || text.contains("\"ok\":true") {
        if let r = text.range(of: "https://my.feishu.cn/file/") {
            let rest = text[r.lowerBound...]
            let url = rest.split(separator: "\"").first.map(String.init) ?? ""
            out("✅ 已上传: " + url)
        } else { out("✅ 已上传: " + name) }
        return true
    }
    out("❌ 上传失败:\n" + String(text.prefix(400)))
    return false
}

func cmdStart() {
    ensureScreenStudio()
    if screenStudioHasBar() { out("录制条已经是打开状态"); return }
    postKey(20, [.maskCommand, .maskAlternate])


    out("已发送 ⌘⌥3（打开录制控制条）")
}
func cmdStop() {
    postKey(36, [.maskCommand, .maskControl])

    out("已发送 ⌘⌃↩（结束录屏）")
}
func cmdList() {
    let recs = recentRecordings(limit: 10)
    if recs.isEmpty { out("没有找到录制文件（" + PROJECTS + "）"); return }
    let done = loadState()
    let df = DateFormatter(); df.dateFormat = "MM-dd HH:mm"
    out("最近的录制（" + PROJECTS + "）:")
    for r in recs {
        let mark = done[r.key] != nil ? "☁️ " : "   "
        out(mark + df.string(from: r.mtime) + "  " + human(r.size) + "  " + r.url.lastPathComponent)
    }
    out("")
    out("☁️ = 已上传过")
}
func cmdUpload(dryRun: Bool) {
    let folder = configFolder()
    let recs = recentRecordings(limit: 20)
    guard let latest = recs.first else { fail("没有找到 mp4 文件") }
    var done = loadState()
    if done[latest.key] != nil && !dryRun {
        out("最新的已经传过了: " + latest.url.lastPathComponent)
        return
    }
    if upload(latest, folder: folder, dryRun: dryRun) && !dryRun {
        done[latest.key] = Int(Date().timeIntervalSince1970)
        saveState(done)
    }
}
func help() {
    out("""
    snaprec \(VERSION) — 录屏 + 上传飞书

    用法:
      snaprec start            开始录屏（替你按 ⌘⌥3，自动拉起 Screen Studio）
      snaprec stop             结束录屏（⌘⌃↩）
      snaprec list             列出最近录制的文件
      snaprec upload           把最新一条上传到飞书
      snaprec upload --dry-run 只显示会执行什么，不真传
      snaprec config           查看当前配置
      snaprec help             显示本帮助

    录制目录: \(PROJECTS)
    配置要求: SNAPREC_FEISHU_FOLDER 或 ~/.snaprec/config.json
    """)
}
func cmdConfig() {
    out("录制目录: " + PROJECTS)
    out("飞书文件夹: " + configFolder())
    let s = loadState()
    out("已上传记录: " + String(s.count) + " 条")
}

let args = Array(CommandLine.arguments.dropFirst())
var noCompress = args.contains("--no-compress")
if let i = args.firstIndex(of: "--fps"), i + 1 < args.count, let f = Int(args[i + 1]) { customFps = f }
let cmd = args.first ?? "help"
switch cmd {
case "start": cmdStart()
case "stop": cmdStop()
case "latest": cmdLatest()
case "list": cmdList()
case "upload": cmdUpload(dryRun: args.contains("--dry-run"))
case "config": cmdConfig()
case "help", "-h", "--help": help()
case "version", "-v": out(VERSION)
default:
    out("未知命令: " + cmd + "\n")
    help()
    exit(2)
}
