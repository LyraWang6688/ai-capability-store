#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
APP=build/SnapRec.app
rm -rf build; mkdir -p "$APP/Contents/MacOS"
swiftc -O SnapRec.swift -o "$APP/Contents/MacOS/SnapRec"
cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>SnapRec</string>
  <key>CFBundleDisplayName</key><string>随手录</string>
  <key>CFBundleIdentifier</key><string>com.hanmei.snaprec</string>
  <key>CFBundleVersion</key><string>0.1.0</string>
  <key>CFBundleShortVersionString</key><string>0.1.0</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>LSUIElement</key><true/>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
</dict></plist>
PLIST
codesign --force --sign - "$APP" >/dev/null 2>&1 || true
echo "已生成 $APP"