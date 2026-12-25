# 锈海快线 · A1 与 A2 单人试玩

[项目交接](../../../contra-handoff.md) · [开发路线](../../../contra-roadmap.md) · [第二轮概念](../rust-sea/README.md) · [V1 操作](../README.md) · [绘制源码](../../../../src/arcade/switchyard/trial/)

**已选 A1 像素风。** 秦线线反馈“A2有点AI味道；A1的像素风感觉不错”。此处保留 V1 练习场的两种画法，路线、输入、出弹速度、动作判定、音效和终点相同。下一步见[第一关设计草案](../first-stage.md)。

**首次交付**　源码 `1084be6`，私有站第 35 版。新增 6 个文件，第 34 版全部 38 个文件未动。授权回读 44 个静态文件与构建一致，匿名访问首页、四个独立入口和抽查的 A2 远景均返回 401。未更新正式站。

## 怎么试

私有站的 `/rust-sea/` 和 `/rust-sea/#A1` 默认打开 A1 硬派像素。`/rust-sea/#A2` 仍可回看分层绘景。两个入口使用同一个下载包和同一局游戏状态。

- 点右上角 A1、A2 或用键盘 1、2 选择。Q 在两稿间切换。空中切换不会重开，也能按暂停后定格比较。Esc 或 P 暂停，暂停时可重新开始。
- 方向键或 WASD 移动和瞄准，J 射击，K 跳。下趴伏，下加跳穿过脚下平台。手机摇杆配合跳、射击，可同时按住。建议先横屏。
- 先走下层，看到红色虚线就趴下。再走上层拿青色散射枪。看看哪一版更容易辨认来弹、落点和武器。最后打掉闸锁。
- 开玩或切换画风一秒后，FPS 约每秒更新一次，计数来自绘制回调，逻辑仍以 60 Hz 推进。它不能判断屏幕实际展示了几帧。建议在同一手机上连续跑几轮，看散射密集时的掉帧、触控和发热。

## 同一帧切换

以下是浏览器加载构建产物后的游戏截图。回归脚本使用模拟时钟，截图里的帧率数字不能当作手机测量。

![A1 硬派像素](jump-A1.png)

![A2 分层绘景](jump-A2.png)

[手机横屏模拟](A2-844.png) · [手机竖屏模拟](A1-390.png) · [定格切换](pause.png) · [低姿躲弹](duck-A2.png)

## 美术和运行方式

- 两版共用 [V1 的输入与界面逻辑](../../../../src/arcade/switchyard/main.ts)和[物理与战斗](../../../../src/arcade/switchyard/world.ts)。[独立构建](../../../../scripts/build-switchyard-trial.mjs)只给本入口换绘制器、标题和画风按钮。用户切换时在当前逻辑帧重画。没有接入公开站。
- A1 在 480 × 270 逻辑网格上绘制，人物五官、枪械、地面哨兵和甲板强调像素轮廓。A2 触屏或小窗口使用 960 × 540，较大桌面窗口使用 1440 × 810。码头、吊车、悬钩、甲板支架和前景使用不同滚动速度。远处的船坞属于静态绘景，尚未做迈步动作。
- 主角由 Canvas 分层绘制，八组跑步腿姿，单独处理翻滚、握枪、瞄准和趴伏。地面哨兵沿用 V1 的固定站位。A2 把四足机轮廓收窄，使装甲主体靠近 22 个单位的受弹范围，炮管和爪尖不额外增加判定。它有蓄力和后坐姿势，尚无行走动画。
- [像素远景](A1.png)与[绘景远景](A2.png)分别基于上一轮 A1 和 A2 拉远概念，用 ImageGen 生成无前景原件。[提示词](backgrounds.json)留档。原件由 FFmpeg 以 libwebp 质量 91、压缩级别 6 编码。两版同时加载，切换无需再请求资源。
- [四足机图集](../../../../src/arcade/switchyard/trial/assets/breaker.webp)在开发时用 [GLB](../rust-sea/study/breaker.glb) 导出 8 帧，约 37 KB。运行时只有二维素材和 Canvas，未打包 Three.js、GLB 或实时三维光照。六个发布文件合计约 762 KB，按文件字节数计算。

## 复测

在仓库根目录使用 Node.js 24，按锁文件安装依赖。已提交生成的图集，日常打包不需要安装 Three.js。

```sh
node scripts/build-switchyard-trial.mjs
node scripts/check-switchyard-trial.mjs
node --test scripts/test-switchyard.mjs
node_modules/.bin/tsc --noEmit
```

[专项回归](../../../../scripts/check-switchyard-trial.mjs)使用 Chromium 断网加载实际构建。覆盖空中切换、持枪切换、暂停定格、失焦、失败、重开、两版普通枪通关和触屏同时移动跳射。模拟尺寸包括 844 × 390、390 × 844、320 × 568、740 × 360、640 × 320、568 × 320、932 × 430。设置 `RUST_SHOTS` 为截图目录后，主画面输出 A1.png、A2.png，对应本目录的 jump-A1.png、jump-A2.png。不要将输出目录指向原画目录。

Sites 实时预览中继在启动时超时，未完成该预览的现场浏览器复核。仍待 iOS 和 Android 真机试玩。需要重做图集时，用与[模型验证](../rust-sea/README.md#怎样复测)相同的临时 Three.js 目录执行以下命令。

```sh
THREE_ROOT="$scratch/node_modules/three" node docs/design/switchyard/trial/bake.mjs
```
