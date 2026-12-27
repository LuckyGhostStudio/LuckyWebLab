# 锈海快线 · 02 盐雾车站

第 57 版完成第一轮纵深射击试玩。先看车顶横移、选线和跳缆能否凭画面判断，再决定要加多少遭遇。沿用 [A1](../trial/README.md) 的 480 × 270 画幅和[八关结构稿](../plan/README.md)。第一关的难度、复活和关底节奏保持原样。

[直接试玩第二关](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=station)从三条命和脉冲枪开始。[完整第一关](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)通关后点击「进入第二关」，可带走剩余生命、当前枪和快速弹。携带状态只用一次，第二关重试或刷新后恢复默认。关底练习没有跳关入口。

![道岔和货车](station-fork.png)

## 开车出港

左右键或 A / D 横移，J 持续向前射击，下或 S 趴下，K 跳跃。手机沿用摇杆和射击、跳两个按钮。对齐时菱形信号盘的两侧亮青色。开火击破信号盘就会抬闸，不需要清光炮台。

- 进站的迎面货车能挡枪，横移避让。轨道上的红色投影和车头同宽。
- 岔道两个盘任选其一。左线直达探照灯，右线多经过一处侧站，能先射掉右侧灯，再打左盘汇入主线。不拆灯就会在汇合处再次遇到它。
- 探照灯锁定脚下时记录位置，朝那里打出三发扇形弹。趴下能躲子弹。低缆横跨整个车顶，需要跳过。
- 出站有两台调车机前后错开，车头能挡住打向中央的子弹。等错车留出空隙再打，或先清理两边的枪。击破中央信号盘后列车驶出车站并结算。

![出站调车机与低缆](station-exit.png)

## 制作与复核

[远景原画](harbor.png)由图像生成工具制作，打包用 WebP。轨道、列车、角色、火力和升闸由 [Canvas 绘制](../../../../src/arcade/switchyard/station/paint.ts)。[战斗逻辑](../../../../src/arcade/switchyard/station/rail.ts)在横向位置、前向距离和高度上做判定，再投影到画面。声音暂用第一关现有的原创沿途、关底和过关曲，增加随车速变化的车轮撞轨声。

在仓库根目录用 Node 24 运行以下检查。

```sh
node_modules/.bin/tsc --noEmit
node --test scripts/test-switchyard*.mjs
node scripts/build-switchyard-bridge.mjs
BRIDGE_STATION=1 node scripts/check-switchyard-bridge.mjs
npm run offline:rust-sea
BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs
```

[脉冲枪无伤输入](../../../../scripts/switchyard-station-route.mjs)走左线约 30.4 秒，走右线并提前拆灯约 33.2 秒。时间来自固定输入，尚未测量初见通关时间。断网 Chromium 以键盘跑左线，以 844 × 390 模拟触控跑右线，390 × 844 复核开局、暂停与重试。单文件从第一关打到登车，验证转场与重试。手机真机帧率、音频和多指手感仍待复核。

![模拟手机横屏](station-touch-844.png)
