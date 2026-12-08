#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p bin
if ! command -v swiftc >/dev/null 2>&1; then
  echo "缺少 swiftc，请先执行 xcode-select --install" >&2; exit 1
fi
swiftc -O snaprec.swift -o bin/snaprec
codesign --force --sign - bin/snaprec >/dev/null 2>&1 || true
echo "已生成 bin/snaprec"
./bin/snaprec version
