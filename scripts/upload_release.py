#!/usr/bin/env python3
"""Create a GitHub Release for Vellan and upload all packages from releases/."""
import getpass
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

OWNER = "caballerodelespejo123-netizen"
REPO = "Vellan"
TAG = sys.argv[1] if len(sys.argv) > 1 else "v1.0.0"

token = os.environ.get("GITHUB_TOKEN") or getpass.getpass("请输入 GitHub PAT 令牌 (ghp_...): ").strip()
if not token:
    sys.exit("错误：未提供 GitHub Token。")

headers = {
    "Authorization": f"Bearer {token}",
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Vellan-Release-Uploader",
}

def api_req(url, method="GET", data=None, extra_headers=None):
    hdrs = dict(headers)
    if extra_headers:
        hdrs.update(extra_headers)
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=600) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        return exc.code, body

# 1. Fetch existing release by tag, or create a new one
status, rel = api_req(f"https://api.github.com/repos/{OWNER}/{REPO}/releases/tags/{TAG}")
if status != 200:
    payload = json.dumps({
        "tag_name": TAG,
        "target_commitish": "main",
        "name": f"Vellan {TAG}",
        "body": (
            "## Vellan 发行包\n\n"
            "- **Windows 11**: `Vellan-Windows11-x64.zip`\n"
            "- **Android**: `Vellan-Android-debug.apk` / `Vellan-Android-debug.zip`\n"
            "- **Web / 离线单文件**: `Vellan-Web.zip` / `Vellan-Offline-SingleFile.zip`\n"
            "- **移动工程源码**: `Vellan-Android-project.zip` / `Vellan-iOS-Xcode-project.zip`"
        ),
        "draft": False,
        "prerelease": False,
    }).encode("utf-8")
    status, rel = api_req(
        f"https://api.github.com/repos/{OWNER}/{REPO}/releases",
        method="POST",
        data=payload,
        extra_headers={"Content-Type": "application/json"},
    )
    if status not in (200, 201):
        sys.exit(f"创建 Release 失败 (HTTP {status}): {rel}")
    print(f"已创建 GitHub Release: {rel['html_url']}")
else:
    print(f"复用已有 GitHub Release: {rel['html_url']}")

upload_base = rel["upload_url"].split("{")[0]
existing = {a["name"]: a["id"] for a in rel.get("assets", [])}
rel_dir = Path(__file__).resolve().parent.parent / "releases"
files = sorted(p for p in rel_dir.iterdir() if p.is_file())
if not files:
    sys.exit(f"未在 {rel_dir} 找到发行包文件。")

for idx, path in enumerate(files, 1):
    size_mb = path.stat().st_size / (1024 * 1024)
    if path.name in existing:
        print(f"[{idx}/{len(files)}] 删除旧附件 {path.name}...")
        api_req(f"https://api.github.com/repos/{OWNER}/{REPO}/releases/assets/{existing[path.name]}", method="DELETE")
    ctype = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    url = f"{upload_base}?name={urllib.parse.quote(path.name)}"
    print(f"[{idx}/{len(files)}] 正在上传 {path.name} ({size_mb:.1f} MB)...", flush=True)
    raw = path.read_bytes()
    st, res = api_req(url, method="POST", data=raw, extra_headers={"Content-Type": ctype, "Content-Length": str(len(raw))})
    if st not in (200, 201):
        sys.exit(f"上传 {path.name} 失败 (HTTP {st}): {res}")
    print(f"  ✓ 完成: {res.get('browser_download_url')}")

print(f"\n全部 {len(files)} 个发行包已成功发布到: {rel['html_url']}")
