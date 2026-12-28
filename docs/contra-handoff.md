# 锈海快线 · 童年游戏厅第二作 · 单人八关交接单

## 新会话从这里开始

在 [LuckyGhostStudio/LuckyWebLab](https://github.com/LuckyGhostStudio/LuckyWebLab/tree/studio-paper) 的 `studio-paper` 最新提交接手。先读 [AGENTS.md](../AGENTS.md) 和[项目交接](../HANDOFF.md)。同一分支和私有站还有其他作品，开始、推送和部署前分别核对最新状态。

| 用途 | 版本 | 内容 |
| --- | --- | --- |
| 当前开发与[私有试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=boiler) | V73 · `a508d04` · `RustSea-V73.html` | 前五关已认可，第六关《锅炉腹地》更新过闸与轧机，[炉门练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=furnace)沿用 V72 |
| 单独发给朋友 | V66 · `c069c5a` · `RustSea-V66.html` | 截止第三关《悬轨桥》，已交付。需要重建时在单独工作区检出该提交，运行 `npm run offline:rust-sea`，保留当前开发进度 |

**下一步**　秦线线反馈 V72 中段空、衔接突兀，觉得第六关和第二关很像。先确认 V73 四次过闸、横杆缺口和整体节奏。初代 FC／NES 纵深基地在第二、四关，第六关为横版能量区。当前关序沿用原创八关稿，是否需要进一步拉开与第二关的差异待反馈。关底优先增加打法变化，控制难度。认可后按[八关结构稿](design/switchyard/plan/README.md)做第七关《走锚甲板》横向试段。前五关保持原样，先做单人八关，关序可调整，双人留到之后。保留 A1 像素风和经典跑跳射击手感，沿用场景内预警，不加战斗教学提示。

**验证依据**　V73 通过 TypeScript 和 156 项模拟测试。第六关两种走位分别用 2285 和 2135 帧无伤通关，初始枪单练直打与先拆左喷口分别用 749 和 721 帧。固定输入仅供回归。网页和单文件均通过断网 Chromium 键盘、横竖屏模拟触控、第五关接续、音乐及重试检查。第二关共享纵深运动和绘制代码，V72 已回归键盘、触控和换关，V73 未改动共享代码。手机真机手感、帧率与外放待反馈。[第六关说明和验证命令](design/switchyard/boiler/README.md#验证) · [逻辑](../src/arcade/switchyard/boiler/mill.ts) · [画面](../src/arcade/switchyard/boiler/paint.ts) · [关卡入口](../src/arcade/switchyard/bridge/scene.ts) · [触控布局](../src/arcade/switchyard/bridge/touch-layout.ts)

**固定交付**　每次更新《锈海快线》私有试玩版，都同时提供同版[单文件静态网页](standalone.md#锈海快线)下载链接。用同一份源码构建并断网验证，文件名带版本号，方便转发给朋友。功能验证后只更新已有的[私有开发站](https://luckyweblab-dev.peachybaron512.chatgpt.site/)，保持仅本人可访问，提供首页、关卡直达链接和 HTML。保留其他作品目录，公开站更新另需授权。

## 各关进度与操作

**第六关进度**　V71 双泵轮已认可。V72 [锅炉腹地](design/switchyard/boiler/README.md)沿用第二关的横移、趴下与跳射。第五关结算会带入生命、武器和快速弹。单文件标题可直接试玩，暂停返回标题可单练炉门。煤斗挡蒸汽、来弹和低处枪火。中段跳过三根横杆，左、中、右有不同补给。炉门按中、左、右逐根开放，打坏喷口能延长开放时间。加入两首原创曲《炉膛脉冲》和《三联杆》。V73 过闸能继续射击，下一段设备从远处靠近。轧机黄铜锁扣按左、中、右出现，可提前打断，也可在横杆靠近时打出缺口或照旧跳过。炉门 Boss 和横杆到达时间不变。

**第五关进度**　秦线线认可 V69《沉箱街》后，V70 开放[排水井](design/switchyard/shaft/README.md)。第四关结算保留剩余生命、武器与快速弹，直达和重试从井底三命脉冲枪开始。24 层固定落脚点、四个外侧升降篮、三次水幕换边，能提前打掉落雷。踩稳再卷屏，跳空可以落回下层。井口双泵轮交替喷水，朝停水一侧向上开火，每打破一段护环会泄压半秒再换边。V71 保留 27 点总耐久和原换边打法。第二段分两次短喷，打黄阀会停水并打开双芯。最后一段可以把蓄水球打回去，造成 5 点伤害。第五关暂停返回标题可单练。落脚后镜头平滑起停，升降篮标有方向。配乐换成《井壁回声》和《逆转》，沿用第四关的水声。

**第四关进度**　顺序可调整，尽量保留经典玩法，前三关内容保持原样。第 67 版开放[沉箱街](design/switchyard/street/README.md)，[直接试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=street)。屋顶跳射、定时喷火、水下绕炮、跳过拦网和浮箱岸炮已可从头打到结算。第 68 版错开开场和第二道网附近的交火，在第二、三道网之间加了一枚水下 R。涨潮时红芯随浮箱升到高位，跳射能打中，虚线预警后发射高位横弹。退潮后恢复三发或五发齐射。第 69 版加入[定点喷泉、贴地浪和专属配乐](design/switchyard/street/README.md)，保持红芯 34 点耐久。蓄压锁定后有 1.2 秒可以击中黄色泄压阀，打断本次水攻。也可以跳过或走位躲开。[进水阀练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=valve)已验证脉冲枪两种无伤打法。后续规划第二次纵深射击和机械陷阱。

**第三关进度**　第 63 版开放[悬轨桥双列车试跳](design/switchyard/viaduct/README.md)，可[直接试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=viaduct)或从第二关带装备继续。第 63 版手感已认可。第 64 版把七次换车增加至十一次，新增[双层货车](design/switchyard/viaduct/README.md#双层货车)、三处低梁、通电导轨和出桥交火。车顶和车内固定输入分别约 58、63 秒。第 65 版加入[两阶段检修车](design/switchyard/viaduct/README.md#登上检修车)与[单练入口](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=crane)，双线固定输入约 68、74 秒。第 65 版关底已认可。第 66 版完成[第三关配乐和环境声](design/switchyard/viaduct/README.md#悬轨桥的声音)，战斗配置保持不变。手机外放和操控待真机反馈。第三关已认可。

**第二关进度**　第 59 版加入[集装箱区、双锁货闸、盐雾隧道和五种补给](design/switchyard/station/README.md#追车战与补给)。离线版标题可直接试玩第二关。第 60 版修复跑兵凭空消失和追车战到时硬切。守卫、跑兵和重炮留场至击破，冲车可躲过，来弹结算完再驶入下一区。脉冲枪两线固定输入约 77～80 秒。第 60 版衔接已认可。第 61 版接入两阶段[封轨机](design/switchyard/station/README.md#封轨机)，[单练关底](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=interlock)与整关重试分开。普通枪两线固定输入约 88～90 秒。第 61 版关底节奏已认可。第 62 版补齐[沿线景色和声音](design/switchyard/station/README.md#沿线景色和声音)。第 62 版试玩已认可。第一关战斗和手机按键保持原样。

**手机键位试调**　第 58 版按试玩反馈把跳放到右下角，射击放在上方。按住射击下滑到跳可连续开火。暂停页可拖动三个按键，横竖屏分别保存。详见[按键和手势](design/switchyard/bridge/README.md#手机键位)，等待真机反馈。V67 已复核暂停 → 调整按键 → 拖动 → 保存 → 继续游戏。离线浏览器禁用本地存储时，布局仅在当前会话保留。按键大小和透明度仅讨论过，尚未要求开发。

## 项目背景与历史记录

**在哪里做**　GitHub 仓库 [LuckyGhostStudio/LuckyWebLab](https://github.com/LuckyGhostStudio/LuckyWebLab/tree/studio-paper)，开发分支 `studio-paper`，Node.js 24。

**当前网站**　[工作室主站](https://luckyghoststudio.github.io/LuckyWebLab/)已上线，[童年游戏厅](https://luckyghoststudio.github.io/LuckyWebLab/#/arcade)已有《退潮以后》。最新部署状态见[项目交接](../HANDOFF.md)。

**已确认**　秦线线选择以 1988 年初代《魂斗罗》家用机版的体验为参考。先做单人八关，完成后再讨论双人，其他扩展以后再议。重视跑跳射击、趴下躲弹和拾取强力武器的乐趣。角色、世界观、美术、关卡和声音原创。游戏独立开发、运行和验证，完成后由网站会话接入。

**已选 A1 像素风**　秦线线试玩 [V1《落日货场》](design/switchyard/README.md)后反馈“有那种感觉，操作也比较顺手”，保留操作手感。[第一轮选稿](design/switchyard/worlds/README.md)倾向 A《锈海快线》，停止 B、C。经过[第二轮概念与模型验证](design/switchyard/rust-sea/README.md)和[同场试玩](design/switchyard/trial/README.md)，秦线线认为 A2 有点 AI 味道，选定 A1。第 50 版比较三种像素密度与纵深方案后，秦线线确认继续用 A，即 480 × 270 的 A1。细像素与纵深稿保留在[三版同帧对照](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/looks/)，后续沿用 A 制作。

**结构评审**　秦线线特别提到第一关会断的桥。现有[八关结构稿](design/switchyard/plan/README.md)采用原创布局，第一关已按[断桥与水路设计](design/switchyard/first-stage.md)接成完整试玩，原吊机方案搁置。第二关纵深射击、第三关双列车、第四关潮汐街区、第五关水幕上攀和第六关输煤带已接入。第七、八关仍在规划，分别考虑机械陷阱与移动载具、清理追兵并攻击核心。关序可以调整，尽量保留经典玩法。[玩法调研](contra-research.md)留档。

**早期试玩与第一关记录**　[第二关《盐雾车站》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=station) · [碎港机关底练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=boss) · [完整第一关](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage) · [画面、打法和计时](design/switchyard/bridge/README.md)。完整关支持脉冲枪、M 机枪、五发 S、F 螺旋火球、L 激光及 R 快速弹。第 47 版加强沿途守卫后，秦线线感觉压力合适，也提醒一次操作失误不足以判断整体难度。第 48 版的碎港机有两门可拆炮和始终可攻击的红芯。试玩发现双炮威胁较小，尤其拆下炮后可贴线斜射上炮。第 49 版改为先趴过钢缆，再避炮击，最后跳缆头。下炮被拆后，上炮最多一次预判黄黑线的站位，红区消失后仍可回来斜射。室内复活保留三处伤害和近身炮击使用记录。沿途配置与武器不变。R 键重开当前路线。秦线线认可第 49 版 Boss 难度，沿途也没有明显不合理死亡。冻结难度和复活规则。取消战斗文字、撤退箭头与常驻操作说明，保留生命、武器、进度和场内攻击预警。第 51 版补齐换枪、拾取 R、命中装甲、受损与击破反馈。第 52 版按 A 接入[货轮、吊架和风机厂房](design/switchyard/bridge/README.md#拆船滩分区美术)，支持单文件导出。第 53 版补上[吊装、风机与机房运转](design/switchyard/bridge/README.md#环境动画与机房)，核心击破后停机、泄压、升门，运料车驶向海边。第 54 版接入[沿途、碎港机、通关三段原创音乐和环境声](design/switchyard/bridge/README.md#第一关声音)。第 55 版加入[独立开场和离港结算](design/switchyard/bridge/README.md#开场与离港结算)，从暂停或结算可回标题。第 56 版内嵌结算数字字体。第 57 版接通第二关，打亮着的菱形信号盘选线，出站有两台调车机交替挡枪。真机触控、帧率和音频待验收。练习不计入八关。[开发路线](contra-roadmap.md)

**独立入口**　私有站 `/rust-sea-bridge/?route=stage` 为完整第一关，`/rust-sea-bridge/?route=boss` 单练关底，`/rust-sea-bridge/?route=yard` 为货台试战，`/rust-sea-bridge/` 保留修复后的断桥短段，`/rust-sea/` 练习场默认 A1。`/rust-sea/#A2` 保留对照稿，右上角或 Q 可原地切换。`/switchyard-art/` 保留第一轮三稿，`/switchyard/` 保留 V1。更新私有站时同时保留工作室和整个 `/scale-cut/`，包括 `/scale-cut/universe/`。见[重建命令](studio.md#并行开发与私有试玩)。

[新会话提示词](contra-prompt.md) · [项目交接](../HANDOFF.md) · [原作资料](arcade-shooters.md)
