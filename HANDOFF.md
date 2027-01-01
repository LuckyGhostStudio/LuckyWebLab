# LuckyWebLab · 新会话先读

**请在 `LuckyGhostStudio/LuckyWebLab` 的 `studio-paper` 分支继续。** 先读 [AGENTS.md](AGENTS.md) 和本文，再按分工接手。后续用户的新决定优先，历史探索稿只供追溯。

## 会话分工

| 会话 | 负责范围 | 从哪里继续 |
| --- | --- | --- |
| 网站会话（新会话） | LuckyWebLab 整体内容、品牌、页面设计开发、栏目、作品展示与分发、站内导航和适配 | [网站交接单](docs/studio-handoff.md)。已接入 A 纸团与风及分区图标。第五阶段已复核。已接入[通用全屏 A 夜幕](docs/design/studio-fullscreen/README.md)，手动横屏已通过试玩并更新到正式站 |
| 《一刀两半》作品会话 | 从可观测宇宙向小尺度深入。先独立开发、验证和交付作品，完成后交回网站会话接入 | [专项交接单](docs/scale-cut-handoff.md) · [新会话提示词](docs/scale-cut-prompt.md) · [分镜](docs/design/scale-cut/journey.jpg) |
| 童年游戏厅第二作 | 已选初代《魂斗罗》为参考。作品会话独立开发，完成后由网站会话接入 | [专项交接单](docs/contra-handoff.md) · [新会话提示词](docs/contra-prompt.md) |
| 社交平台发布 | 实机视频、字幕、封面、各渠道发布准备和反馈 | [社交发布交接](docs/social-handoff.md)。旧版 47 秒演示未发布。以最新实机为准，不改游戏或部署网站，实际发帖另行确认 |
| 《退潮以后》会话（原会话） | 游戏本体、画面、音效、手感、关卡、独立版本和后续内容 | [游戏决定](docs/arcade-plans.md)和[游戏源码](src/arcade/low-tide/)。[三阶段路线](docs/low-tide-roadmap.md)第二阶段。V11 已接入[重玩路线](docs/design/low-tide/layouts/README.md)。[V16 第二天后四关和月夜收工](docs/design/low-tide/moon/README.md)已接入。[V17 两章体验评审](docs/low-tide-v17.md)已完成。[V18 场景式开场](docs/design/low-tide/arrival/README.md)已认可。V19 固定尺寸钩爪已试玩。[V19.1 出钩张开，触物咬合](docs/design/low-tide/claw/README.md)已认可。[V20 首发前体验复核](docs/low-tide-v20.md)已修暂停连点和窄屏布局。[V21.2 按天自动续玩](docs/low-tide-v21.md)已试玩认可。[V22 首发前评审](docs/low-tide-v22.md)已完成，建议保持当前内容，待初玩观察和横向分享图复核。V12 留稿，每次交付列开发路线 |

按游戏框分工。框外的入口、封面、导航和容器归网站，框内的输入、弹窗、状态和呈现归游戏。发现跨界问题时记录复现路径、期望和实际表现，交给对应会话。共用[创作与评审流程](docs/creative-workflow.md)。各自维护专项文档，只有分工、跨项目决定或实际部署状态变化时才改这份总交接。

多个会话共用一个开发分支和一个私有站。见[并行开发与私有试玩](docs/studio.md#并行开发与私有试玩)。开始、推送前和更新私有站前都核对远端。只提交自己的文件，保留另一会话和本地未提交的工作。若另一边已有新提交，先在包含双方改动的版本上重新验证和构建，避免用旧包覆盖新站。不要强推。部署后记录对应源码提交和 Sites 版本。仅整理文档无需重新部署。

## 现在停在哪里

**GitHub Pages 主站已发布手动横屏**，功能源码 `4c396b9`，正式提交 `cc01f62`，上一版 `65a1e62`。[工作室首页](https://luckyghoststudio.github.io/LuckyWebLab/) · [《退潮以后》直接试玩](https://luckyghoststudio.github.io/LuckyWebLab/low-tide.html) · [《水庭》](https://luckyghoststudio.github.io/LuckyWebLab/koi.html)。见[发布核对和回退](docs/studio-migration.md#主站更新与回退)。Cloudflare 和 `main` 保持原样。公众号「阅读原文」链接可沿用。本次授权已执行完毕，后续正式更新仍需单独确认。

**私有开发站已更新至 Sites 第 97 版**，功能提交 `55f00f2`，私有站源码 `98e07cb`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade/rust-sea)调整[战斗音乐与射击声](docs/design/switchyard/bridge/README.md#v97-战斗混音)，保留声音设置。仅更新游戏入口页和脚本，其余作品和仅所有者访问设置不变。同版单文件 `RustSea-V97.html`，公开站未变。

**Sites 第 96 版**，功能提交 `f005f0d`，私有站源码 `f3a273b`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade/rust-sea)新增[整局统计和本机最佳战绩](docs/design/switchyard/plan/README.md#v96-整局战绩)，经典和轻松分别保存。仅更新游戏目录，保留其余作品和仅所有者访问设置。交付 `RustSea-V96.html`，公开站未变。

**Sites 第 95 版**，功能提交 `2e9d43e`，私有站源码 `78716d1`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade/rust-sea)采用[整局续关规则](docs/design/switchyard/plan/README.md#v95-整局续关)。八颗心耗尽后，经典整局允许续关两次，每次三颗心，轻松不限次，每次四颗心。难度仅标题可选，返回标题需确认。仅更新游戏目录，保留其余作品和仅所有者访问设置。同版单文件 `RustSea-V95.html`。公开站未变。

**Sites 第 94 版**，功能提交 `1373090`，私有站源码 `e957b42`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade/rust-sea)的[声音设置](docs/design/switchyard/bridge/README.md#v94-音量滑块)改为可拖动滑块和加减按钮。已导出 `RustSea-V94.html`。只替换 `dist/rust-sea-bridge/` 内的入口、脚本和样式。私有站仅限本人，公开站未变。

**Sites 第 93 版**，功能提交 `aeaa698`，私有站源码 `0747abd`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade/rust-sea)加入原创标题曲《落日发车》和[声音设置](docs/design/switchyard/bridge/README.md#v93-标题曲与声音设置)。已导出 `RustSea-V93.html`。仅更新 `dist/rust-sea-bridge/`，保留工作室首页、其他作品和评审页。私有站仅限本人，未更新公开站。

**Sites 第 92 版**，功能提交 `2008468`，私有站源码 `ac09d85`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade/rust-sea)改为从《拆船滩》开始的单人八关。游戏标题与旧链接均无法跳关。结算继续下一关，暂停或失败可重试本关，通关后可以从头再玩。已同步导出 `RustSea-V92.html`。详见[游戏交接](docs/contra-handoff.md)。本轮只替换 `dist/rust-sea-bridge/` 内的入口、脚本和样式，保留网站首页、评审页及其他作品。私有站仍仅所有者访问，未更新公开站。

**Sites 第 91 版**，功能提交 `e5c3d50`，私有站源码 `934ac59`。秦线线确认第 90 版评审后，[常规首页](https://luckyweblab-dev.peachybaron512.chatgpt.site/)主打《锈海快线》和《水庭》。[童年游戏厅](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade)收录[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade/rust-sea)和[《退潮以后》](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade/low-tide)。站内全屏、手动横屏和换边由网站维护。新入口和评审页共用 `/rust-sea-bridge/?route=stage`。游戏仍为 V89，独立入口和 HTML 版本均未变。更新时保留其他会话目录与评审页，见[构建和复核](docs/studio.md#私有开发站)。

本轮只更新私有站首页和五个资源文件。桌面浅色和手机暗色首页、游戏厅截图与选稿一致。六种尺寸全屏与焦点检查、主题和站内路线通过。52 项相关测试首次通过 47 项，修正暗色预期及日历测试定位后单独复跑 5 项通过，含一次未再复现的出钩等待超时。Sites 返回成功，访问名单仅所有者，匿名抽查首页、脚本、游戏和评审入口均为 401。未在登录态真机复核。公开站与备用站未变。

**Sites 第 90 版**，网站[收录评审](docs/design/studio-rust/README.md)为 `9b74db7`，私有站源码 `76a5126`。仅新增 `dist/arcade-review/`，后续部署请保留。[首页 A](https://luckyweblab-dev.peachybaron512.chatgpt.site/arcade-review/) · [双游戏厅](https://luckyweblab-dev.peachybaron512.chatgpt.site/arcade-review/#/arcade) · [站内全屏试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/arcade-review/#/arcade/rust-sea)。秦线线已选首页 A 和站内通用全屏，网站会话负责，待评审通过再接入常规网站。引用原 V89 游戏目录，不改游戏、独立入口或单文件版本。六种尺寸离线检查通过。Sites 发布成功，仅本人访问，根路径和评审路径匿名请求均为 401，尚待真机确认。正式站未变。

**Sites 第 89 版**，对应 `studio-paper` 的 `a9d4ce9`，私有站源码 `5bfc728`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)轻松模式复活后闪烁 1.5 秒，再以淡青色轮廓显示余下 1.5 秒保护。经典保持不变。255 项逻辑测试通过，网页及 `RustSea-V89.html` 已逐帧检查四个场景，模拟触屏跑通轻松八关。仅替换 `dist/rust-sea-bridge/` 下的入口和脚本。前两次回读有旧入口，首次新脚本 404，随后 85 个文件和 17 条路线均与构建一致。匿名抽查返回 401。保持仅本人访问，公开站未变。见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 88 版**，对应 `studio-paper` 的 `7bc8187`，私有站源码 `29cf477`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)轻松模式每关有三个补给点，剩余一至三颗心时下个有效投放点必出。246 项逻辑测试通过。网页和 `RustSea-V88.html` 在断网 Chromium 中通过模拟触屏八关回放，键盘实测第二关三颗心恢复至四颗。仅更换 `dist/rust-sea-bridge/` 下的入口和脚本。首次回读有旧入口及新脚本 404，复查 85 个文件和 17 条路线均与构建一致，匿名抽查返回 401。保持仅本人访问，公开站未变。见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 87 版**，对应 `studio-paper` 的 `d5f34d7`，私有站源码 `5b6f72d`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)轻松模式增加红心补给箱，每关最多一箱，整局最多补四颗心。236 项逻辑测试通过。网页版和 `RustSea-V87.html` 均在断网 Chromium 模拟触屏通关轻松，经典键盘回放也已通关。只更新 `dist/rust-sea-bridge/`，回读 85 个文件和 17 条路线均与构建一致，匿名抽查返回 401，保持仅本人访问。公开站未变。见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 86 版**，对应 `studio-paper` 的 `f65fce3`，私有站源码 `b02111b`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)手机默认轻松，电脑默认经典，标题页和暂停菜单可切换，难度和射击方式独立保存。210 项逻辑测试通过。网页版键盘通关经典，网页版和 `RustSea-V86.html` 均断网模拟触屏通关轻松。仅更换 `dist/rust-sea-bridge/` 内的入口、脚本和样式。回读 85 个文件和 17 条路线均与构建一致，匿名抽查均返回 401。仍仅本人可访问，公开站未变。下一步真机复核第六关屋顶、第七关拉缆和第四关蒸汽，见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 85 版**，对应 `studio-paper` 的 `8f7e252`，私有站源码 `4d0e38d`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)手机标题页和暂停菜单可选自动射击或手动射击。准星和腾空人形分别对应射击、跳跃。保留原设置、摇杆和键盘。197 项逻辑测试通过，网页和 `RustSea-V85.html` 均已断网模拟触控复测。首次回读有旧入口和脚本 404，随后两次核对 85 个文件与 17 个路线入口均与构建一致，匿名抽查均为 401。只更新 `dist/rust-sea-bridge/`，仍仅本人可访问，公开站未变。详见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 84 版**，对应 `studio-paper` 的 `a995712`，私有站源码 `734bf53`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)重做手机摇杆，支持外圈起按和滑入，趴下更稳，金色箭头显示识别方向。保留键盘、固定跑速和关卡难度。197 项逻辑测试通过，网页和 `RustSea-V84.html` 各用模拟触控和键盘跑通八关。部署后首次回读有一处脚本 404、两处入口内容不一致。复查 85 个文件与 17 个路线入口全部一致，匿名抽查均为 401。仅本人可访问，公开站未变。详见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 82、83 版**更新了另一款游戏的 `dist/fox-run/`。第 84 版从第 83 版私有站源码 `bdd253a` 继续，仅替换 `dist/rust-sea-bridge/`，保留其他作品。

