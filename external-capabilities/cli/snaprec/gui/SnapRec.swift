import AppKit
import Foundation
import ApplicationServices

let BALL: CGFloat = 56
let PANEL_W: CGFloat = 168
let ROW_H: CGFloat = 34
let GAP: CGFloat = 7
func screenStudioRunning() -> Bool {
    NSWorkspace.shared.runningApplications.contains { ($0.bundleIdentifier ?? "").contains("screenstudio") }
}

func menuItems() -> [String] {
    ["开始录制", screenStudioRunning() ? "关闭软件" : "打开软件", "预览", "上传飞书"]
}

func snaprecPath() -> String? {
    let c = [NSHomeDirectory() + "/.npm-global/bin/snaprec",
             "/usr/local/bin/snaprec",
             NSHomeDirectory() + "/.local/bin/snaprec",
             "/opt/homebrew/bin/snaprec"]
    for x in c where FileManager.default.isExecutableFile(atPath: x) { return x }
    return nil
}

func runSnaprec(_ args: [String]) -> String {
    guard let bin = snaprecPath() else { return "找不到 snaprec" }
    let p = Process()
    p.executableURL = URL(fileURLWithPath: bin)
    p.arguments = args
    var env = ProcessInfo.processInfo.environment
    env["PATH"] = "/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:" + (env["PATH"] ?? "")
    p.environment = env
    let pipe = Pipe()
    p.standardOutput = pipe
    p.standardError = pipe
    do { try p.run() } catch { return "启动失败" }
    let d = pipe.fileHandleForReading.readDataToEndOfFile()
    p.waitUntilExit()
    return String(data: d, encoding: .utf8) ?? ""
}

func newestProjectMTime() -> TimeInterval {
    let dir = NSHomeDirectory() + "/Screen Studio Projects"
    guard let names = try? FileManager.default.contentsOfDirectory(atPath: dir) else { return 0 }
    var newest: TimeInterval = 0
    for n in names where n.hasSuffix(".screenstudio") {
        let path = dir + "/" + n
        if let a = try? FileManager.default.attributesOfItem(atPath: path),
           let d = a[.modificationDate] as? Date { newest = max(newest, d.timeIntervalSince1970) }
    }
    return newest
}


func postKey(_ code: CGKeyCode, _ flags: CGEventFlags) -> Bool {
    let src = CGEventSource(stateID: .hidSystemState)
    guard let d = CGEvent(keyboardEventSource: src, virtualKey: code, keyDown: true),
          let u = CGEvent(keyboardEventSource: src, virtualKey: code, keyDown: false) else { return false }
    d.flags = flags
    u.flags = flags
    d.post(tap: .cghidEventTap)
    u.post(tap: .cghidEventTap)
    return true
}

func axTrusted() -> Bool { AXIsProcessTrusted() }

func isRecordingActive() -> Bool {
    let base = NSHomeDirectory() + "/Library/Application Support/Screen Studio/Screen Studio Recordings"
    let fm = FileManager.default
    guard let subs = try? fm.contentsOfDirectory(atPath: base) else { return false }
    let now = Date()
    for sub in subs {
        let dir = base + "/" + sub
        guard let files = try? fm.contentsOfDirectory(atPath: dir) else { continue }
        for f in files {
            let path = dir + "/" + f
            if let attrs = try? fm.attributesOfItem(atPath: path),
               let m = attrs[.modificationDate] as? Date,
               now.timeIntervalSince(m) < 30 { return true }
        }
    }
    return false
}
func ensureScreenStudio() {
    let running = NSWorkspace.shared.runningApplications.contains { ($0.bundleIdentifier ?? "").contains("screenstudio") }
    if running { return }
    let pr = Process()
    pr.executableURL = URL(fileURLWithPath: "/usr/bin/open")
    pr.arguments = ["-a", "Screen Studio"]
    try? pr.run()
    pr.waitUntilExit()
    Thread.sleep(forTimeInterval: 2.5)
}
protocol BallDelegate: AnyObject {
    func ballToggle()
    func ballAction(_ title: String)
    func ballDrag(dx: CGFloat, dy: CGFloat)
    func ballHover(_ title: String?)
}

