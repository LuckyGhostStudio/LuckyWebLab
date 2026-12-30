# 锈海快线 · 童年游戏厅第二作 · 单人八关交接单

## 新会话从这里开始

在 [LuckyGhostStudio/LuckyWebLab](https://github.com/LuckyGhostStudio/LuckyWebLab/tree/studio-paper) 的 `studio-paper` 最新提交接手。先读 [AGENTS.md](../AGENTS.md) 和[项目交接](../HANDOFF.md)。同一分支和私有站还有其他作品，开始、推送和部署前分别核对最新状态。

| 用途 | 版本 | 内容 |
| --- | --- | --- |
| 当前开发与[私有试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage) | V86 · `f65fce3` · `RustSea-V86.html` | 01 拆船滩 → 02 盐雾车站 → 03 排水井 → 04 锅炉腹地 → 05 悬轨桥 → 06 沉箱街 → 07 走锚甲板 → 08 领航室 |
| 单独发给朋友 | V66 · `c069c5a` · `RustSea-V66.html` | 沿用 V66 旧关序，截止当时的第三关《悬轨桥》，已交付。需要重建时在单独工作区检出该提交，运行 `npm run offline:rust-sea`，保留当前开发进度 |

**关序决定**　秦线线希望找回初代家用机版的视角切换节奏。V74 把排水井和锅炉腹地提前至第三、四关，悬轨桥和沉箱街顺延至第五、六关。沿用原有六关的地图、角色、机关、美术、音乐和关底。原直达链接按场景标识定位，历史版本号和当时的关序不回改。

**[V86 轻松和经典](design/switchyard/plan/README.md#v86-轻松和经典)**　按秦线线的决定，首次在手机上默认轻松，在电脑上默认经典。标题页和暂停菜单可选，独立于射击方式和键位保存。轻松模式敌弹减速 15%，放宽擦边和拾取判定，掉命保留枪、失去快速弹，恢复控制后保护约 3 秒。八个关底主要攻击预警增加 0.15 秒，第四关蒸汽前两帧无伤，第七关拉缆缩短四帧。两种难度保留八颗心和原有跑跳、武器火力及关底招式。

**[V85 手机射击模式与动作图标](design/switchyard/bridge/README.md#手机键位)**　标题页和暂停菜单都可选择自动射击或手动射击，青绿色标出当前模式。首次默认自动，沿用原本的选择和自定义键位。手动模式按住红色准星连射，向下滑到蓝色腾空人形起跳。自动模式只显示跳跃键和摇杆，调整位置时仍显示三个控件。图标为内嵌 SVG。保留键盘、关卡和武器参数。

**[V84 手机摇杆](design/switchyard/bridge/README.md#手机键位)**　按秦线线和朋友的反馈重做摇杆。起按直径放宽 30%，支持从空白处滑入。外圈起按时底座小幅跟随，松手回到保存位置。缩小起步死区，放宽正下方判定，让跑动转趴下更容易，保留 45° 斜射。金色弧线与箭头显示实际方向。固定跑速、自动射击开关、键位、键盘和八关参数沿用 V81。

**[V81 手机操作](design/switchyard/bridge/README.md#手机键位)**　秦线线认为键盘难度合适，手机操作吃力。触屏默认自动射击，只需摇杆和跳键。暂停菜单可关闭，恢复手动连射和下滑跳跃。开关独立于横竖屏键位，存储受限时仅本次有效。扩大水平推杆角度，保留八向瞄准和下穿。触屏落地预按、平台边缘补跳各放宽到 9 帧（0.15 秒），第二、四关只加预按。八颗心、复活保护、武器参数、敌人和键盘难度维持原样。

**[V80 横排生命栏](design/switchyard/plan/README.md#v80-横排生命栏)**　秦线线希望恢复原来的一排像素心。八关和练习显示八颗，掉命从右向左变灰。保留 V79 的生命、装备、接续和重试规则。结算仍显示剩余生命数字。

**[V79 八命试玩](design/switchyard/plan/README.md#v79-八命试玩)**　秦线线担心三命很难打完八关。整局共用八命，结算进入下一关时继承剩余生命和装备。直接选关、单练和重试均从八命脉冲枪开始。旧短段和货台试战仍为三命。第二关缩短转场和隧道，第三关按火球半径判定黄阀和蓄水球，第六关错开喷口与部分敌人首发。武器伤害和关底攻击节奏不变。

**下一步**　真机用默认轻松和自动射击复核第六关屋顶、第七关拉缆和第四关蒸汽。先分清踩空、转向、起跳偏差和敌弹造成的掉命，再决定是否局部调整。试暂停切回经典以及手动射击，确认原有键位和趴下操作。关底优先增加打法变化，控制难度。先做单人八关，双人留到之后。保留 A1 像素风和经典跑跳射击手感，沿用场景内预警，不加战斗教学提示。

**射击边界**　秦线线发现第七关边跑边射时，右侧敌人经常在靠近前被清掉。V77 修复了第一、五、六、七关横向屏外受击和第三关上卷时提前受击。以命中时的镜头和目标中心判断，保留屏内远射及预射。第二、四关的纵深射击和所有敌人的还击节奏维持原样。[判定与回放说明](design/switchyard/plan/README.md#射击边界)

**验证依据**　V86 通过 TypeScript 和 210 项逻辑测试，经典两条路线与轻松路线跑通八关。断网 Chromium 网页版用键盘跑通经典 A，网页版横屏和同版单文件竖屏均用模拟触屏跑通轻松八关，第二关掉命保枪，结局剩七颗心。两版复测了默认难度、暂停切换、自动和手动射击及四种尺寸的摇杆。网页版还测了重载保存。对照相同输入的起跳偏差测试，第七关掉命次数减少，第六关总数未变。未做真机手感验证。

V85 通过 TypeScript 和 197 项逻辑测试。断网 Chromium 网页和离线版都通过开局选模式、暂停切换、重复选择、按住开火和松手、自动开火、键盘接管，以及四种尺寸的摇杆回归。网页端另测重载保留选择、八种尺寸的滑跳与键位编辑。检查 16 种窗口尺寸的标题页，窄屏模式选项放在画面上方。触控为模拟，实际手感待真机复核。

V84 通过 TypeScript 和 197 项逻辑测试。断网 Chromium 网页与单文件各用模拟触控跑通八关 B 路线，均剩六颗心。两版键盘 A 路线均无伤。四种尺寸检查了外圈起按、滑入、双指跳跃、触摸取消、下蹲偏移、斜射和暂停后恢复自定义摇杆位置。自动与手动开火切换正常。修复快速拖动后 Chromium 偶尔吞掉保存点击的问题。编辑期间单独拦截默认手势，退出时解除。网页版手动滑跳与键位保存覆盖八种尺寸。另在离线版四种尺寸各模拟 18 次快速拖动后立即保存，修复后 72 次均成功。真机断触和手感待复核。

V81 通过 TypeScript 和 193 项逻辑测试。断网 Chromium 网页横屏和单文件竖屏各用模拟触控跑通 B 路线，游戏内只操作摇杆和跳键，两次都在第二、七关各掉一命，剩六命通关。键盘 A 路线无伤。两版均测试自动射击开关、手动重试、八命耗尽，网页版另测八种屏幕尺寸的手动滑跳和键位保存。见[起跳偏差测试](design/switchyard/plan/README.md#v81-手机操作)。真机手感待反馈。

V80 通过 TypeScript 和 187 项测试。网页和离线版均通过断网 Chromium 的八关和八个练习入口、逐颗扣命、最后一命暂停、归零重开与重试。按 B 路线各跑通一次，第二、七关各掉一命，第八关带六颗红心入场。模拟 320、390、844 和 1280 像素宽度，检查最长武器名和快速弹标记与生命栏、进度和按钮的间距。

V79 通过 TypeScript 和 187 项测试。网页及单文件在断网 Chromium 通过 BRIDGE_STOCK、ORDER、STREET、PUMP 和两条 CAMPAIGN 回放，网页版另测车站。八命逐次耗尽、最后一命暂停继续、失败重开和重试均通过。A 无伤，B 在第二、七关各掉一命，最终剩六命。两版四次连玩都经七次接续到达结局。触控为模拟，实际难度待试玩。

V78 通过 TypeScript 和 185 项测试。网页及同版单文件在断网 Chromium 通过 `BRIDGE_PILOT=1`、`BRIDGE_ANCHOR=1` 和 `BRIDGE_ORDER=1`。覆盖八关和八个练习入口、第七关带装备接续、第八关整关和单练、重试、音乐和结算。整关与练习键盘回放均保留三命，整关还用横竖屏模拟触控通过。随后在网页版和离线版各完成两次键盘连玩，七次接续均通过。A 保留三命，B 在第二、七关掉命，剩一命通关。未做手机真机测试。

V77 通过 TypeScript 和 177 项测试。新增七项边界测试在 V76 均复现问题。第一、三、五、六、七关共九条路线模拟未再出现屏外扣血。断网 Chromium 在网页和同版离线文件回放第一关水路、第六关屋顶和水路、第七关整关与双卷扬机，手机使用模拟触控。

V76 通过 TypeScript 和 170 项模拟测试。网页和同版离线文件在断网 Chromium 通过 `BRIDGE_ANCHOR=1`、`BRIDGE_ORDER=1`、`BRIDGE_STREET=1` 和 `BRIDGE_BOILER=1`，覆盖七关入口和单练、第四关锁扣、第六关接续、装备继承、双卷扬机、音频切换、重试与横竖屏模拟触控。未做七关全程连打和手机真机测试。

V75 通过 TypeScript 和 161 项模拟测试。网页及同版单文件在断网 Chromium 中通过 `BRIDGE_BOILER=1` 和 `BRIDGE_ORDER=1`。覆盖跳过三杆后逐个补射、整关和炉门练习、重试、横竖屏模拟触控、第四关到第五关的装备继承、六关及六个练习入口。V74 通过 TypeScript 和 156 项模拟测试。断网 Chromium 的 `BRIDGE_ORDER=1` 在网页及单文件内检查六个主关和六个关底练习、暂停和返回标题。离线第一关和网页第二至六关分别回放，覆盖五次接续、第六关结束、装备继承与重试。未做六关一命连打，手机真机体验仍待反馈。[关卡入口](../src/arcade/switchyard/bridge/scene.ts) · [浏览器测试](../scripts/check-switchyard-bridge.mjs) · [触控布局](../src/arcade/switchyard/bridge/touch-layout.ts)

**固定交付**　每次更新《锈海快线》私有试玩版，都同时提供同版[单文件静态网页](standalone.md#锈海快线)下载链接。用同一份源码构建并断网验证，文件名带版本号，方便转发给朋友。功能验证后只更新已有的[私有开发站](https://luckyweblab-dev.peachybaron512.chatgpt.site/)，保持仅本人可访问，提供首页、关卡直达链接和 HTML。保留其他作品目录，公开站更新另需授权。

## 各关进度与操作

**第八关进度**　V78 [领航室](design/switchyard/pilot/README.md)已接入[整关](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=pilot)和[转向舵轮练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=helm)。第七关结算带入生命、枪械和快速弹。横向突破三扇舱门，躲高低喷口。固定机位下先跳过低扫，再趴过高扫，最后高低交替。可以等舵轮回正打红芯，也可以斜射黄栓提前打开。三枚锁销全部击破后驶向外海，单练只结算击破。

**第七关进度**　V76 [走锚甲板](design/switchyard/anchor/README.md)已接入[整关](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=anchor)和[双卷扬机练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=drums)。从沉箱街结算带入剩余生命、武器和快速弹。两段运锚车、跳缆、低闸、断口和双层火力。卷扬机交替露芯，可以斜射上轮黄销中断本轮拉缆。击毁一侧后只剩另一侧升降拉缆。两台都打掉才结算。整关和脉冲枪单练已验证三命通关，手感待评审。

**第六关进度**　从第五关《悬轨桥》继续。第 67 版开放[沉箱街](design/switchyard/street/README.md)，[直接试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=street)。屋顶跳射、定时喷火、水下绕炮、跳过拦网和浮箱岸炮已可从头打到结算。第 68 版错开开场和第二道网附近的交火，在第二、三道网之间加了一枚水下 R。涨潮时红芯随浮箱升到高位，跳射能打中，虚线预警后发射高位横弹。退潮后恢复三发或五发齐射。第 69 版加入[定点喷泉、贴地浪和专属配乐](design/switchyard/street/README.md)，保持红芯 34 点耐久。蓄压锁定后有 1.2 秒可以击中黄色泄压阀，打断本次水攻。也可以跳过或走位躲开。[进水阀练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=valve)已验证脉冲枪两种无伤打法。

**第五关进度**　第 63 版开放[悬轨桥双列车试跳](design/switchyard/viaduct/README.md)，可[直接试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=viaduct)或从第四关带装备继续。第 63 版手感已认可。第 64 版把七次换车增加至十一次，新增[双层货车](design/switchyard/viaduct/README.md#双层货车)、三处低梁、通电导轨和出桥交火。车顶和车内固定输入分别约 58、63 秒。第 65 版加入[两阶段检修车](design/switchyard/viaduct/README.md#登上检修车)与[单练入口](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=crane)，双线固定输入约 68、74 秒。第 65 版关底已认可。第 66 版完成[第五关配乐和环境声](design/switchyard/viaduct/README.md#悬轨桥的声音)，战斗配置保持不变。手机外放和操控待真机反馈。第五关已认可。

**第四关进度**　V71 双泵轮已认可。V72 [锅炉腹地](design/switchyard/boiler/README.md)沿用第二关的横移、趴下与跳射。第三关结算会带入生命、武器和快速弹。单文件标题可直接试玩，暂停返回标题可单练炉门。煤斗挡蒸汽、来弹和低处枪火。中段跳过三根横杆，左、中、右有不同补给。炉门按中、左、右逐根开放，打坏喷口能延长开放时间。加入两首原创曲《炉膛脉冲》和《三联杆》。V73 过闸能继续射击，下一段设备从远处靠近。轧机黄铜锁扣按左、中、右出现，可提前打断，也可在横杆靠近时打出缺口或照旧跳过。炉门 Boss 和横杆到达时间不变。V75 修复两处问题。轧机不再超时放行，漏打的锁扣保留耐久，可按地面箭头补射。双闸、轧机和炉门的侧炮随同侧部件损坏而停火，红灯熄灭，已发射的同侧飞弹随之消散。

**第三关进度**　秦线线认可 V69《沉箱街》后，V70 开放[排水井](design/switchyard/shaft/README.md)。第二关结算保留剩余生命、武器与快速弹，直达和重试从井底八命脉冲枪开始。24 层固定落脚点、四个外侧升降篮、三次水幕换边，能提前打掉落雷。踩稳再卷屏，跳空可以落回下层。井口双泵轮交替喷水，朝停水一侧向上开火，每打破一段护环会泄压半秒再换边。V71 保留 27 点总耐久和原换边打法。第二段分两次短喷，打黄阀会停水并打开双芯。最后一段可以把蓄水球打回去，造成 5 点伤害。第三关暂停返回标题可单练。落脚后镜头平滑起停，升降篮标有方向。配乐换成《井壁回声》和《逆转》，与沉箱街共用水声。

**第二关进度**　第 59 版加入[集装箱区、双锁货闸、盐雾隧道和五种补给](design/switchyard/station/README.md#追车战与补给)。离线版标题可直接试玩第二关。第 60 版修复跑兵凭空消失和追车战到时硬切。守卫、跑兵和重炮留场至击破，冲车可躲过，来弹结算完再驶入下一区。脉冲枪两线固定输入约 77～80 秒。第 60 版衔接已认可。第 61 版接入两阶段[封轨机](design/switchyard/station/README.md#封轨机)，[单练关底](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=interlock)与整关重试分开。普通枪两线固定输入约 88～90 秒。第 61 版关底节奏已认可。第 62 版补齐[沿线景色和声音](design/switchyard/station/README.md#沿线景色和声音)。第 62 版试玩已认可。第一关战斗和手机按键保持原样。

**手动射击键位**　V81 关闭自动射击后沿用旧布局。第 58 版按试玩反馈把跳放到右下角，射击放在上方。按住射击下滑到跳可连续开火。暂停页可拖动三个按键，横竖屏分别保存。详见[按键和手势](design/switchyard/bridge/README.md#手机键位)，等待真机反馈。V67 已复核暂停 → 调整按键 → 拖动 → 保存 → 继续游戏。离线浏览器禁用本地存储时，布局仅在当前会话保留。按键大小和透明度仅讨论过，尚未要求开发。

## 项目背景与历史记录

**在哪里做**　GitHub 仓库 [LuckyGhostStudio/LuckyWebLab](https://github.com/LuckyGhostStudio/LuckyWebLab/tree/studio-paper)，开发分支 `studio-paper`，Node.js 24。

**当前网站**　[工作室主站](https://luckyghoststudio.github.io/LuckyWebLab/)已上线，[童年游戏厅](https://luckyghoststudio.github.io/LuckyWebLab/#/arcade)已有《退潮以后》。最新部署状态见[项目交接](../HANDOFF.md)。

**已确认**　秦线线选择以 1988 年初代《魂斗罗》家用机版的体验为参考。先做单人八关，完成后再讨论双人，其他扩展以后再议。重视跑跳射击、趴下躲弹和拾取强力武器的乐趣。角色、世界观、美术、关卡和声音原创。游戏独立开发、运行和验证，完成后由网站会话接入。

**已选 A1 像素风**　秦线线试玩 [V1《落日货场》](design/switchyard/README.md)后反馈“有那种感觉，操作也比较顺手”，保留操作手感。[第一轮选稿](design/switchyard/worlds/README.md)倾向 A《锈海快线》，停止 B、C。经过[第二轮概念与模型验证](design/switchyard/rust-sea/README.md)和[同场试玩](design/switchyard/trial/README.md)，秦线线认为 A2 有点 AI 味道，选定 A1。第 50 版比较三种像素密度与纵深方案后，秦线线确认继续用 A，即 480 × 270 的 A1。细像素与纵深稿保留在[三版同帧对照](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/looks/)，后续沿用 A 制作。

**结构评审**　秦线线特别提到第一关会断的桥。现有[八关结构稿](design/switchyard/plan/README.md)采用原创布局，第一关已按[断桥与水路设计](design/switchyard/first-stage.md)接成完整试玩，原吊机方案搁置。第二关纵深射击、第三关水幕上攀、第四关输煤带、第五关双列车、第六关潮汐街区和第七关机械甲板已接入。第八关已接入舱门、追兵、转向舵轮和外海尾声。按 V74 确定的关序继续。[玩法调研](contra-research.md)留档。

**早期试玩与第一关记录**　[第二关《盐雾车站》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=station) · [碎港机关底练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=boss) · [完整第一关](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage) · [画面、打法和计时](design/switchyard/bridge/README.md)。完整关支持脉冲枪、M 机枪、五发 S、F 螺旋火球、L 激光及 R 快速弹。第 47 版加强沿途守卫后，秦线线感觉压力合适，也提醒一次操作失误不足以判断整体难度。第 48 版的碎港机有两门可拆炮和始终可攻击的红芯。试玩发现双炮威胁较小，尤其拆下炮后可贴线斜射上炮。第 49 版改为先趴过钢缆，再避炮击，最后跳缆头。下炮被拆后，上炮最多一次预判黄黑线的站位，红区消失后仍可回来斜射。室内复活保留三处伤害和近身炮击使用记录。沿途配置与武器不变。R 键重开当前路线。秦线线认可第 49 版 Boss 难度，沿途也没有明显不合理死亡。冻结难度和复活规则。取消战斗文字、撤退箭头与常驻操作说明，保留生命、武器、进度和场内攻击预警。第 51 版补齐换枪、拾取 R、命中装甲、受损与击破反馈。第 52 版按 A 接入[货轮、吊架和风机厂房](design/switchyard/bridge/README.md#拆船滩分区美术)，支持单文件导出。第 53 版补上[吊装、风机与机房运转](design/switchyard/bridge/README.md#环境动画与机房)，核心击破后停机、泄压、升门，运料车驶向海边。第 54 版接入[沿途、碎港机、通关三段原创音乐和环境声](design/switchyard/bridge/README.md#第一关声音)。第 55 版加入[独立开场和离港结算](design/switchyard/bridge/README.md#开场与离港结算)，从暂停或结算可回标题。第 56 版内嵌结算数字字体。第 57 版接通第二关，打亮着的菱形信号盘选线，出站有两台调车机交替挡枪。真机触控、帧率和音频待验收。练习不计入八关。[开发路线](contra-roadmap.md)

**独立入口**　私有站 `/rust-sea-bridge/?route=stage` 为完整第一关，`/rust-sea-bridge/?route=boss` 单练关底，`/rust-sea-bridge/?route=yard` 为货台试战，`/rust-sea-bridge/` 保留修复后的断桥短段，`/rust-sea/` 练习场默认 A1。`/rust-sea/#A2` 保留对照稿，右上角或 Q 可原地切换。`/switchyard-art/` 保留第一轮三稿，`/switchyard/` 保留 V1。更新私有站时同时保留工作室和整个 `/scale-cut/`，包括 `/scale-cut/universe/`。见[重建命令](studio.md#并行开发与私有试玩)。

[新会话提示词](contra-prompt.md) · [项目交接](../HANDOFF.md) · [原作资料](arcade-shooters.md)
