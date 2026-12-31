# 《锈海快线》收录评审

**已确认**　首页 A，左侧《锈海快线》，右侧《水庭》。网站内使用通用全屏。独立版继续自带全屏，不要求游戏会话改动。

**已确认并接入私有站**　[首页](home-1440.jpg)和[窄屏暗色版](home-375.jpg)使用游戏的 [sunset.webp](../../../src/arcade/switchyard/bridge/sunset.webp)。[双游戏厅](hall-1440.jpg)和[手机游戏厅](hall-375.jpg)并列或上下排列两件作品，用[跳跃实机帧](../switchyard/bridge/flyby-keys.png)和原有出钩画面。分区仍为三个，「随便逛逛」在四件作品间等概率选择。

**历史评审**　独立目录 `/arcade-review/`，游戏厅 `#/arcade`，试玩 `#/arcade/rust-sea`。沿用同站 V89 完整开局 `../rust-sea-bridge/?route=stage`，不新建游戏副本。此相对路径以评审目录为准，接入时须按站点基址生成，并复核独立导出、分享链接、旧地址和正式版构建。评审批次没有改动常规网站、游戏本体或分发包。

**全屏**　[普通页面](title-375.jpg)的 iframe 通过 Permissions Policy 关闭子页面的原生全屏权限，游戏依据已有的 fullscreenEnabled 检查隐藏内置按钮。外层沿用 WorkScreen，保留页面全屏、返回、[手动横屏与换边](turn-375.jpg)。竖屏给触控区留空间，[宽屏手机](full-844.jpg)给两侧让出按钮位置。切换时保持已聚焦的游戏框，避免游戏因窗口失焦暂停。没有修改游戏的切后台暂停行为。需要安卓微信和 iPhone 实机确认旋转和按键，尤其是部分 WebView 对 iframe 权限的支持。

## 私有站常规入口

首页 `/`、童年游戏厅 `/#/arcade`、游戏 `/#/arcade/rust-sea`。常规网站通过相对地址 `./rust-sea-bridge/?route=stage` 进入现有的单人八关，网站和游戏分别维护。私有站游戏更新将直接反映在常规游戏厅和评审入口。站内全屏、手动旋转和换边由 WorkScreen 负责。常规版本按[工作室构建和测试](../../studio.md#私有开发站)操作，无需应用历史补丁。

## 历史评审离线复核

以 studio-paper 的 d58c5c6 为评审基线，Node.js 24。在含本目录的独立检出中执行，勿在其他会话的工作区直接应用。按[字库流程](../studio-entry/README.md)从 Noto Sans SC 2.004 字重 900 派生，增加「锈海快」，原 186 个字符均保留。[许可](../../../src/studio/art/OFL.txt)。

```sh
git apply docs/design/studio-rust/review.patch
cp docs/design/studio-rust/heading.woff2 src/studio/art/heading.woff2
npm run build:studio
node scripts/build-switchyard-bridge.mjs
node docs/design/studio-rust/check.mjs --review
```

沿用仓库离线检查方式，参数可指定独立试玩构建目录（末尾加斜杠），环境变量 PROOF 可指定截图目录。检查首页、游戏厅、资源按需加载、触屏与键盘操作、来回切换全屏、返回、另一款游戏和独立入口。本轮覆盖 1440×900、1024×768、844×390、390×844、375×812、320×568 的 Chromium 桌面和触屏模拟。云端 Sites 预览中继启动超时，未经过在线浏览器与手机真机复核。