final class BallView: NSView {
    weak var delegate: BallDelegate?
    var expanded = false { didSet { needsDisplay = true } }
    var recording = false
    var toast: String?
    var hover: String?
    private var downPoint: NSPoint = .zero
    private var dragging = false

    override var isFlipped: Bool { true }

    func ballRect() -> NSRect {
        NSRect(x: (bounds.width - BALL) / 2, y: 0, width: BALL, height: BALL)
    }
    func menuRects() -> [(String, NSRect)] {
        var out: [(String, NSRect)] = []
        var y = BALL + GAP + (toast != nil ? 26 : 0)
        for t in menuItems() {
            out.append((t, NSRect(x: 10, y: y, width: bounds.width - 20, height: ROW_H)))
            y += ROW_H + GAP
        }
        return out
    }

    override func draw(_ r: NSRect) {
        if expanded {
            for (t, rect) in menuRects() {
                let hot = hover == t
                let bg = hot ? NSColor(calibratedWhite: 0.22, alpha: 0.98) : NSColor(calibratedWhite: 0.09, alpha: 0.94)
                bg.setFill()
                NSBezierPath(roundedRect: rect, xRadius: 9, yRadius: 9).fill()
                let a: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: 13, weight: .medium), .foregroundColor: NSColor.white]
                let s = NSAttributedString(string: t, attributes: a)
                let sz = s.size()
                s.draw(at: NSPoint(x: rect.midX - sz.width / 2, y: rect.midY - sz.height / 2))
            }
        }

        let br = ballRect()
        let c = NSBezierPath(ovalIn: br)
        (recording ? NSColor.systemRed.withAlphaComponent(0.93) : NSColor(calibratedWhite: 0.10, alpha: 0.93)).setFill()
        c.fill()
        NSColor.white.withAlphaComponent(0.22).setStroke()
        c.lineWidth = 1
        c.stroke()

        let icon = recording ? "■" : "●"
        let ia: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: recording ? 16 : 17, weight: .bold), .foregroundColor: NSColor.white]
        let istr = NSAttributedString(string: icon, attributes: ia)
        let isz = istr.size()
        istr.draw(at: NSPoint(x: br.midX - isz.width / 2, y: br.midY - isz.height / 2))

        if let t = toast {
            let a: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: 11), .foregroundColor: NSColor.white]
            let s = NSAttributedString(string: t, attributes: a)
            let w = s.size().width + 18
            let tr = NSRect(x: (bounds.width - w) / 2, y: BALL + 2, width: w, height: 22)
            NSColor(calibratedWhite: 0.08, alpha: 0.96).setFill()
            NSBezierPath(roundedRect: tr, xRadius: 11, yRadius: 11).fill()
            s.draw(at: NSPoint(x: tr.midX - s.size().width / 2, y: tr.midY - s.size().height / 2))
        }
    }

    override func mouseDown(with e: NSEvent) {
        downPoint = convert(e.locationInWindow, from: nil)
        dragging = false
    }

    override func mouseDragged(with e: NSEvent) {
        dragging = true
        delegate?.ballDrag(dx: e.deltaX, dy: e.deltaY)
    }

    override func mouseUp(with e: NSEvent) {
        let p = convert(e.locationInWindow, from: nil)
        if dragging { dragging = false; return }
        if ballRect().contains(p) {
            delegate?.ballToggle()
            return
        }
        if expanded {
            for (t, rect) in menuRects() where rect.contains(p) {
                delegate?.ballAction(t)
                return
            }
        }
    }

    override func mouseMoved(with e: NSEvent) {
        let p = convert(e.locationInWindow, from: nil)
        var found: String? = nil
        for (t, rect) in menuRects() where rect.contains(p) { found = t }
        if found != hover { hover = found; needsDisplay = true }
    }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        for a in trackingAreas { removeTrackingArea(a) }
        addTrackingArea(NSTrackingArea(rect: .zero, options: [.mouseMoved, .activeAlways, .inVisibleRect], owner: self, userInfo: nil))
    }
}

final class Controller: NSObject, BallDelegate, NSApplicationDelegate {
    var panel: NSPanel!
    var view: BallView!
    var timer: Timer?
    let posKey = "snaprec.ball.pos"