**Sites 第 81 版**，对应 `studio-paper` 的 `bde8569`，私有站源码 `b9466cb`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)触屏默认自动射击，可在暂停菜单切换，放宽水平推杆和跳跃时机。键盘和关卡难度不变。193 项测试通过，网页和 `RustSea-V81.html` 各用模拟触控和键盘连跑八关。首次回读有一处旧入口和一处样式 404，复查 82 个文件与 17 个路线入口全部一致。匿名抽查均为 401，仍仅本人可访问。详见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 80 版**，对应 `studio-paper` 的 `86efa55`，私有站源码 `5e7d798`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)恢复一排像素心，八命规则保留。187 项测试通过，网页和 `RustSea-V80.html` 均已断网验证八关接续、逐颗扣命和重试。发布初期部分入口仍返回旧版，复查 82 个文件与 17 个带路线的入口全部一致。匿名访问抽查均为 401，仅本人可见。详见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 79 版**，对应 `studio-paper` 的 `a7494b7`，私有站源码 `47fde96`。[《锈海快线》八命试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)已调整第二关节奏、第三关火球命中和第六关屋顶容错。187 项测试通过，网页和 `RustSea-V79.html` 各连跑两次八关，分别剩八命和六命。首次回读有旧页面和新资源 404，复查 82 个文件与 17 个带路线的入口全部一致，匿名访问抽查均为 401。仍仅本人可见。详见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 78 版**，对应 `studio-paper` 的 `cdc3d9e`，私有站源码 `23b2aa2`。《锈海快线》已接通第八关[领航室](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=pilot)、[转向舵轮练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=helm)和外海尾声。185 项测试通过，网页及 `RustSea-V78.html` 已断网验证。首次回读时部分资源仍在同步，复查 82 个文件及 17 个查询入口均与构建一致。匿名访问首页、八关、八个练习、脚本、样式和三首新曲均返回 401。仅本人可见，其他作品和公开站未变。[游戏交接单](docs/contra-handoff.md)

**Sites 第 77 版**，对应 `studio-paper` 的 `f406e2f`，私有站源码 `6a24b8f`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=anchor)修复四关横版及第三关上卷时的屏外受击，保留屏内远射与原有还击节奏。177 项测试通过，网页及 `RustSea-V77.html` 已断网验证。首次回读游戏根入口和封轨机练习尚未同步，复查 79 个文件及 15 个查询入口均与构建一致。匿名访问首页、七关、七个练习、脚本、样式和抽查音乐均返回 401。仅本人可见，其他作品与公开站未变。[游戏交接单](docs/contra-handoff.md)

**Sites 第 76 版**，对应 `studio-paper` 的 `7297c0e`，私有站源码 `d04fc8c`。第七关[《走锚甲板》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=anchor)和[双卷扬机练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=drums)已开放。第六关结算接续，支持运锚车、钢缆、悬闸和双卷扬机。170 项模拟测试通过，网页与 `RustSea-V76.html` 已断网验证。授权回读 79 个文件和 15 个查询入口均与构建一致，匿名访问首页、七关、七个练习、脚本、样式和两首新曲均返回 401。仅本人可见，其他作品和公开站未变。[游戏交接单](docs/contra-handoff.md)

**Sites 第 75 版**，对应 `studio-paper` 的 `380a0e6`，私有站源码 `2c57d9e`。第四关[《锅炉腹地》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=boiler)的三枚锁扣需要全部击破，漏打可补射。损坏一侧立即停火并清除该炮口的飞弹。161 项模拟测试通过，网页与 `RustSea-V75.html` 已断网验证。首次回读时新页面和脚本尚未同步，复核 77 个文件和 13 个查询入口均与构建一致。匿名访问首页、六关、六个练习、新脚本、样式和抽查音乐均返回 401。仅本人可见，其他作品和公开站未变。[游戏交接单](docs/contra-handoff.md)

