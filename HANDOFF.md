# LuckyWebLab · 新会话先读

**请在 `LuckyGhostStudio/LuckyWebLab` 的 `studio-paper` 分支继续。** 先看本文和[当前游戏决定](docs/arcade-plans.md)。这里记录秦线线已经作出的选择与真实进度。后续用户的新决定优先。改动范围有变化时同步更新这里，历史探索稿只供追溯。

## 现在停在哪里

当前重点是童年游戏厅首作 **《退潮以后》**。秦线线已确认[六张界面图](docs/design/README.md)，无需再选稿。已按[原 E](docs/design/origins/Taojin-E.png)和定稿做成可玩的开场、操作、暂停、过关、失败和小卖部。站内版保留工作室页头和返回入口，独立版只带作品。两版使用同一套八关、输入、计时、音效和购买逻辑。

## 云端会话的第一件事

**先交付可点击的工作室 HTML，等秦线线试玩后再改游戏。** 上次已完成开发和自动化验证，但本地 Windows 沙箱登录失败（1385），未能将网页单文件交付到会话。切换云端后直接从源码生成，无需继续排查上一台机器，也无需依赖旧压缩包。

1. 检查工作区和远端，保留未提交改动。云端可能默认检出 `main`，先取回并切换到最新 `origin/studio-paper` 对应的开发分支。不要把分支重置到历史提交。
2. 用 Node.js 24，在仓库根目录运行 `npm ci` 和 `npm run offline:studio`。确认生成的 `offline/LuckyWebLab-Studio.html` 能打开，进入童年游戏厅 → 退潮以后，检查开场、出钩、暂停和返回。站内游戏路由为 `#/arcade/low-tide`。
3. 将实际生成的 **LuckyWebLab-Studio.html** 作为当前会话可点击的文件交付，秦线线自行点击在 Codex 右侧预览。不要给 ZIP、Actions 页面、源代码入口或外部预览网址，不用启动预览服务、自动打开页面或部署。若明确要求独立游戏，可用 `npm run offline:tide` 生成 `offline/LowTide.html` 并直接交付。

### 已验证与待试玩