    func applicationDidFinishLaunching(_ n: Notification) {
        NSApp.setActivationPolicy(.accessory)
        let size = NSSize(width: PANEL_W, height: BALL)
        panel = NSPanel(contentRect: NSRect(origin: .zero, size: size),
                        styleMask: [.borderless, .nonactivatingPanel],
                        backing: .buffered, defer: false)
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.level = .floating
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        panel.hidesOnDeactivate = false

        view = BallView(frame: NSRect(origin: .zero, size: size))
        view.delegate = self
        panel.contentView = view

        if let s = UserDefaults.standard.string(forKey: posKey) {
            panel.setFrameOrigin(NSPointFromString(s))
        } else if let scr = NSScreen.main {
            let f = scr.visibleFrame
            panel.setFrameOrigin(NSPoint(x: f.maxX - PANEL_W - 20, y: f.minY + 90))
        }
        panel.orderFrontRegardless()
    }

    func ballDrag(dx: CGFloat, dy: CGFloat) {
        var o = panel.frame.origin
        o.x += dx
        o.y -= dy
        panel.setFrameOrigin(o)
        UserDefaults.standard.set(NSStringFromPoint(o), forKey: posKey)
    }

    func ballHover(_ t: String?) {}

    func ballToggle() {
        setExpanded(!view.expanded)
    }

    func setExpanded(_ e: Bool) {
        let menuH = CGFloat(menuItems().count) * (ROW_H + GAP)
        let extra = e ? menuH + (view.toast != nil ? 26 : 0) : 0
        var f = panel.frame
        let top = f.origin.y + f.size.height
        f.size = NSSize(width: PANEL_W, height: BALL + extra + (e ? GAP : 0))
        f.origin.y = top - f.size.height
        panel.setFrame(f, display: true)
        view.frame = NSRect(origin: .zero, size: f.size)
        view.expanded = e
        view.needsDisplay = true
    }

    func toast(_ s: String) {
        view.toast = s
        if view.expanded { setExpanded(true) }
        view.needsDisplay = true
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 3, repeats: false) { _ in
            self.view.toast = nil
            if self.view.expanded { self.setExpanded(true) }
            self.view.needsDisplay = true
        }
    }

    func ballAction(_ title: String) {
        switch title {
        case "开始录制":
            ensureScreenStudio()
            let out = runSnaprec(["start"])
            if out.contains("已发送") { toast("录制条已打开：选 Display 后点录制") }
            else { toast(String(out.prefix(28))) }
        case "打开软件":
            toast("正在打开 Screen Studio…")
            DispatchQueue.global().async {
                ensureScreenStudio()
                DispatchQueue.main.async { self.toast("Screen Studio 已打开") }
            }
        case "关闭软件":
            if isRecordingActive() {
                let alert = NSAlert()
                alert.messageText = "可能正在录制"
                alert.informativeText = "关闭 Screen Studio 会中断当前录制，确定要关闭吗？"
                alert.addButton(withTitle: "取消")
                alert.addButton(withTitle: "仍然关闭")
                if alert.runModal() != .alertFirstButtonReturn { return }
            }
            if let app = NSWorkspace.shared.runningApplications.first(where: { ($0.bundleIdentifier ?? "").contains("screenstudio") }) {
                app.terminate()
                toast("正在退出 Screen Studio")
            } else { toast("Screen Studio 没在运行") }
        case "预览":
            let out = runSnaprec(["list"])
            if let ln = out.split(separator: "\n").first(where: { $0.contains(".mp4") }),
               let name = ln.split(separator: " ").last {
                let p = NSHomeDirectory() + "/Screen Studio Projects/" + name
                NSWorkspace.shared.open(URL(fileURLWithPath: p))
                toast("打开 " + String(name.suffix(14)))
            } else { toast("没有录制") }
        case "上传飞书":
            toast("上传中…")
            DispatchQueue.global().async {
                let out = runSnaprec(["upload"])
                DispatchQueue.main.async {
                    if out.contains("✅") { self.toast("✓ 已上传飞书") }
                    else if out.contains("已传过") { self.toast("已经传过了") }
                    else { self.toast("上传失败") }
                }
            }
        default: break
        }
        view.needsDisplay = true
    }
}

let app = NSApplication.shared
let ctl = Controller()
app.delegate = ctl
app.run()
