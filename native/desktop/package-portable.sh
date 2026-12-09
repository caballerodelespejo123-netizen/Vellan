#!/usr/bin/env bash
set -euo pipefail
if (($# != 2)); then
  printf '%s\n' 'Usage: package-portable.sh <Electron Windows x64 zip> <output zip>' >&2
  exit 2
fi
runtime="$(realpath "$1")"
output="$(realpath -m "$2")"
base="$(cd -- "$(dirname -- "$0")" && pwd)"
release="$(mktemp -d)"
trap 'rm -rf -- "$release"' EXIT
app="$release/Vellan"
mkdir -p "$app" "$(dirname -- "$output")"
unzip -q "$runtime" -d "$app"
test -f "$app/electron.exe"
mv -- "$app/electron.exe" "$app/Vellan.exe"
node "$base/brand-executable.mjs" "$app/Vellan.exe" "$base/icon.ico"
mkdir -p "$app/resources/app" "$app/resources/reader"
cp -- "$base/main.cjs" "$base/icon.png" "$app/resources/app/"
cp -a -- "$base/../../dist/." "$app/resources/reader/"
cat > "$app/resources/app/package.json" <<'JSON'
{"name":"yebian-reader","productName":"Vellan","version":"1.0.0","main":"main.cjs"}
JSON
cat > "$app/使用说明.txt" <<'DOC'
Vellan · Windows 11 x64 便携版

请将整个压缩包解压到一个目录，然后双击 Vellan.exe。程序需要同目录内的运行时文件。

在应用中使用「打开文件」打开 PDF、图片、TXT、Markdown 或 .rdr 笔记包。
使用右侧「导出笔记」生成 .rdr。可选择同时包含原文件，再将笔记包传到其他设备。
DOC
staged="$release/package.zip"
(cd -- "$release" && zip -q -r -1 "$staged" Vellan)
mv -f -- "$staged" "$output"
