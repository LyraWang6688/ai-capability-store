import AppKit
import Foundation
import ApplicationServices

let BALL: CGFloat = 30        // 直径（原来 56）
let PANEL_W: CGFloat = 118     // 面板宽（原来 168）
let ROW_H: CGFloat = 24        // 行高（原来 34）
let GAP: CGFloat = 5           // 行间（原来 7）
let TOAST_H: CGFloat = 20      // 提示条高（原来 26）
func screenStudioRunning() -> Bool {
    NSWorkspace.shared.runningApplications.contains { ($0.bundleIdentifier ?? "").contains("screenstudio") }
}

func menuItems() -> [String] {
    [screenStudioRunning() ? "关闭软件" : "打开软件", "预览", "上传飞书"]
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
        var y = BALL + GAP + (toast != nil ? TOAST_H : 0)
        for t in menuItems() {
            out.append((t, NSRect(x: 10, y: y, width: bounds.width - 20, height: ROW_H)))
            y += ROW_H + GAP
        }
        return out
    }

    override func draw(_ r: NSRect) {
        let cyan = NSColor(calibratedRed: 0.30, green: 0.85, blue: 1.00, alpha: 1.0)
        let deep = NSColor(calibratedRed: 0.03, green: 0.07, blue: 0.12, alpha: 0.96)

        if expanded {
            for (t, rect) in menuRects() {
                let hot = hover == t
                let bg = hot
                    ? NSColor(calibratedRed: 0.06, green: 0.17, blue: 0.25, alpha: 0.97)
                    : deep
                bg.setFill()
                let row = NSBezierPath(roundedRect: rect, xRadius: 6, yRadius: 6)
                row.fill()
                (hot ? cyan.withAlphaComponent(0.55) : cyan.withAlphaComponent(0.14)).setStroke()
                row.lineWidth = 1
                row.stroke()
                if hot {
                    cyan.withAlphaComponent(0.9).setFill()
                    NSBezierPath(roundedRect: NSRect(x: rect.minX + 3, y: rect.minY + 5, width: 2, height: rect.height - 10), xRadius: 1, yRadius: 1).fill()
                }
                let a: [NSAttributedString.Key: Any] = [
                    .font: NSFont.systemFont(ofSize: 10.5, weight: .medium),
                    .foregroundColor: NSColor(calibratedRed: 0.86, green: 0.94, blue: 1.00, alpha: 0.95)
                ]
                let s = NSAttributedString(string: t, attributes: a)
                let sz = s.size()
                s.draw(at: NSPoint(x: rect.midX - sz.width / 2, y: rect.midY - sz.height / 2))
            }
        }

        let br = ballRect().insetBy(dx: 1.5, dy: 1.5)
        let c = NSBezierPath(ovalIn: br)

        let glow = NSShadow()
        glow.shadowBlurRadius = 6
        glow.shadowOffset = .zero
        glow.shadowColor = recording
            ? NSColor(calibratedRed: 1.0, green: 0.30, blue: 0.42, alpha: 0.85)
            : cyan.withAlphaComponent(0.75)
        NSGraphicsContext.saveGraphicsState()
        glow.set()
        if recording {
            NSGradient(starting: NSColor(calibratedRed: 0.42, green: 0.06, blue: 0.14, alpha: 1.0),
                       ending: NSColor(calibratedRed: 0.10, green: 0.02, blue: 0.05, alpha: 1.0))?.draw(in: c, angle: -75)
        } else {
            NSGradient(starting: NSColor(calibratedRed: 0.10, green: 0.20, blue: 0.32, alpha: 1.0),
                       ending: NSColor(calibratedRed: 0.02, green: 0.04, blue: 0.07, alpha: 1.0))?.draw(in: c, angle: -75)
        }
        NSGraphicsContext.restoreGraphicsState()

        (recording ? NSColor(calibratedRed: 1.0, green: 0.35, blue: 0.45, alpha: 0.95) : cyan.withAlphaComponent(0.75)).setStroke()
        c.lineWidth = 1.4
        c.stroke()

        let icon = recording ? "■" : "●"
        let ia: [NSAttributedString.Key: Any] = [
            .font: NSFont.systemFont(ofSize: recording ? 9 : 10, weight: .bold),
            .foregroundColor: recording ? NSColor(calibratedRed: 1.0, green: 0.72, blue: 0.78, alpha: 1.0) : cyan
        ]
        let istr = NSAttributedString(string: icon, attributes: ia)
        let isz = istr.size()
        istr.draw(at: NSPoint(x: br.midX - isz.width / 2, y: br.midY - isz.height / 2))

        if let t = toast {
            let tr = NSRect(x: 6, y: BALL + 2, width: bounds.width - 12, height: TOAST_H)
            deep.setFill()
            let tp = NSBezierPath(roundedRect: tr, xRadius: 7, yRadius: 7)
            tp.fill()
            cyan.withAlphaComponent(0.22).setStroke()
            tp.lineWidth = 1
            tp.stroke()
            let a: [NSAttributedString.Key: Any] = [
                .font: NSFont.systemFont(ofSize: 9.5, weight: .regular),
                .foregroundColor: NSColor(calibratedRed: 0.82, green: 0.93, blue: 1.00, alpha: 1.0)
            ]
            let s = NSAttributedString(string: t, attributes: a)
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
    var uploadTick: Timer?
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
            let p = runSnaprec(["latest"]).trimmingCharacters(in: .whitespacesAndNewlines)
            if p.hasSuffix(".mp4") && FileManager.default.fileExists(atPath: p) {
                NSWorkspace.shared.open(URL(fileURLWithPath: p))
                toast("打开最新录制")
            } else { toast("没有录制") }
        case "上传飞书":
            uploadTick?.invalidate()
            var elapsed = 0
            toast("上传中…")
            uploadTick = Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { _ in
                elapsed += 5
                let m = elapsed / 60, sec = elapsed % 60
                self.toast("上传中 " + String(m) + ":" + String(format: "%02d", sec) + "…")
            }
            DispatchQueue.global().async {
                let out = runSnaprec(["upload"])
                let logPath = NSHomeDirectory() + "/.snaprec/last-upload.log"
                try? (out + "\n").write(toFile: logPath, atomically: true, encoding: .utf8)
                DispatchQueue.main.async {
                    self.uploadTick?.invalidate()
                    self.uploadTick = nil
                    if out.contains("✅") { self.toast("✓ 已上传飞书（" + String(elapsed) + " 秒）") }
                    else if out.contains("已传过") { self.toast("已经传过了") }
                    else {
                        let line = out.split(separator: "\n").last.map(String.init) ?? out
                        self.toast(String(line.prefix(40)))
                    }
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
