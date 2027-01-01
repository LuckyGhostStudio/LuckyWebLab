# 独立交付与验收

LuckyWebLab 提供作品入口。每件作品都要能单独启动，保留正常操作和结果，放到任意目录或另一网站也能用。代码可以复用公共组件。现有作品均支持打成单文件 HTML。以后采用其他技术时，独立交付包也可以自带必要资源。

## 从源码取回

在开发分支安装依赖后运行 `npm run offline:works`，每份文件位于 `offline/works/`。直接取走其中任何一份即可。不要把目录中早期作品的存在视为重新上架决定。网站预览、Windows 桌面程序和 Lively 壁纸包各有自己的构建路径。

| 文件 | 作品 | 实现 |
| --- | --- | --- |
| LowTide.html | 退潮以后，含关卡开场、赶海日历、两章十六关、小卖部和两段收工尾声 | [游戏组件](../src/arcade/low-tide/LowTide.tsx)与 [tide.html](../tide.html) |
| KoiGarden.html | 水庭，独立网页水面 | [壁纸本体](../src/wallpapers/koi-garden/index.html)，设置成 Windows 桌面见[独立版说明](../windows/README.md) |
| Compare.html | 画风对照镜，保留两轮画册与内部取色，仅供评审 | [画册与对比](../src/standalone/Compare.tsx) · [内部样例](../src/standalone/concepts.ts) |
| Palette.html | 图片取色器，与网站共用三张成品图，可读本地图片 | [取色](../src/studio/Palette.tsx) |
| Orbit.html · Pond.html · Beats.html | 星际喵喵、口袋锦鲤池、像素节拍机 | [已下架的六件原型](../src/labs/) |
| Pixels.html · Light.html · Focus.html | 方格画室、彩虹制造所、番茄专注屋 | [已下架的六件原型](../src/labs/) |
| KoiPond.html · KoiLeap.html | 互动鱼池实验、鲤跃 · 逐光 | [历史独立原型](../prototypes/README.md) |

[生成脚本](../scripts/offline.mjs)复用站内实现，独立入口在 [src/standalone](../src/standalone/)。单文件不加载站点导航、统计、Service Worker 或外部 CDN。浏览器是否提供本地持久化和剪贴板权限会影响跨次保存及复制。本地分享链接只在有对应在线地址时才有意义。

画风对照镜在本地开发服务中可通过 `/work.html?compare` 单独检查。它自己的 `#/lab/A`、`#/arcade/gold/E` 和 `#/tools/F` 仍可用。工作室不会链接此入口，部署包不含该页面或 A 至 G 样例。

《退潮以后》也可用 `npm run offline:tide` 单独导出到 `offline/LowTide.html`。游戏自带图标、WebP 素材、画布绘制、手写字体子集与许可，以及实时合成的音乐和音效。工作室负责页头、标题和返回链接。独立入口没有路由参数或站点资源依赖。重新打包美术的方法见[定稿目录](design/README.md)。

验证时直接读取本轮命令的输出路径。单独导出不会刷新 `offline/works/LowTide.html`。回放前先检查版本特征，例如 V20.1 标题页的 `.tide-bracket`，以免把旧包的结果计入本轮。

### 会话中交付试玩页面