**Sites 第 74 版**，对应 `studio-paper` 的 `29915c7`，私有站源码 `43c73b3`。[《锈海快线》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)的关序改为拆船滩、盐雾车站、排水井、锅炉腹地、悬轨桥、沉箱街。选关和结算显示关名，关内内容不变。156 项模拟测试通过，网页与 `RustSea-V74.html` 已断网验证。初次回读双泵轮入口仍为旧版，复查 77 个文件及 13 个查询入口均与构建一致。匿名访问首页、六关、六个练习和新脚本样式均返回 401。仅本人可见，其他作品和公开站未变。[游戏交接单](docs/contra-handoff.md)

**Sites 第 73 版**，对应 `studio-paper` 的 `a508d04`，私有站源码 `eee47ea`。[《锅炉腹地》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=boiler)调整四次过闸，保持连续开火，中段可以打断轧机锁扣开路。前五关与炉门战斗配置未变。156 项模拟测试通过，网页与 `RustSea-V73.html` 已断网验证。授权回读 77 个文件及 13 个查询入口均与构建一致。匿名访问首页、第四至六关及其练习与新脚本均返回 401。仅本人可见，其他作品和公开站未变。[游戏交接单](docs/contra-handoff.md)

**Sites 第 72 版**，对应 `studio-paper` 的 `9dbcb61`，私有站源码 `791993a`。第五关已认可。第六关[《锅炉腹地》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=boiler)首版加入移动煤斗、输煤带跳射和[炉门练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=furnace)。152 项模拟测试通过，网页与 `RustSea-V72.html` 已断网验证。刚发布时部分入口和资源尚未同步，随后连续两轮授权回读 77 个文件及 13 个查询入口均与构建一致。匿名访问首页、第四至六关及其练习、新脚本和两首新曲均返回 401。仅本人可见，其他作品和公开站未变。[游戏交接单](docs/contra-handoff.md)

**Sites 第 71 版**，对应 `studio-paper` 的 `352ca84`，私有站源码 `9ce8e67`。[《排水井》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=shaft)调整镜头起停，加入专属音乐和[双泵轮练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=pump)，可以打黄阀停喷或回击蓄水球。143 项模拟测试通过，网页与 `RustSea-V71.html` 已断网验证。发布后最初部分入口和音频未同步，随后连续两轮授权回读 75 个文件及 11 个查询入口均与构建一致。匿名访问首页、第四第五关及其练习、新脚本和井口曲均返回 401。仅本人可见，公开站未变。[游戏交接单](docs/contra-handoff.md)

**Sites 第 70 版**，对应 `studio-paper` 的 `12470ae`，私有站源码 `7303a63`。第四关已获认可。第五关[《排水井》首版](docs/design/switchyard/shaft/README.md)可从第四关结算进入或[直接试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=shaft)。138 项模拟测试通过，网页和 `RustSea-V70.html` 已在断网 Chromium 中验证。授权回读 73 个文件和十个查询入口与构建一致。匿名访问首页、第四关、进水阀练习、第五关和新脚本均返回 401。仅本人可见，正式站未变。详见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 69 版**，对应 `studio-paper` 的 `5668f98`，私有站源码 `b462682`。第四关[沉箱街](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=street)新增两次可打断水攻、[进水阀练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=valve)、专属音乐和水声。前三关玩法保持原样。130 项逻辑测试通过，网页和单文件均已断网复核。授权回读 73 个文件和九个查询入口与构建一致，匿名访问首页、整关、练习和新脚本均返回 401。仅本人可见，正式站未变。详见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 68 版**，对应 `studio-paper` 的 `059214a`，私有站源码 `ddb1acf`。[第四关《沉箱街》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=street)调整开场和电网附近的交火，加入潜水快速弹、涨潮跳射和高位炮预警。前三关未改。125 项逻辑测试通过，网页与离线单文件均已断网验证。授权回读 70 个文件及八个查询入口均与部署包一致，匿名访问首页、第四关和新脚本均返回 401。仅本人可访问，正式站未变。详见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 67 版**，对应 `studio-paper` 的 `42e5580`，私有站源码 `57dc8e3`。第四关[《沉箱街》首版](docs/design/switchyard/street/README.md)可从第三关继续或[直接试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=street)。120 项逻辑测试通过，网页与离线版均验证键盘屋顶线和模拟横竖屏触控水路。仅本人可访问，正式站未变。单独给朋友试玩的前三关版是 V66，开发从 V67 继续迭代。详见[游戏交接单](docs/contra-handoff.md)。

