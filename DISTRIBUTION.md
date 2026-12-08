# Costscope 内测版安装说明

本文件面向接收内测包的用户。当前版本**未使用 Apple Developer ID 签名，也未公证**，因此 macOS 会拦截首次打开，需要按下面的步骤手动放行。这是预期行为，不是文件损坏。

## 一、本次内测包

| 项 | 值 |
|---|---|
| 文件名 | `Costscope-0.1.0-arm64.dmg` |
| 版本 | 0.1.0 |
| 架构 | Apple Silicon（arm64） |
| 系统要求 | macOS 13 Ventura 或更高 |
| 大小 | 121,608,279 字节（约 116.0 MiB） |
| SHA-256 | `2bfc8d374f11fbe3e4b95eacaf0675d832814a562bfad4293a02753674c730a5` |

Intel Mac 版本次未提供。

下载地址：<https://github.com/Elianyeo/costscope/releases/latest>

## 二、安装

1. 下载 dmg，双击打开，会挂载出一个以 Costscope 命名的磁盘映像窗口。
2. 把窗口里的 `Costscope` 拖到旁边的「应用程序」文件夹，然后在 Finder 侧边栏点「推出」卸载映像。
   > 直接在映像里运行也可以，但拖进「应用程序」更稳定，后续替换版本也方便。
3. **第一次不要直接双击。** 先按住 `Control` 点击 App 图标，选择「打开」，在弹窗里再点一次「打开」。
4. 首次启动后，后续可直接双击。

## 三、被系统拦住了怎么办

按顺序尝试，任意一种生效即可。

**方式 1：右键打开（推荐，只需一次）**

在 Finder 中右键点击 `Costscope.app` → 「打开」→ 弹窗中再点「打开」。

**方式 2：系统设置放行**

打开「系统设置」→「隐私与安全性」，向下滚动到“安全性”区域，会看到被拦截的提示，点击「仍要打开」，然后重新启动 App。

**方式 3：命令行移除隔离标记**

```bash
xattr -dr com.apple.quarantine /Applications/Costscope.app
```

执行后双击即可打开。这条命令只移除“从网络下载”的隔离标记，不修改 App 内容。

如果提示 **“Costscope.app 已损坏，无法打开”**，通常也是隔离标记导致，用方式 3 处理即可，文件本身没有损坏。

## 四、校验下载是否完整

在终端执行：

```bash
shasum -a 256 ~/Downloads/Costscope-0.1.0-arm64.dmg
```

输出应与本文档第一部分的 SHA-256 完全一致。不一致说明下载中断或被篡改，请重新下载，不要继续安装。

## 五、首次使用

- 默认「自动探测」会扫描本机的 Claude Code、Codex 等日志目录，点「扫描本机」即可。
- 日志在自定义位置时，点「选择目录」并手动指定；来源不确定时保持「自动探测」，它会依次尝试并对同一文件去重。
- 顶部语言下拉同时切换界面语言与货币，共 12 种，选择会保存在本机。
- 「导出 JSON」/「导出 SVG」生成脱敏汇总报告，只含请求数、费用、token、缓存与按模型/日期汇总，不含项目名、本机路径或会话 ID。

## 六、隐私

- 扫描全程在本地完成，**不联网、不上传**。
- 唯一会联网的功能是 CLI 的 `costscope update-prices`（手动更新价格表），桌面端不会触发。
- 桌面端只读取日志目录，不写入、不修改原始日志。

## 七、已知限制

- **未签名、未公证**：每次新版本都需按第三节重新放行。
- **无自动更新**：新版本需手动下载替换。
- **仅 arm64**：Intel Mac 需另行构建。
- **费用为估算**：基于内置或本地价格表计算，汇率是固定离线参考值，不等于服务商账单。
- **Codex `.zst` 归档**：需要系统已安装 `zstd`，否则归档不计入统计，界面会明确提示。
- 界面窗口较宽时右侧留白偏多，属当前版本排版限制。

## 八、卸载

把 `Costscope.app` 移到废纸篓即可。残留配置仅两处，可按需删除：

```bash
rm -rf ~/Library/Application\ Support/costscope   # 窗口与语言偏好（注意是小写）
rm -f  ~/.costscope/prices.json                   # 自定义价格表（若使用过）
```

## 九、反馈

遇到问题请附上：macOS 版本、芯片型号（Apple Silicon / Intel）、操作步骤、界面提示文字。日志内容请勿直接发送，如需排查请先导出脱敏报告。

---

## English quick start

1. Open the `.dmg`, drag `Costscope` into the `Applications` folder shown next to it, then eject the disk image.
2. **Do not double-click first.** Right-click the app → **Open** → **Open** again in the dialog.
3. If macOS says the app is damaged, run:
   ```bash
   xattr -dr com.apple.quarantine /Applications/Costscope.app
   ```
4. Verify the download:
   ```bash
   shasum -a 256 ~/Downloads/Costscope-0.1.0-arm64.dmg
   ```
   Expected: `2bfc8d374f11fbe3e4b95eacaf0675d832814a562bfad4293a02753674c730a5`

Requires macOS 13+ on Apple Silicon. Scanning is fully local; nothing is uploaded. Costs are estimates based on local logs and fixed offline FX rates.