工作室在线试玩可用[私有开发站](studio.md#私有开发站)。离线版用 `npm run offline:studio` 生成 `offline/LuckyWebLab-Studio.html`。需要独立游戏时用上面的 `offline:tide`。检查导出文件后，直接给出会话中可点击的 HTML 文件。不要用依赖开发服务的源码页代替。

### 开发分支自动检查与归档

[Low Tide playtest](../.github/workflows/low-tide.yml) 只在 `studio-paper` 的游戏、站内承载和相关检查发生改动时运行。提交使用 `[CF-Pages-Skip]` 前缀可跳过 Cloudflare 部署并保留测试。工作流不发布网站，检查构建、全套 Playwright、独立作品与断网打开本地文件后，把 `LowTide.html` 和 `LuckyWebLab-Studio.html` 放到同一份 ZIP 中，作为自动检查产物保留 30 天。会话中不发送 ZIP 或 Actions 下载链接。

## 每次新增或变更作品

- 一般同时接好独立入口和网站入口。[《一刀两半》](scale-cut-handoff.md)和[童年游戏厅第二作](contra-handoff.md)按已确认的分工先完成独立作品，再由网站会话接入。
- 游戏的标题、控制、暂停、结算和商店都由作品自己负责。站内若用弹层，限定在作品区域，确保用户随时能返回。独立页不能留下通向空路由的按钮。
- 用 `npm run test:works` 重建后逐份检查。[离线检查](../scripts/check-works.mjs)为每一份 HTML 新建断网 Chromium 上下文，仅载入该文件的内容，执行代表性操作，检查异常与额外请求。有些受管理的浏览器会禁止打开 file URL，因此脚本使用页面内容测试。GitHub Actions 另用文件路径检查两份试玩导出。此测试不代替双击体验、真机触摸、系统保存权限或 Windows 桌面测试。
- 站内再跑 `npm run build` 和 `npm test`，检查桌面与手机、站点返回、路由切换、输入焦点、定时器与音频清理。正式目录仍只构建当前公开的内容。

## 锈海快线

在 Node.js 24 下运行 `npm run offline:rust-sea`，生成 `offline/RustSea-01.html`。每次更新私有试玩版，都从同一份源码导出并验证这一份 HTML，按私有站版本号命名后直接交付，例如 `RustSea-V97.html`。标题页点「开始游戏」进入第一关《拆船滩》。八关共用八条命，左上角一排像素心从右向左逐颗变灰。通关后带剩余生命、武器和快速弹进入下一关。V95 取消主动重试。生命耗尽后，[经典整局可续关两次，每次三颗心，轻松不限次数，每次四颗心](design/switchyard/plan/README.md#v95-整局续关)。续关从本关起点拿脉冲枪出发，不带快速弹。确认返回标题或刷新后从头开始。第八关通关后可以从头再玩。手机首次默认轻松，电脑首次默认经典。难度只在标题页选择，手机的自动或手动射击也可在暂停时切换，分别保存。轻松模式掉命保留当前枪，失去快速弹，复活后保护 3 秒。V89 前 1.5 秒闪烁，后 1.5 秒用淡青色轮廓表示保护仍在。V88 轻松模式每关有三个投放点，剩余一至三颗心时在下一有效投放点必出。碰到红心箱能补一颗心，最多八颗。每次挑战本关最多出一箱，满命时不出箱。续关保留拾取记录，每关最多补一颗，整局最多补四颗。触屏首次默认自动射击。准星为射击键，腾空人形为跳跃键。半浮动摇杆支持从圆盘外滑入，金色箭头显示识别方向，松手回到保存的位置。浏览器限制本地存储时，开关和键位只在本次打开期间生效。

V96 在标题和整局结算的右上角增加「战绩」。[经典和轻松分别记录最佳通关](design/switchyard/plan/README.md#v96-整局战绩)，不上传成绩。浏览器限制本地存储时，最高成绩仅在当前页面内保留。网页、不同浏览器和离线文件之间不主动同步记录。

V93 内嵌标题曲《落日发车》，点击扬声器可[分别调节音乐、游戏音效和环境声](design/switchyard/bridge/README.md#v93-标题曲与声音设置)。V94 可点按音量条、拖动滑块或使用两侧加减按钮。V97 [调整八关音乐与连射的音量平衡](design/switchyard/bridge/README.md#v97-战斗混音)，保留已存设置。浏览器可能要求先操作标题才能播放音乐。

玩家版没有选关和练习按钮，旧版 HTML 保留各自发布时的关序和操作。脚本、样式、字体、远景、配乐和音效随文件提供。独立网页用 `node scripts/build-switchyard-bridge.mjs` 构建。开发选关和美术对照见[单独构建方式](design/switchyard/plan/README.md#v92-正式闯关入口)。

运行 `BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs`，在断网 Chromium 中读取导出文件，拦截外部请求，检查标题、开局和暂停返回。分别加 `BRIDGE_CAMPAIGN=1`、`BRIDGE_CAMPAIGN=easy` 回放键盘经典和模拟触屏轻松八关。
