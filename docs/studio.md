# LuckyWebLab 新版工作室

## 本地查看

在仓库根目录运行 `npm run dev`。启动时先构建《锈海快线》的独立网页，本地服务的首页打开新版，也可以直接访问 `/studio.html`。原壁纸馆在 `/index.html`，六个早期原型保留在开发入口 `/archive.html`，也能[单独导出](standalone.md)。

运行 `npm run offline:studio` 会把工作室、《退潮以后》试玩版、作品封面、字体、壁纸预览和 Lively 包打包为 `offline/LuckyWebLab-Studio.html`。若需要内嵌 Windows 下载文件，先按[仓库说明](../README.md#动态壁纸馆)取回已发布的 EXE，否则使用线上下载链接。本地预览不加载统计服务。常规 `npm run build` 和 `npm run offline` 继续使用原有壁纸馆。

## 私有开发站

| 入口 | 用途 | 访问范围 |
| --- | --- | --- |
| ChatGPT Sites 里的「LuckyWebLab · 私有开发站」 | 《锈海快线》《退潮以后》《水庭》和图片取色器 | 仅站点所有者 |
| [GitHub Pages](https://luckyghoststudio.github.io/LuckyWebLab/) | 工作室主站，含《退潮以后》、《水庭》和图片取色器 | 公开 |
| [Cloudflare Pages](https://luckyweblab.pages.dev/) | 备用正式站，展示《水庭》 | 公开 |
| [Umami Cloud](https://cloud.umami.is/) → LuckyWebLab | 查看 GitHub Pages 主动开启统计的样本，详见[统计口径](koi-analytics.md) | 需登录统计账号 |

使用 Node.js 24，在 `studio-paper` 执行 `npm ci` 和 `npm run build:studio`。[构建脚本](../scripts/studio-site.mjs)从 `studio.html` 生成 `dist-studio/index.html` 和带内容哈希的资源。插画、字体和下载包单独加载。执行 `node scripts/check-studio.mjs` 可验证这份静态构建。工作室不注册正式站的 Service Worker，也不向 Umami 上报。

每轮功能改动验证通过后直接更新私有开发站，提供首页和相关作品直达链接。《锈海快线》每次同步交付[离线 HTML](standalone.md#锈海快线)，其他作品按需提供。更新前在 Sites 核对已有项目和仅所有者访问的设置。将 `dist-studio/` 的文件叠加到最新站点的 `dist/`，只更新网站资源。保留现有作品目录和托管配置，避免整站清空。只更新私有版本，核对部署状态、匿名访问限制、登录后的首页、`/#/arcade/rust-sea` 和 `/#/arcade/low-tide`。私有站网址只在交付时提供。仓库里的 `dist/` 仍属于公开壁纸馆，两个构建目录分开使用。

`npm run build:studio` 生成的网站需要同级独立游戏目录。首次组装时先执行 `node scripts/build-switchyard-bridge.mjs`，将 `offline/rust-sea-bridge/` 复制到 `dist-studio/rust-sea-bridge/`。日常网站部署沿用私有站已有游戏文件。执行 `node docs/design/studio-rust/check.mjs` 检查站内和独立入口，默认读取本地游戏构建，也可传入私有站中游戏目录的路径（含末尾斜杠）。`npm run offline:studio` 和正式站迁移演练保留原单游戏范围，未引入外部游戏依赖。各游戏仍可分别导出。

## 并行开发与私有试玩

私有站保留独立试玩、选稿和历史评审目录，包括 `/fox-run/`、`/arcade-review/` 和下表各项。需要重建时在 `studio-paper` 运行下表命令，将对应输出目录连同里面的 `index.html` 和全部资源放入私有站的静态目录。游戏厅内的《锈海快线》直接使用现有的 `/rust-sea-bridge/?route=stage`（V92 起省略参数和使用旧选关链接均从第一关开始）。其他试玩和选稿链接保持独立。

| 作品 | 命令 | 输出 | 私有站入口 |
| --- | --- | --- | --- |
| [《一刀两半》七幕旅程与小岛试玩](design/scale-cut/prototype-08/README.md) | `node scripts/build-scale-cut.mjs` | `offline/scale-cut/`，含 `universe/` 子目录 | 小岛 `/scale-cut/`，七幕旅程 `/scale-cut/universe/` |
| [第二作单人试玩](design/switchyard/README.md) | `node scripts/build-switchyard.mjs` | `offline/switchyard/` | `/switchyard/` |
| [第二作世界与画风初选](design/switchyard/worlds/README.md) | `node scripts/build-switchyard-art.mjs` | `offline/switchyard-art/` | `/switchyard-art/` |
| [锈海快线 A1 与 A2 试玩](design/switchyard/trial/README.md) | `node scripts/build-switchyard-trial.mjs` | `offline/rust-sea/` | `/rust-sea/` |
| [锈海快线单人八关](contra-handoff.md) | `node scripts/build-switchyard-bridge.mjs` | `offline/rust-sea-bridge/` | `/rust-sea-bridge/?route=stage` |

[《一刀两半》](scale-cut-handoff.md)和[童年游戏厅第二作](contra-handoff.md)可以同时开发。优先使用各自的工作区，分别维护源码、素材、构建输出和专项记录。共用同一份检出时要注意 Git 暂存区也共享。涉及依赖、构建脚本等公共文件，提交前同步并核对双方改动。

私有站按整站更新，两边的部署要错开。更新前核对最新分支与 Sites 版本，从最新站点内容出发，保留工作室和另一件作品的试玩目录。若发布期间出现更新，先合入最新内容再发布。发布后复核首页和已有的试玩直链。独立试玩路径由各作品会话记录，网站会话在作品完成后负责接入。

## 网站外观

[暗色主题 D](reviews/studio-night/README.md)已接入开发分支与第 29 版私有站。默认跟随系统。桌面点击「关于」旁的太阳或月亮，手机展开菜单，在「网站外观」中选择跟随系统、浅色或暗色。设置仅在本机生效。游戏、取色图片与壁纸亮度保持独立。工作室构建后可用 `node scripts/check-appearance.mjs` 复测主题切换和作品状态。

## 栏目和路由

| 位置 | 内容 | 当前可用范围 |
| --- | --- | --- |
| `#/` | 首页 | [双主打布局](design/studio-entry/README.md)，私有站选 [A《锈海快线》与《水庭》](design/studio-rust/README.md)，三个分区和随机入口 |
| `#/arcade` | 童年游戏厅 | 私有站两款游戏并排展示，手机单列，封面和按钮可直达标题页 |
| `#/arcade/rust-sea` | 《锈海快线》 | 私有站单人八关，键盘和触屏，共用网站全屏 |
| `#/arcade/low-tide` | 《退潮以后》 | 单人，两章十六关，支持触摸、鼠标和键盘 |
| `#/wallpapers` | 动态壁纸馆 | 《水庭》在线互动、Windows 和 Lively 两种壁纸 |
| `#/tools` | 奇妙工具箱 | 本机图片和示例图取色，支持复制 HEX 和 RGB 值 |

分区和「随便逛逛」共用[可用内容清单](../src/studio/catalog.ts)。私有站随机入口等概率打开《锈海快线》《退潮以后》《水庭》或取色器。保留四区规划，「创意实验室」有独立成品后再接入。旧 `#/lab` 和子路径回首页，`#/arcade/gold/*`、`#/arcade/recess` 和 `#/arcade/archive` 回游戏厅，旧 `#/tools/A` 至 `#/tools/G` 转到 `#/tools/sky`。替换当前地址，保留站点路径和查询参数，不额外增加历史记录。见[清理记录](reviews/studio-cleanup/README.md)和[纸团与风接入实测](reviews/studio-wind/README.md)。

主导航和「浏览分区」进入栏目，主打作品卡整张直达。浏览器前进、后退尽量恢复本次访问的滚动位置、正文链接和随机按钮焦点，主动换栏目从顶部开始。同一作品有多个入口时，按本次使用的链接恢复焦点。取色示例加载中若页面暂时不够高，等布局撑开再恢复位置，用户开始触控、滚轮操作或按键后停止等待。首页的页脚标志和「回到顶部」会把焦点送回页头。前进、后退时收起「关于」和导航菜单，切换宽窄屏也会收起菜单。见[第五阶段复测](reviews/studio-journeys/README.md)。

窄屏展开导航后，Tab 进入第一项，Shift+Tab 从第一项退回开关，Esc 收起并返回开关。游戏页上方的「童年游戏厅」始终指向介绍页，和浏览器后退的落点可以不同。

以上记录只在当前标签页运行期间保留，不保存游戏进度。取色器示例为 `#/tools/sky` 纸团与风、`#/tools/low-tide` 退潮以后、`#/tools/pond` 水庭。切换示例替换当前地址，刷新可恢复。打开本机图片仅临时替换画布，文件名、临时地址和取色结果不写入网址或历史，刷新后恢复上一张成品图。半透明像素返回八位 HEX 和 RGBA，小屏为较长的 RGBA 单留一行。独立对照镜的画册和内部取色另见[独立入口](standalone.md)。

[通用全屏 A 夜幕](design/studio-fullscreen/README.md)用于游戏标题栏和《水庭》预览控制栏。优先请求原生全屏，不可用时保留网页模式。退出全屏回到原位置，左上角离开当前作品。Esc 在全屏下优先退出。固定比例作品按安全区域等比放大，鱼池自适应并保留底栏。独立版不依赖网站控件。

正式站和私有开发站均支持[手动横屏](design/studio-fullscreen/README.md#手动横屏)。如果全屏后窗口仍为竖屏，点顶部「横屏」转动画面，点「换边」反转朝向，点「竖屏」恢复。窗口自动转到横屏时沿用浏览器方向。

以前分享的 `?utm_source=x` 以及 `?utm_source=share#/wallpapers` 会直接打开鱼池。显式路由优先，新渠道默认进首页。另有[本地迁移演练](studio-migration.md)，专门检查旧缓存、下载路径、分享卡和原有统计选择。尚未发布到正式站。

## 童年游戏厅的方向

主要精力放在高品质重制与原创。先验证一局《退潮以后》的手感，再考虑打砖块和坦克对战等题材。用小部分时间查原版来源和授权。优先核实 [4399 的 2005 年中文版记录](https://www.4399.com/flash/1602.htm)，另有[双人版](https://www.4399.com/flash/3883.htm)和[单人 H5 版](https://www.4399.com/flash/230816.htm)可对照。页面日期不能证明当前提供的文件就是当时的版本。收藏馆仅在确认权利范围后才接入原版。

《淘金时代》是选型时使用的工作名。[独立对照镜](../src/standalone/Compare.tsx)保留首轮 A 至 D 和第二轮 E、F、G 概念画册，H「引力矿场」仍在原稿包内。第一款作品采用原 E 的画风和名字。F《鼹鼠失物所》和 G《发条金矿》作为独立作品储备，详见[童年游戏厅计划](arcade-plans.md)。

## 《退潮以后》两天十六关

首页作品卡写「两天十六关」，游戏厅标注「单人 · 两章十六关」。[每天一章](low-tide-chapters.md)，第一天通关后解锁第二天，可直接继续或以后从日历进入。每章八关，日历上的「八关全通」只表示当天进度。第二天从零开始，详见[前四关](design/low-tide/calendar/README.md)和[后四关及月夜结尾](design/low-tide/moon/README.md)。

本地开发时可以直达 `/tide.html`。运行 `npm run offline:tide` 生成独立文件 `offline/LowTide.html`。文件内含[定稿图层](design/README.md)、实时画布和合成音效，无需联网或统计服务。站内页头、返回链接由工作室单独绘制。

- 首页「开始试玩」直达游戏标题页，「去喂鱼」直达水庭。顶部和分区卡的「童年游戏厅」进入介绍页，使用第一关真实截图，原 E 图保留在独立画册。
- 首页游戏卡片进入视口后等「纸团与风」和两张封面完成解码尝试再预取标题，单张图片失败也能继续，节省流量时跳过自动预取。聚焦、悬停、按下或进入游戏厅可立即预取。开场显示后并行准备关卡、纸签和小卖部。每组素材解码完成才开放操作，失败时在游戏框内重试。开发站的图片只请求一次并在当前页面内复用，独立版直接读内嵌数据。
- 首次点「开始游戏」进入旧栈桥。点[开场纸签](design/low-tide/arrival/README.md)可以跳过介绍，等纸签退场后再出钩。暂停时保留当前场景，点「继续」接着玩。见[V20 暂停与窄屏操作](low-tide-v20.md)。
- 开场、暂停、小卖部右上角的喇叭可一键静音，旁边的滑杆图标分别调音乐和音效，允许本地存储时会记住选择。浏览器可能要求先在页面中操作才能发声。直接访问游戏时可先点「怎么玩」或画面空白处。静音时调节滑杆仍保持静音。
- [实时合成的音乐](../src/arcade/low-tide/music.ts)随天色切换。暂停时配乐按玩家设定的正常音量继续。仅在游戏进行中的最后五秒降到 20%。打开设置不改变音量，调节音乐时短暂试听。前七关过关和时间到各有一段短曲，随后只留海浪声。第八关成功时改为约 7 秒的[通关尾声](design/low-tide/ending/README.md)，只播一次。切到后台时静音，离开游戏时释放声音资源。详见[各界面声音衔接](arcade-plans.md#第三轮试玩与声音衔接)。
- 点击画面、按出钩按钮、空格或 ↓ 锁定当前角度。第一钩开始计时，途中不能重复出钩。
- 钩子抓取路径上最先碰到的物品。回收速度由重量决定。普通物品收回时计入余额，钩爪把物品抛进木箱，下一钩不必等它落地。
- 第四至八关各有一个问号袋。勾住时抽重量，落进木箱时再抽奖励并计入 40、80、175 元或一份炸药。重试、重新选购后再次抓取都重抽，允许连续相同。炸掉袋子没有奖励。详见[袋子和八关回放](low-tide-v7.md)。
- 达标后继续捞，归零前发出的最后一钩收完再结算。目标按当前总余额计算。前七关过关后按空格进商店，选购物品或直接出发，剩余余额带入下一关。离店时老板会根据最终是否买东西做表情。
- 第二关后可用 45 元余额买[老板的杂货箱](design/low-tide/parcel/README.md)。结账随机开出羽毛或小鱼干，读完说明再点「下一关」。羽毛让首块大金块按小金块的速度收线。小鱼干让海鸥在第一次空钩时捎回场上一粒碎金。都只在第三关自动使用一次。重试恢复同一件，重选时可以放弃已拆出的商品。
- 炸药在抓住物品后按 ↑ 或点按钮使用，炸掉的物品没有收入，剩余炸药可跨关。快卷轴、选矿册和放大镜仅影响下一关。商店只看实际余额，允许花完。
- P 或 Esc 暂停，离开标签页时自动暂停已开始的游戏。R 重试本关，重置到开局时的布局、余额和道具。失败后可按空格重试，也能重新选择上个商店的道具。第一天在夕阳下收工，第二天在月光下道晚安。重玩从章首开始。

<a id="退潮以后八关试玩"></a>

| 第一天关卡 | 时限 | 总余额目标 | 比上关目标多 |
| --- | --- | --- | --- |
| 旧栈桥 | 30 秒 | 800 | 800 |
| 碎石滩 | 30 秒 | 1,900 | 1,100 |
| 落日湾 | 27 秒 | 3,310 | 1,410 |
| 白石坡 | 27 秒 | 4,750 | 1,440 |
| 双子礁 | 26 秒 | 6,450 | 1,700 |
| 旧灯塔 | 27 秒 | 8,300 | 1,850 |
| 金砂岬 | 27 秒 | 10,300 | 2,000 |
| 远帆岛 | 28 秒 | 12,500 | 2,200 |

开发文件位于 `src/arcade/low-tide/`。关卡、判定与计时集中在 `game.ts`，结账在 `supplies.ts`，画面在 `art.ts` 和 `ink.ts`。`LowTide.tsx` 管理各个界面和键盘焦点，`Screens.tsx`、`Shop.tsx`、`Parcel.tsx` 和 `Digits.tsx` 绘制游戏界面。改动关卡后运行 `npm run build` 和 `npm test -- tests/tide.spec.ts`。测试以不同帧间隔重放出钩，验证开局沿用上关目标金额时的无道具通关路线。真实难度仍需人试玩。

## 纸团与站点资源

[品牌素材目录](../brand/README.md)收录七张表情和标志文件。工作室与单页壁纸馆共用 P6 横排标志和自适应标签页图标。两处「关于」都可点击纸团让它躲进纸箱，再点一次探头。键盘可用 Enter 或空格切换。纸箱采用最初 L3 草图的构想，箱体由 SVG 绘制，纸团取自透明底 P6 的 420 像素宽 WebP，标志文件本身不带箱子。首页用「纸团与风」的透明桌面图或手机图，取色器使用同一场景的实底版本，分享卡用实底 PNG。原云岛留给独立评审。

A 套分区图标保存在 [品牌目录](../brand/README.md#首页插画与分区图标)，旧图标和七张概念图保存在 `src/studio/art`。只有独立评审引用七张概念图。中文标题使用 Noto Sans SC 900 的字符子集，随附 OFL 许可。英文使用项目现有的 Nunito。标题字库以[实际文字清单](design/studio-entry/headings.txt)为准，新增标题、标签和按钮时检查字形并同步更新。
