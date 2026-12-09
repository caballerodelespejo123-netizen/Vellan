# Vebian 客户端

三个平台共用上一级 `dist/` 的阅读器代码和 `.rdr` 格式。应用内选择本地 PDF、图片、TXT、Markdown 或笔记包。将原文件一并导出后，另一台设备只需要对应笔记包。

## Windows 11 x64

用现成的 Electron 官方 Windows x64 发行压缩包打包：

```sh
npm ci
npm run build:windows -- /path/to/electron-win32-x64.zip /path/to/Vebian-Windows11-x64.zip
```

解压发行包后，启动 `Vebian.exe`。整个解压目录内的文件需要放在一起。

## Android

安装 Node.js 22+、JDK 21、Android SDK，并在本地配置 Android SDK 路径。初次构建运行：

```sh
npm ci
npm run sync:android
cd android
./gradlew assembleDebug
```

APK 位于 `app/build/outputs/apk/debug/`。调试签名 APK 用于测试，上架或正式更新需统一使用发行签名。

## iOS / iPadOS

在使用最新版 Capacitor 8 支持的 Xcode 的 Mac 上，从本仓库生成：

```sh
npm ci
npm run sync:ios
open ios/App/App.xcodeproj
```

在 Xcode 中选择 App target，配置 Signing & Capabilities 的 Team 和唯一 Bundle Identifier，然后连接已启用开发者模式的设备运行。发行签名和 TestFlight 需使用自己的 Apple Developer 账户。