[实现提交 bb8a2d1](https://github.com/LuckyGhostStudio/LuckyWebLab/commit/bb8a2d1f7da853e2824ec81cd4ed26aa016f215a) 的[验证记录](https://github.com/LuckyGhostStudio/LuckyWebLab/actions/runs/50268063863)显示构建、104 项 Playwright 测试和 12 件独立作品断网检查均通过。工作室和独立游戏均在断网 Chromium 中直接从磁盘打开过。已覆盖桌面、手机模拟视口和八关回放，真机触摸和秦线线的试玩反馈仍待确认。

试玩时先看木牌、钩尖、倒计时、触屏按钮和选购反馈，特别关注手机小屏。关卡难度、近处矿物、价格和收益本轮都未改。不要按概念图里的物品位置或数字改规则。保留[历史试玩观察](docs/arcade-plans.md)供讨论。

## 项目约定

1. **网站只负责承载。所有游戏、工具、实验和壁纸都必须能脱离网站独立运行。** 同一作品共用一份逻辑。站点负责找到作品、返回、导航及分发。作品负责自己的输入、界面、资源、状态、暂停与重开。站点路由、统计、页头、站点存储与下载服务都不能成为使用前提。站内操作不能挡住站点导航。详见[独立交付与验收](docs/standalone.md)。
2. **初版只做熟悉的限时摆钩玩法。** 参照经典《黄金矿工》的常见操作与经济规则，采用原 E 世界和原创实现。商品按实有余额买，够钱就能买，允许花完。禁止恢复最低余额、限制购买组合、下关名称或目标预告、消费建议、空钩引导等。玩家已经明确否决这些设计。不要自行加任务、剧情、潮汐、成长、教学弹窗或其他新玩法。原作版本史与授权是独立的研究线，未接入其程序或素材。
3. **只做开发预览，暂不上线。** 有价值的决定、原图和源码放 GitHub 的 `studio-paper`。不合并到 `main`，不更新 `gh-pages`，不更换任何账号头像。分支曾公开可读，切换私有仓库由秦线线决定。开发分支推送与公开站发布分开，Cloudflare 可能自动构建分支预览。
4. 用中文工作。秦线线喜欢真实试玩、竞品证据和可见的对比。重视操作后的明确反馈与自主重试，画风和技术按作品选择。每轮结束给一个具体的后续建议。没有定案的想法标清楚，不直接加进产品。

## 网站与品牌

- 公开作者名 **秦线线**，工作室 LuckyGhostStudio，站名 LuckyWebLab。关于页用「你好，这里是秦线线的创意网页实验室 LuckyWebLab。」网站标志已定为猫耳幽灵 **L3 纸团的 P6**，去皇冠，保留两针红线、毛边和不对称眼神。关于页点击纸团会躲进纸箱。保留 P0–P6、L1、L2 与纸团表情包想法，不统一各角色的画法。
- [社交头像](brand/avatars/README.md)仅入选 G2 敲代码、X1 歪头、X2 探个头。等网站下一件作品上线后再考虑各平台换头像。公众号方案暂缓，平台分配未确定。
- [新版工作室](docs/studio.md)四区为童年游戏厅、动态壁纸馆、创意实验室、奇妙工具箱。游戏厅含经典新作、课间十分钟、时光收藏馆。优先做高品质原创及重制，少量精力查原版授权。F《鼹鼠失物所》和 G《发条金矿》各自独立储备，未排期。H 仅存档。初期六个作品已下架，保留可运行版本。
- 已经在 X 分享的是《水庭》。[GitHub Pages](https://luckyghoststudio.github.io/LuckyWebLab/) 和 [Cloudflare Pages](https://luckyweblab.pages.dev/) 的正式入口只展示壁纸馆。目标是国内外都能访问，暂不买服务器。大陆网络表现仍需实地复测。保留 X 旧链接直达鱼池。Umami 仅在指定 GitHub Pages 正式地址、用户选择开启且符合隐私设置时生效，无首页弹窗。不要把样本当成全部访客。
- 《水庭》主下载为未签名的 Windows x64 独立版 1.0.2，保留 ZIP 和 Lively 1.1.1。接电默认上限 60 FPS。初次桌面右键偶有延迟、启动时短暂池水底色及低下载信誉提醒仍需留意。暂缓 Microsoft Store、壁纸管理器和其他壁纸。

## 接手与验证

用 Node.js 24，先看 `git status -sb` 和当前分支。安装依赖用 `npm ci`。若会话只取到 main，先取回远端 studio-paper 分支，保留已有本地改动。新版入口为 `npm run dev` 下的 `/studio.html`，独立游戏为 `/tide.html`。正式构建 `npm run build` 只包含壁纸馆。

| 需要什么 | 从哪里开始 |
| --- | --- |
| 可运行版本、构建和发布差异 | [README](README.md) · [栏目与试玩操作](docs/studio.md) · [独立交付](docs/standalone.md) |
| 当前范围、玩家原话要点、没有解决的问题 | [童年游戏厅](docs/arcade-plans.md) · [游戏源码](src/arcade/low-tide/) · [测试](tests/tide.spec.ts) |
| 图、选型原因、以后要做的内容 | [图稿目录](docs/design/README.md) · [角色和游戏画风](docs/design-notes.md) · [品牌母版](brand/README.md) · [产品和调研](docs/product-notes.md) |
| 水庭、锦鲤原型、发布和访问数据 | [发行待办](docs/wallpaper-ideas.md) · [Windows](windows/README.md) · [统计口径](docs/koi-analytics.md) · [早期锦鲤实验](prototypes/README.md) |

验证用 `npm run build`、`npm test`、`npm run test:works`。可分享的本地预览由 `npm run offline:studio` 及 `npm run offline:tide` 生成。构建产物可重新导出，无需依赖旧会话里的临时下载链接。