**Sites 第 66 版**，对应 `studio-paper` 的 `c069c5a`，私有站源码 `4b2fb14`。第三关新增[原创沿途曲、关底曲、风声与机械声](docs/design/switchyard/viaduct/README.md#悬轨桥的声音)，保留第 65 版战斗配置。114 项逻辑测试通过。断网 Chromium 验证车顶与车厢通关、回响、风声、静音、暂停、切曲和练习重试，单文件已验。发布后连续两次授权回读 70 个文件和九个查询入口与构建一致，整关与练习匿名访问均返回 401。正式站未变。手机外放待真机复核。

**Sites 第 65 版**，对应 `studio-paper` 的 `b532b9f`，私有站源码 `f4bd9f0`。第三关加入[两阶段检修车](docs/design/switchyard/viaduct/README.md#登上检修车)和[单练入口](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=crane)。113 项逻辑测试通过。断网 Chromium 键盘走车顶约 68 秒，模拟双指走车厢约 74 秒，脉冲枪单练含登车约 22 秒，均无伤。单文件已验。授权回读 67 个文件和九个查询入口与构建一致，整关及练习匿名检查均返回 401。正式站未变。

**Sites 第 64 版**，对应 `studio-paper` 的 `1adea46`，私有站源码 `f0a2f3a`。第三关[双层货车](docs/design/switchyard/viaduct/README.md#双层货车)新增低梁匍匐、通电导轨和出桥交火，共十一次换车。108 项逻辑测试通过，断网 Chromium 键盘走车顶约 58 秒，模拟双指走车厢约 63 秒，均无伤。单文件已验。授权回读 67 个文件和八个查询入口与构建一致，匿名检查返回 401。正式站未变。手机真机待验。

**Sites 第 63 版**，对应 `studio-paper` 的 `715d857`，私有站源码 `76330fd`。第三关[悬轨桥试跳](docs/design/switchyard/viaduct/README.md)已接第二关结算，单文件标题可直接试玩。103 项逻辑测试通过，断网 Chromium 验证键盘和模拟双指跨车、第二关两线换关和装备继承、单文件入口。授权回读 67 个文件和八个查询入口与构建一致，匿名检查返回 401。正式站未变。手机真机待验。

**Sites 第 62 版**，对应 `studio-paper` 的 `5aeeb95`，私有站源码 `1fbaa2a`。第二关加入[分区远景、原创配乐和机械声](docs/design/switchyard/station/README.md#沿线景色和声音)，保留第 61 版战斗配置。97 项逻辑测试通过，断网 Chromium 检查键盘左线、模拟双指右线、静音与切曲、关底练习和单文件换关。授权回读 67 个文件、七个查询入口与构建一致，匿名检查返回 401。正式站未变。手机真机待验。

**Sites 第 61 版**，对应 `studio-paper` 的 `8e1c30d`，私有站源码 `49f962d`。第二关加入[封轨机](docs/design/switchyard/station/README.md#封轨机)和[关底练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=interlock)。97 项逻辑测试通过，键盘左线和模拟双指右线无伤，单文件断网复核第一关、换关、重试及练习入口。授权回读 65 个文件、七个查询入口与构建一致，匿名检查返回 401。正式站未变。待复核关底节奏和手机真机体验。

**Sites 第 60 版**，对应 `studio-paper` 的 `752f5ff`，私有站源码 `c4b5e61`。修复[盐雾车站追车战](docs/design/switchyard/station/README.md#追车战与补给)敌人提前消失和到时硬切。93 项逻辑测试通过，浏览器键盘左线和模拟双指右线均无伤，后者接齐五种补给。单文件断网复核第一关通关、换关、重试和第二关直达。授权回读 65 个文件、六个查询入口与构建一致，匿名检查返回 401，正式站未变。手机真机待验，接下来复核过渡并设计第二关关底。

**Sites 第 59 版**，对应 `studio-paper` 的 `a437cd9`，私有站源码 `9c33db8`。新增[盐雾车站两段追车战与补给](docs/design/switchyard/station/README.md#追车战与补给)，离线版标题可直达第二关。88 项逻辑测试通过。键盘近路与模拟双指侧线无伤通关，后者接齐五种补给，耗时 72.6 秒。单文件断网验证第一关通关、换关、重试和直达。真机待验，正式关底留待下一轮。授权回读 65 个文件、六个查询入口与构建一致，匿名检查返回 401，正式站未变。

**Sites 第 58 版**，对应 `studio-paper` 的 `ffe9e45`，私有站源码 `2517724`。两关共用[手机键位试调](docs/design/switchyard/bridge/README.md#手机键位)，右下跳，上方射击，按住射击下滑到跳键可继续开火。暂停可拖动三个按键，横竖屏分别保存。82 项逻辑测试和八种屏幕的模拟触控检查通过，另用双指模拟第一关高台和第二关侧线，均无伤通关。待真机反馈。授权回读 65 个文件与六个查询入口均与构建一致，匿名检查返回 401，正式站未变。

**Sites 第 57 版**，对应 `studio-paper` 的 `27d7f20`，私有站源码 `84b71d1`。新增[第二关《盐雾车站》纵深射击首版](docs/design/switchyard/station/README.md)，从 `/rust-sea-bridge/?route=station` 试玩或在完整第一关结算后带生命和武器登车。82 项逻辑测试通过。断网键盘左线和模拟触控右线均无伤通关，单文件验证第一关通关后换关和重试。先评审横移、距离和跳缆时机，再决定时长和关底调整。音乐暂沿用第一关，手机真机待测。授权回读 65 个文件和六个查询入口均与构建一致，匿名检查返回 401，保留其他试玩，正式站未变。

**Sites 第 56 版**，对应 `studio-paper` 的 `85af88e`，私有站源码 `23c9de7`。仅修正[拆船滩结算数字](docs/design/switchyard/bridge/README.md#开场与离港结算)。单文件断网通关，网页和单文件核对失败页，确认三项数据均使用内嵌粗等宽字。76 项逻辑测试通过。授权回读 64 个文件与五个查询入口均与构建一致，匿名访问受限，保留所有试玩目录。正式站未变。

**Sites 第 55 版**，对应 `studio-paper` 的 `f70dbed`。仅更新[拆船滩开场与离港结算](docs/design/switchyard/bridge/README.md#开场与离港结算)。保持 A、难度、复活与通关时序。下一步复核手机真机，再试第二关《盐雾车站》。授权回读 64 个文件和五个查询入口与构建一致。仅本人可见，公开站未变。保留所有试玩目录，含 `/scale-cut/universe/` 和 `/rust-sea-bridge/looks/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 54 版**，对应 `studio-paper` 的 `a177a6a`。仅更新[拆船滩第一关声音](docs/design/switchyard/bridge/README.md#第一关声音)。保持 A、难度、复活与通关时序。下一步打磨开场与结算，做手机验收。授权回读 63 个文件和五个查询入口与构建一致。仅本人可见，公开站未变。保留所有试玩目录，含 `/scale-cut/universe/` 和 `/rust-sea-bridge/looks/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 53 版**，对应 `studio-paper` 的 `3c8e129`。仅更新[拆船滩环境动画与机房](docs/design/switchyard/bridge/README.md#环境动画与机房)。保留 A、难度和通关时序，下一步做第一关原创声音。授权核对 59 个文件和五个查询入口，均与构建一致。仅本人可见，公开站未变。保留所有试玩目录，含 `/scale-cut/universe/` 和 `/rust-sea-bridge/looks/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 52 版**，对应 `studio-paper` 的 `efcd489`。仅更新[拆船滩分区美术](docs/design/switchyard/bridge/README.md#拆船滩分区美术)，增加可独立构建的[离线单文件](docs/standalone.md#锈海快线)。保留 A、难度与操作，后续做环境动画和机房细节。授权核对 59 个文件和五个查询入口，均与构建一致。仅本人可见，公开站未变。保留所有试玩目录，含 `/scale-cut/universe/` 和 `/rust-sea-bridge/looks/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 51 版**，对应 `studio-paper` 的 `74325ce`。秦线线确认 A，即 480 × 270 的 A1。仅更新[拆船滩的换枪与战斗反馈](docs/design/switchyard/bridge/README.md#换枪与战斗反馈)，保留第 49 版难度与复活、第 50 版无教学文字的设置。后续按 A 做分区场景。授权回读 59 个文件和五个查询入口均与构建一致，仅本人可见，公开站未变。保留各试玩目录，含 `/scale-cut/universe/` 和 `/rust-sea-bridge/looks/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 50 版**，对应 `studio-paper` 的 `15958ff`。仅更新[拆船滩](docs/design/switchyard/bridge/README.md)，保留第 49 版难度，移除战斗中的指导文字，增强敌弹辨识。[三版实机对照](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/looks/)新增细像素和纵深试验，默认仍用 A1。59 个文件和五条查询路线均通过授权回读，仅本人可见，公开站未变。请保留所有试玩目录，含 `/scale-cut/universe/` 和 `/rust-sea-bridge/looks/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 49 版**，对应 `studio-paper` 的 `bcfd77c`。只更新[碎港机双炮与近身轰击](docs/design/switchyard/bridge/README.md#关底战碎港机)。完整第一关和关底练习共用新节奏，沿途配置、各处耐久和武器不变。授权回读 49 个文件与三个查询入口均与构建一致，匿名访问各入口及新脚本均为 401。仅本人可见，公开站未变。保留所有试玩目录，含 `/scale-cut/universe/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 48 版**，对应 `studio-paper` 的 `7142cb2`。仅更新[《锈海快线》碎港机战斗](docs/design/switchyard/bridge/README.md#关底战碎港机)。`/rust-sea-bridge/?route=stage` 保留第 47 版沿途配置，`/rust-sea-bridge/?route=boss` 新增关底练习。授权回读 49 个文件和三条查询路线均与构建一致，仅所有者可访问。工作室、两个《一刀两半》入口及公开站未变。请保留整个试玩目录，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 47 版**，对应 `studio-paper` 的 `3b61849`。仅更新[《锈海快线》第一关守卫与火力](docs/design/switchyard/bridge/README.md#守卫与火力)。`/rust-sea-bridge/?route=stage` 的水炮、地面哨兵和巡逻机均已强化。练习入口和绞盘战维持原样。授权回读 49 个文件和完整关入口均与构建一致，仅所有者可访问。工作室、两个《一刀两半》入口及公开站未变。请保留整个试玩目录，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 46 版**，对应 `studio-paper` 的 `0ebbc91`。仅更新[《锈海快线》武器与补给](docs/design/switchyard/bridge/README.md#武器与补给)。`/rust-sea-bridge/?route=stage` 可试五种枪和快速弹，断桥与货台保留旧枪。授权回读 49 个文件和完整关入口均与构建一致，仅所有者可访问。工作室、[《一刀两半》第八轮](docs/design/scale-cut/prototype-08/README.md)两个入口及公开站未变。请保留完整的试玩目录，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 45 版**，对应 `studio-paper` 的 `a0bf7e9`。仅更新[《一刀两半》第八轮试玩](docs/design/scale-cut/prototype-08/README.md)。`/scale-cut/universe/` 从沙粒继续至石英晶格和硅原子，`/scale-cut/` 仍是小岛与沙粒两幕。授权回读 49 个文件与各试玩入口均与部署构建一致，保留拆船滩完整第一关，仅所有者可访问。工作室和公开站未变。请保留完整的试玩目录，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 44 版**，对应 `studio-paper` 的 `85a7eb6`。仅更新[《锈海快线》完整第一关《拆船滩》](docs/design/switchyard/bridge/README.md)。新入口 `/rust-sea-bridge/?route=stage` 可打到击破绞盘、登车结算，断桥和货台入口保留。授权回读 49 个文件和新入口均与构建一致，仅所有者可访问。工作室、[《一刀两半》第七轮试玩](docs/design/scale-cut/prototype-07/README.md)两个入口和公开站未变。请保留完整的试玩目录，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 43 版**，对应 `studio-paper` 的 `52f1de8`。仅更新[《一刀两半》第七轮试玩](docs/design/scale-cut/prototype-07/README.md)。`/scale-cut/universe/` 现在能从宇宙切到沙粒，`/scale-cut/` 保留小岛起步。授权回读 49 个文件和各试玩入口均与部署构建一致，仅所有者可访问。工作室和公开站未变。请保留完整的试玩目录，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 42 版**，对应 `studio-paper` 的 `e9c66d9`。仅更新[《锈海快线》货台试战](docs/design/switchyard/bridge/README.md)，`/rust-sea-bridge/?route=yard` 新增分批冲锋兵、舱门炮和吊轨斜射，原断桥短段入口保留。授权回读 49 个文件和货台入口均与部署构建一致，仅所有者可访问，公开站未变。请保留整个 `/scale-cut/`（含 `universe/`）及其他试玩目录，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 41 版**，对应 `studio-paper` 的 `c4cf95e`。更新[《一刀两半》两段独立试玩](docs/design/scale-cut/prototype-06/README.md)，螺旋星系边缘改为渐隐星尘，宇宙和小岛两段均支持滚轮缩放。第 40 版其余文件不变。授权回读 49 个文件均与部署构建一致，仅所有者可访问，公开站未变。下次请保留 `/scale-cut/`、`/scale-cut/universe/` 和其他试玩，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 40 版**，对应 `studio-paper` 的 `327bc31`。[《一刀两半》第五轮独立试玩](docs/design/scale-cut/prototype-05/README.md)新增 `/scale-cut/universe/` 的可观测宇宙与螺旋星系，原 `/scale-cut/` 保留小岛和沙粒。第 39 版其余文件不变。授权回读 49 个文件均与部署构建一致，仅所有者可访问，公开站未变。请完整保留 `scale-cut/` 子目录和其他试玩，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 39 版**，对应 `studio-paper` 的 `3ae2f40`。仅更新[《锈海快线》拆船滩](docs/design/switchyard/bridge/README.md)。`/rust-sea-bridge/` 修复舷梯炮塔受击，`/rust-sea-bridge/?route=yard` 增加巡轨兵和切缆锯试战，两条入口共用构建。授权回读 48 个文件及加长入口均与验证构建一致，仅所有者可访问，公开站未变。下次请保留 `/rust-sea-bridge/`、`/rust-sea/`、`/scale-cut/`、`/switchyard/` 和 `/switchyard-art/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 38 版**，对应 `studio-paper` 的 `d533de7`。新增[《锈海快线》拆船滩断桥试玩](docs/design/switchyard/bridge/README.md)，`/rust-sea-bridge/` 开放高台与水路两种走法，打到绞盘室外的闸锁。原 44 个文件保持不变。授权回读 48 个文件均与部署构建一致，仅所有者可访问，公开站未变。下次请保留 `/rust-sea-bridge/`、`/rust-sea/`、`/scale-cut/`、`/switchyard/` 和 `/switchyard-art/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 37 版**，对应 `studio-paper` 的 `700dddc`。仅将[《锈海快线》练习场](docs/design/switchyard/trial/README.md)的 `/rust-sea/` 默认画风切到已选的 A1 像素，保留 A2 对照入口。[第一关](docs/design/switchyard/first-stage.md)仍是设计草案。第 36 版其余内容保持不变。回读 44 个文件与验证构建一致，仅所有者可访问，公开站未变。下次更新请保留 `/rust-sea/`、`/scale-cut/`、`/switchyard/` 和 `/switchyard-art/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 36 版**，对应 `studio-paper` 的 `8228e47`。仅更新 `/scale-cut/` 的[《一刀两半》第四轮独立原型](docs/design/scale-cut/prototype-04/README.md)，开放连续切割，加入内陆矿脉、晶砂放大和切割音效。第 35 版其余内容保持不变。回读 44 个文件与验证构建一致，仅所有者可访问，公开站未变。下次更新请保留 `/rust-sea/`、`/scale-cut/`、`/switchyard/` 和 `/switchyard-art/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 35 版**，对应 `studio-paper` 的 `1084be6`。新增[《锈海快线》A1 与 A2 单人试玩](docs/design/switchyard/trial/README.md)，`/rust-sea/` 默认 A2，Q 或右上角按钮原地切换。保留第 34 版全部 38 个文件，授权回读 44 个文件与构建一致，仅所有者可访问，公开站未变。下次更新请保留 `/rust-sea/`、`/scale-cut/`、`/switchyard/` 和 `/switchyard-art/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 34 版**，对应 `studio-paper` 的 `80d2e9c`。仅更新 `/scale-cut/` 的[《一刀两半》第三轮独立原型](docs/design/scale-cut/prototype-03/README.md)，加入微缩地形、晶体沙粒和第二刀。保留第 33 版工作室、`/switchyard/` 和 `/switchyard-art/`。回读 38 个静态文件与验证构建一致，仍仅所有者可访问，公开站未变。

**Sites 第 33 版**，对应 `studio-paper` 的 `c31679b`。新增[童年游戏厅第二作世界与画风初选](docs/design/switchyard/worlds/README.md)，从 `/switchyard-art/` 独立查看三种题材的同步回放。保留第 32 版全部 29 个文件。授权回读 38 个静态文件与构建一致，仍仅所有者可访问，公开站未变。下次更新请保留 `/switchyard-art/`、`/switchyard/` 和 `/scale-cut/`，见[重建命令](docs/studio.md#并行开发与私有试玩)。

**Sites 第 32 版**，对应 `studio-paper` 的 `44a742e`。仅更新 `/scale-cut/` 的[《一刀两半》第二轮独立原型](docs/design/scale-cut/prototype-02/README.md)，可选一半小岛放大海滩上的沙粒。保留第 31 版工作室和 `/switchyard/`。回读的 29 个静态文件均与验证构建一致。仍仅所有者可访问，公开站未变。

**Sites 第 31 版**，对应 `studio-paper` 的 `c024f4e`。新增[童年游戏厅第二作 V1 单人操作试玩](docs/design/switchyard/README.md)，临时名《落日货场》，从 `/switchyard/` 独立进入。第 30 版全部 28 个文件保留，仍仅所有者可访问，未改正式站。下次更新私有站时请同时保留 `/switchyard/` 和 `/scale-cut/`，重建方法见[并行开发与私有试玩](docs/studio.md#并行开发与私有试玩)。

**Sites 第 30 版**对应 `studio-paper` 的 `c4301ce`。新增[《一刀两半》两幕独立原型](docs/design/scale-cut/prototype/README.md)，仅所有者可从 `/scale-cut/` 试玩，尚未接入网站。保留第 29 版全部 27 个文件。正式站未变。

**Sites 第 29 版**，对应 `studio-paper` 的 `dc5e6ba`。工作室接入[暗色主题 D](docs/reviews/studio-night/README.md)，仅调整网站外观。秦线线反馈整体效果可以，保留浅色宽笔触和暗色细金线。私有站仅所有者可访问。回读 Sites 源码版本的 27 个站点文件与已验证构建一致，匿名访问首页、脚本、夜景图均为 401。没有更新正式站。仅在下一次单独授权后发布。

**Sites 第 28 版**，对应 `studio-paper` 的 `4c396b9`。通用全屏新增[手动横屏和换边](docs/design/studio-fullscreen/README.md#手动横屏)，覆盖《退潮以后》和《水庭》。游戏侧仅适配画布尺寸读取与日历滑动坐标。全站 258 项回归、12 件独立作品断网检查通过。补充触屏手势复测，全屏相关用例重复两轮通过。工作室与发布演练构建均通过全屏专项。授权读回 25 个文件与工作室构建逐字节一致，匿名读取首页和脚本均为 401，仅本人可见。秦线线已反馈测试通过。正式站与本版采用相同功能源码，发布时另含分享入口、统计和离线缓存。

**Sites 第 27 版**对应 `studio-paper` 的 `df24201`。游戏 V21.2 已接入[海鸥纸签 B、日历侧签 B](docs/design/low-tide/resume/README.md)和[按天自动续玩](docs/low-tide-v21.md)。从本关开头或关间小卖部恢复，已结账的杂货箱保留结果，重开先确认。30 项相关回归、12 项续玩专项通过，工作室构建通过 1440 和 375 宽路由检查，另核对 320 宽。独立版断网无持久存储连过两章十六关。授权读回 25 个文件与构建逐字节一致，匿名访问首页和脚本均为 401。仅本人可见，未动正式站。秦线线已确认三项续玩体验。[V22](docs/low-tide-v22.md)只补充复验和交接，未重新部署。

第 26 版对应 `studio-paper` 的 `fe33fe7`。游戏 V20.1 使用[栈桥吊牌 B](docs/design/low-tide/01-title-B.png)，补齐坐姿，修复「怎么玩」与首页缩略图残绳，演练分享图同步。34 项相关回归通过。模拟 320 至 1448 六种宽度核对绳结和触区，断网独立版先核对 B 支架再回放两章十六关。授权读回 24 个文件与构建逐字节一致，匿名访问首页和脚本均为 401。仅本人可见，未动正式站。真机与初玩反馈待收集，章内续玩待评审。

第 25 版对应 `studio-paper` 的 `aebbfb1`。游戏仍为 V20。首页标注「两天十六关」，游戏厅标注「单人 · 两章十六关」，发布演练的分享摘要已同步。新增四个标题字形。验证 1440 和 375 宽的入口与字体，另测 320 至 1920 的 12 种宽度。授权读回 24 个文件与构建逐字节一致，匿名访问首页和脚本均为 401。仅本人可见，未动正式站。

第 24 版对应 `studio-paper` 的 `4f850d6`。V20 防止连点继续误出钩，窄屏暂停页声音按钮竖排。136 项游戏与 42 项工作室回归通过。1440 和 375 宽静态路由、320 宽发布演练双章、缓存升级与回滚、12 件作品断网和 375 宽无存储独立版两章均通过。授权读回 24 个文件与构建逐字节一致，匿名访问首页和脚本均为 401。仅本人可见，未动正式站。切后台只验证了模拟隐藏事件，真机及真人初玩仍待观察。

第 23 版对应 `studio-paper` 的 `82fecec`。V19.1 出钩途中张开、触物向内咬合，抓空收回到位再张开。134 项游戏回归通过，另与 V19 对照 1740 钩，命中、计时、收线和得分一致。工作室 1440 和 375 宽静态路由、12 件独立作品断网检查、375 宽无持久存储的独立游戏十六关通过。首次授权读回脚本有差异，随后连续两次读回 24 个文件与构建逐字节一致。匿名访问首页和脚本均为 401。仅本人可见，未动正式站。

第 22 版对应 `studio-paper` 的 `0713f2d`。V19 钩爪绕铆钉开合，固定金属尺寸。134 项游戏回归通过，含桌面及手机模拟画布上的钩爪尺寸检查。工作室 1440 和 375 宽静态路由、12 件独立作品断网检查、375 宽禁用持久存储的独立游戏十六关通过。授权读回 24 个文件与验证构建逐字节一致，匿名访问首页和脚本均为 401。仅本人可见，未动正式站。

第 21 版对应 `studio-paper` 的 `2266340`。V18 关卡纸签退场后才能出钩。132 项游戏、42 项工作室回归通过。工作室静态路由、320 宽触控十六关自然开场、12 件独立作品断网检查、375 宽无持久存储的独立版每关跳过纸签连通两章均通过。授权读回 24 个文件与构建逐字节一致，匿名访问首页和脚本均为 401。仅本人可见，未动正式站。

第 20 版对应 `studio-paper` 的 `c92edd9`。V17 修正收工重试和日历快捷键，老存档预读日历。128 项游戏、42 项工作室回归全过。发布演练构建 320 宽触控跑通两章、刷新、重玩失败与解锁，四种试玩参数均不能跳关。静态路由、缓存迁移与回滚、12 件独立作品断网检查通过。禁用持久存储的独立版一次打开可完成两章。授权读回 24 个文件与构建逐字节相同，匿名访问首页和脚本均为 401。仅本人可见，未动正式站。

**给网站会话。** 首页作品卡、游戏厅标签、分享摘要仍写八关。游戏普通入口现有两天十六关，建议统一文案，保持现有点击路径。详见[V20 三处文件和文案建议](docs/low-tide-v20.md#给网站会话)。游戏会话未改框外内容。

第 19 版对应 `studio-paper` 的 `0860f5c`。V16 两天各八关。修正废弃码头曲目的测试预期后，126 项游戏回归全过。工作室静态构建在 1440 和 375 宽下通过日历、后半程入口、普通入口通关盖章与刷新、暂停返回和路由检查。12 件独立作品断网检查通过，游戏无持久存储时可连通 16 关。部署后首次读回有两项差异，随后连续两次授权读回 24 个文件与构建逐字节相同。匿名访问首页和脚本均为 401，仍仅本人可见，未动正式站。

第 18 版对应 `studio-paper` 的 `11c6835`。V15 赶海日历与第二天四关联测。122 项游戏回归通过。最后一处翻页透视调整后，工作室 1440 和 375 宽的翻页、进入第二天、暂停与返回、首次普通入口和静态路由通过，12 件独立作品断网检查通过。部署后授权读回 24 个文件与构建逐字节相同，匿名访问首页和脚本均为 401。仅本人可见，未动正式站。

第 17 版对应 `studio-paper` 的 `f7bbc90`。V14 新增沉船滩双蟹，废弃码头取消范围圈，直接碰桶收回碎木。118 项游戏回归、工作室静态构建及两种宽度单关切换检查、12 件独立作品断网检查、独立版两轮八关均通过。授权读回 24 个文件与验证构建逐字节一致，匿名访问首页和脚本均返回 401。权限仅所有者，正式站未改动。

第 16 版对应 `studio-paper` 的 `8812856`。普通八关更新暂停音乐，V13 单关另用 `#/arcade/low-tide?trial=wharf`。108 项游戏回归首轮通过 106 项，两项连爆测试修正结算后显示时钟的模拟，含这两项的 10 项专项复测均通过。工作室静态构建及试验关桌面和手机模拟通过，12 件独立作品断网检查、独立游戏两轮八关通过。部署后授权读取 24 个文件与验证构建逐字节一致，匿名读取首页和脚本均返回 401。仅所有者可访问，正式站未改动。

第 15 版对应 `studio-paper` 的 `2d635cb`。已接入《退潮以后》V11。完整通关后下一轮切换第五和第七关布局，保留网站与其余六关。100 项游戏回归和工作室静态构建检查通过。12 件独立作品通过断网检查，独立游戏连续完成两轮八关。部署后授权读回全部 24 个文件与构建逐字节一致，匿名读取首页和脚本均返回 401。权限仅所有者，正式站未改动。

第 14 版对应 `studio-paper` 的 `a41f91a`。已接入[《退潮以后》V10 老板的杂货箱](docs/design/low-tide/parcel/README.md)，保留第 13 版网站与全屏。工作室静态构建检查通过。200 项回归中 198 项首轮通过，桌面访问统计和八关尾声两项触及 30 秒上限，单进程复测分别用时 27.2 和 14.7 秒，均通过。12 件独立作品断网检查通过，独立游戏分别用羽毛和小鱼干完成断网八关。部署后授权读回 24 个文件与本地构建逐字节相同，匿名读取首页和脚本均返回 401，权限仅所有者。秦线线试玩后表示可以，开始评审重玩。正式站未改动。

第 13 版对应 `studio-paper` 的 `f5fcda8`。秦线线在电脑和手机验证后选择 A 夜幕。常规工作室已接入[通用全屏](docs/design/studio-fullscreen/README.md)，保留《退潮以后》V9 和水庭本体。临时 `/screen/` 目录已撤下，以后照常部署 `dist-studio/`。部署后授权读回全部 24 个文件与通过验证的构建一致，匿名读取首页和脚本均返回 401，权限仅所有者。

早期记录中 V9 八关曾是首发候选，主站首发以 V22 复核的两章为准。已完成 188 项回归、12 件独立作品断网测试和[保留旧文件的本地迁移](docs/studio-migration.md#首发候选的本地核对)。[社交头像 C3 轻风纸纹](brand/avatars/README.md)已定稿。尚未授权公开上线、发帖或更换账号头像。独立域名与长期托管方案暂缓。

第 12 版 `17b7f59` 的全屏评审单独部署过 A 和 B，原件与实拍均已保留。

第 11 版对应 `studio-paper` 的 `fb580ff`。已接入[《退潮以后》V9](docs/design/low-tide/coast/README.md)，保留第 10 版网站。186 项测试、12 件作品离线检查与游戏两种宽度断网通关通过。部署后授权读取的 24 个文件与验证构建逐字节一致，匿名请求首页和脚本均返回 401，访问名单只有所有者。秦线线反馈「感觉可以」，下一步评审小卖部设计稿。未改正式站。

第 10 版对应 `64bd267`。网站第五阶段已完成[全站复测与修复](docs/reviews/studio-journeys/README.md)。同一作品的多个入口能分别恢复焦点，修正后退滚动、弹窗与菜单状态、首页页脚和手机取色显示。部署后授权读取的 24 个文件与已测构建逐字节一致，匿名请求首页和脚本均返回 401，访问名单只有所有者。未修改游戏本体或两个正式站。下一步建议在真机上复核弱网首次试玩、返回手势和相册取色，正式发布另行决定。

第 9 版 `00c6435` 已接入秦线线选定的 A 纸团与风及 A 套图标，见[品牌规范](brand/README.md#首页插画与分区图标)和[接入实测](docs/reviews/studio-wind/README.md)。第 8 版的[访客内容清理](docs/reviews/studio-cleanup/README.md)保持不变。工作室版本号与游戏版本号分开记录。

**秦线线已选 B 双主打，首页开场画，游戏厅实机图。** 已在开发分支接入[首屏和封面方案](docs/design/studio-entry/README.md)，保留纸团、三个可用分区和随机入口，四区规划不变。首页主打卡「开始试玩」整张直达游戏标题页，仍需点击「开始游戏」才会进入关卡。页头、分区卡和游戏上方的「童年游戏厅」打开有实机图和玩法介绍的栏目页。浏览器后退按实际访问路径返回。这两条入口是有意区分的，秦线线问过原因，未要求改为强制途经介绍页。

第三阶段已修复窄屏菜单焦点、浏览器后退位置、画册的对照状态和取色器的公开示例地址。详见[导航和操作约定](docs/studio.md#栏目和路由)。旧三稿选稿栏只用于历史评审。公开发布另行决定。

**已完成工作室第一阶段的本地兼容性演练。** 见[评审与截图](docs/reviews/studio-v8/README.md)及[演练步骤与边界](docs/studio-migration.md)。秦线线已认可《退潮以后》C 结尾。V8 后已完成问号袋重抓重抽，游戏进入新一轮迭代。

童年游戏厅首作为 **《退潮以后》**。秦线线已确认[六张界面图](docs/design/README.md)，无需再选稿。已按[原 E](docs/design/origins/Taojin-E.png)和定稿做成可玩的开场、操作、暂停、过关、失败和小卖部。站内版保留工作室页头和返回入口，独立版只带作品。两版使用同一套八关、输入、计时、音效和购买逻辑。

**秦线线选定了 C「一起看海」，已接入 V8。** 第八关成功且最后一钩与问号袋结算完毕后，画面切到栈桥日落，显示真实余额，播放一次约 7 秒的尾声。可以立即从头再玩或回标题。前七关和第八关失败仍用原纸签。见[实机画面演示](docs/design/low-tide/ending/sunset.mp4)与[定稿和接入记录](docs/design/low-tide/ending/README.md)。新作品和配套内容的创作、验收方法见[工作流手册](docs/creative-workflow.md)。

## 当前试玩交付

**V20 [普通入口](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade/low-tide)。** 第一钩前暂停，连点继续，观察是否仍保持瞄准。恢复后点画面别处或木牌仍可立即出钩。[截图与真机初玩记录](docs/low-tide-v20.md)已归档。下一步看首钩、提前达标、近物与切后台。框外三处文案留给网站会话，正式发布需另行确认。

**V19.1 [普通入口](https://luckyweblab-dev.peachybaron512.chatgpt.site/#/arcade/low-tide)。** 优先看旧栈桥大金块和沉船滩钻石的开合差异、甩出时松爪，以及抓空回程和连续出钩。[本轮示意图和慢动作](docs/design/low-tide/claw/README.md)已归档。新关卡开场 2.45 秒，重试 1.2 秒。点击或按出钩键只提前收签，钩子与螃蟹等退场后再动，另行出钩才开始计时。建议用 `#/arcade/low-tide?trial=wreck` 快速复核双蟹和首钩。两章一起列为免费网页版首发候选。新玩家从旧栈桥开始，老玩家点开始进日历。下一步建议真机观察近物、小屏误触与提前达标后的行为，暂不改布局、售价、时限和目标。发布需另行确认。

**V16 [第二天八关与晚安啦](docs/design/low-tide/moon/README.md)。** `#/arcade/low-tide?trial=dusk` 从第四关后的小卖部起步，5650 元，无炸药。新关依次为碎船湾、漂流湾、横行滩、月光礁。`#/arcade/low-tide?trial=calendar` 可直接翻页选章，第一页补了晚霞云和水纹。独立版用 `#?trial=dusk` 和 `#?trial=calendar`。两种快捷试玩不写收工记录。普通入口第二天全通后另存印章。

**保留单关试玩。** 红桶直接命中后，在最后一波爆炸后停钩 0.87 秒再带回碎木。 `#/arcade/low-tide?trial=wreck` 是[沉船滩双蟹](docs/design/low-tide/wreck/README.md)，米色壳背钻，青壳背问号袋。`#/arcade/low-tide?trial=wharf` 是[废弃码头](docs/design/low-tide/wharf/README.md)，钩上的桶直接带回 5 元碎木，连爆的碎木留在沙里。独立版使用相同参数，如 `#?trial=wreck`。两关各有三个试验问号袋，单关不写收工路线。暂停以正常音量继续配乐，仅在游玩中的最后五秒降到 20%。

秦线线选定[一天一章](docs/low-tide-chapters.md)，网页版先考虑两天，每章八关，通关才能解锁下一章，重玩从章首开始。普通入口已接入。第一天收工可去第二天、重玩或回标题。已收工的两种旧路线都能解锁日历。保留完整夕阳结尾，V12 收工纪念留稿，节日章节和 Steam 属于远期设想。

**第一天沿用 V11 的八关。** 首次从原图开始，每次收工后两条路线交替。重试和重选道具保留本轮布局。 选定曲目和场景及寄居蟹试玩见[实机与复测](docs/design/low-tide/coast/README.md)。保留 V8 后确认的问号袋重抓重抽。每次勾住抽轻重，落箱独立抽奖，重试和重选道具不沿用上次结果。第二关后多一箱 [45 元的杂货](docs/design/low-tide/parcel/README.md)。结账时等概率开出羽毛或小鱼干，读完再出发。只在第三关自动生效一次，重试恢复同一件，重选时可放弃已拆出的物品。小磁铁留稿。上轮秦线线在第三关左右失败一次，随后一路通关，感觉难度小幅提升。详见[本轮反馈与建议](docs/low-tide-v7.md#v7-真人试玩)。V4 声音与演出通过复试玩，随后按[旧版评审](docs/low-tide-playtest.md)调整了八关出钩距离、问号袋及后段难度。现用[八关目标](docs/studio.md#退潮以后八关试玩)，未改前三关目标、时限和原有商品价格。上轮记录见[声音衔接](docs/arcade-plans.md#第三轮试玩与声音衔接)与[炸药分解图](docs/design/low-tide/blast-sequence.png)。备用站仍只展示《水庭》。

1. 检查工作区和远端，保留未提交改动。云端可能默认检出 `main`，先取回并切换到最新 `origin/studio-paper` 对应的开发分支。不要把分支重置到历史提交。
2. 每轮功能改动通过验证后，直接更新已有的「LuckyWebLab · 私有开发站」。在 Sites 中核对所有者、权限和当前版本，按[工作室构建说明](docs/studio.md#私有开发站)操作。GitHub 开发分支推送不会自动更新 Sites。
3. 给出私有站首页和本轮作品的直达链接，秦线线自行打开。涉及《退潮以后》时检查开场、出钩、暂停和返回。《锈海快线》每次更新私有站时，同时提供经断网验证的[单文件 HTML](docs/standalone.md#锈海快线)。其他作品仅在明确要求时提供离线版。各作品继续保持独立运行和断网检查。

### 已验证与待评审

第 7 版 Node.js 24 实测常规、工作室、迁移三种构建，160 项 Playwright 回归与 12 件独立作品断网检查均通过。使用旧版快照复测两个路径的缓存接管、离线、回退和统计选择。工作室单文件内容在 375 和 1440 宽的断网 Chromium 中验证游戏开局和暂停、游戏厅、鱼池、画册和取色器。[两条入口对照](docs/design/studio-entry/routes.jpg)来自实际单文件。首屏慢网数据见[接入后复核](docs/design/studio-entry/README.md#接入后复核)。真机触控、桌面双击、客户端预览与公网访问待验。

V8 使用 Node.js 24。工作室与常规构建、142 项 Playwright 测试和 12 件独立作品断网检查通过。用工作室构建产物及断网 Chromium 中的工作室、独立游戏两份单文件 HTML 内容，分别在 375 和 1280 像素宽度回放八关，六次均以 13390 元通关。另测压哨问号袋使余额从 12430 元变为 12605 元后才显示结尾、日落图加载失败后重试、尾声离场和切换后台、重开与回标题。选稿页在两种宽度断网复测通过。磁盘双击与真机操作仍需另验。

第一阶段重跑完整回归，144 项测试和 12 件独立作品断网检查通过。独立游戏和工作室的单文件 HTML 内容都断网回放至第四关，固定抽样依次得到 40 元、炸药、175 元，重试及重选不会继承上次的收入。用当时的 GitHub Pages 快照在本地模拟浏览器回访，覆盖项目子路径和根目录、旧链接、断网恢复、坏图与回退。常规公开构建仍为水庭，私有工作室与演练版各自独立。尚未获准发布。固定路线和 900 次模拟只作版本对照，初玩者难度和真机触控仍待验证。不要按概念图里的物品位置或数字改规则。

## 项目约定

1. **网站只负责承载。所有游戏、工具、实验和壁纸都必须能脱离网站独立运行。** 同一作品共用一份逻辑。站点负责找到作品、返回、导航及分发。作品负责自己的输入、界面、资源、状态、暂停与重开。站点路由、统计、页头、站点存储与下载服务都不能成为使用前提。站内操作不能挡住站点导航。详见[独立交付与验收](docs/standalone.md)。
2. **初版只做熟悉的限时摆钩玩法。** 参照经典《黄金矿工》的常见操作与经济规则，采用原 E 世界和原创实现。商品按实有余额买，够钱就能买，允许花完。禁止恢复最低余额、限制购买组合、下关名称或目标预告、消费建议、空钩引导等。玩家已经明确否决这些设计。不要自行加任务、剧情、潮汐、成长、教学弹窗或其他新玩法。原作版本史与授权是独立的研究线，未接入其程序或素材。
3. **主站首发已完成，后续迭代默认只做私有试玩。** 有价值的决定、原图和源码放 GitHub 的 `studio-paper`。不合并到 `main`，未获当次正式发布授权时不更新 `gh-pages`，不更换任何账号头像。仓库当前公开可读，切换私有仓库由秦线线决定。开发分支提交沿用 `[CF-Pages-Skip]` 前缀，避免触发 Cloudflare 分支预览。
4. 用中文工作。秦线线喜欢真实试玩、竞品证据和可见的对比。重视操作后的明确反馈与自主重试，画风和技术按作品选择。每轮结束给一个具体的后续建议。没有定案的想法标清楚，不直接加进产品。

## 网站与品牌

- 公开作者名 **秦线线**，工作室 LuckyGhostStudio，站名 LuckyWebLab。关于页用「你好，这里是秦线线的创意网页实验室 LuckyWebLab。」网站标志已定为猫耳幽灵 **L3 纸团的 P6**，去皇冠，保留两针红线、毛边和不对称眼神。关于页点击纸团会躲进纸箱。保留 P0–P6、L1、L2 与纸团表情包想法，不统一各角色的画法。
- 社交头像统一选用 [C3 轻风纸纹](brand/avatars/h1/H1-C3.png)。网站标志保留 P6，首页和分享图保留纸团与风。G2、X1、X2 及历次对比稿继续留档。
- [新版工作室](docs/studio.md)四区为童年游戏厅、动态壁纸馆、创意实验室、奇妙工具箱。游戏厅含经典新作、课间十分钟、时光收藏馆。优先做高品质原创及重制，少量精力查原版授权。F《鼹鼠失物所》和 G《发条金矿》各自独立储备，未排期。H 仅存档。初期六个作品已下架，保留可运行版本。
- [GitHub Pages](https://luckyghoststudio.github.io/LuckyWebLab/) 主站展示工作室，[Cloudflare Pages](https://luckyweblab.pages.dev/) 备用站保留原壁纸馆。目标是国内外都能访问，暂不买服务器。大陆网络表现仍需实地复测。保留 X 旧链接直达鱼池。Umami 仅在指定 GitHub Pages 正式地址、用户选择开启且符合隐私设置时生效，无首页弹窗。不要把样本当成全部访客。
- 《水庭》主下载为未签名的 Windows x64 独立版 1.0.2，保留 ZIP 和 Lively 1.1.1。接电默认上限 60 FPS。初次桌面右键偶有延迟、启动时短暂池水底色及低下载信誉提醒仍需留意。暂缓 Microsoft Store、壁纸管理器和其他壁纸。

## 接手与验证

用 Node.js 24，先看 `git status -sb` 和当前分支。安装依赖用 `npm ci`。若会话只取到 main，先取回远端 studio-paper 分支，保留已有本地改动。新版入口为 `npm run dev` 下的 `/studio.html`，独立游戏为 `/tide.html`。正式构建 `npm run build` 只包含壁纸馆。

| 需要什么 | 从哪里开始 |
| --- | --- |
| 新作选题、对照样品、各类作品和配套材料验收 | [创作与开发工作流](docs/creative-workflow.md) |
| 可运行版本、构建和发布差异 | [README](README.md) · [栏目与试玩操作](docs/studio.md) · [独立交付](docs/standalone.md) |
| 当前范围、玩家原话要点、没有解决的问题 | [童年游戏厅](docs/arcade-plans.md) · [游戏源码](src/arcade/low-tide/) · [测试](tests/tide.spec.ts) |
| 图、选型原因、以后要做的内容 | [图稿目录](docs/design/README.md) · [角色和游戏画风](docs/design-notes.md) · [品牌母版](brand/README.md) · [产品和调研](docs/product-notes.md) |
| 水庭、锦鲤原型、发布和访问数据 | [发行待办](docs/wallpaper-ideas.md) · [Windows](windows/README.md) · [统计口径](docs/koi-analytics.md) · [早期锦鲤实验](prototypes/README.md) |

验证用 `npm run build`、`npm test`、`npm run test:works`。可分享的本地预览由 `npm run offline:studio` 及 `npm run offline:tide` 生成。构建产物可重新导出，无需依赖旧会话里的临时下载链接。
