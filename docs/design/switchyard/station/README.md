# 锈海快线 · 02 盐雾车站

第 57 版接通两条轨道，第 59 版在道岔前增加集装箱调度区，在探照灯后增加盐雾隧道。两段都可以在行驶中开火、躲避和接补给。正式关底战留待下一轮。沿用 [A1](../trial/README.md) 的 480 × 270 画幅和[八关结构稿](../plan/README.md)。第一关的难度、复活和关底节奏保持原样。

[直接试玩第二关](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=station)从三条命和脉冲枪开始。[完整第一关](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage)通关后点击「进入第二关」，可带走剩余生命、当前枪和快速弹。携带状态只用一次，第二关重试或刷新后恢复默认。关底练习没有跳关入口。

![道岔和货车](station-fork.png)

## 开车出港

左右键或 A / D 横移，J 持续向前射击，下或 S 趴下，K 跳跃。手机沿用摇杆和射击、跳两个按钮。对齐时菱形信号盘的两侧亮青色。开火击破信号盘就会抬闸，不需要清光炮台。

- 进站的迎面货车能挡枪，横移避让。轨道上的红色投影和车头同宽。
- 集装箱区持续约 14 秒。打断守卫的射击，避开冲车，抵达双锁货闸。横杆连接两个盘，打掉一侧后连杆变青，打掉两侧才会升闸。
- 过闸后有分岔轨道，两个盘任选其一。左线直达探照灯，右线多经过一处侧站，能先射掉右侧灯，再打左盘汇入主线。不拆灯就会在汇合处再次遇到它。
- 探照灯锁定脚下时记录位置，朝那里打出三发扇形弹。趴下能躲子弹。低缆横跨整个车顶，需要跳过。
- 隧道持续约 16 秒，冲车、贴地炮弹和低缆会先后到达。普通红弹可以趴下躲，橙色重炮弹需要横移或跳。
- 出站有两台调车机前后错开，车头能挡住打向中央的子弹。等错车留出空隙再打，或先清理两边的枪。击破中央信号盘后列车驶出车站并结算。

![出站调车机与低缆](station-exit.png)

## 追车战与补给

![集装箱调度区](station-freight.png)

两段路上共有 28 个敌人和 5 架补给机，列车按行驶距离推进，错过的敌人会离场。横穿轨道的敌兵会停步锁定，守卫在挡板后缩身时能挡住子弹。履带冲车会先跟随玩家横移约 0.85 秒，再沿直线撞过来，可以打毁。重炮蓄力时固定瞄准位置，橙色弹丸接近地面。详见[遭遇配置与命中判定](../../../../src/arcade/switchyard/station/convoy.ts)。

击落携带字母的无人机，再移到相应车道接取。集装箱区依次提供 M 机枪、R 快速弹、S 散射枪，隧道提供 F 螺旋火球和 L 激光枪。拾取新枪保留 R 效果，受击后重置为普通脉冲枪。想保留现有武器可避开掉落物。

![隧道第一轮贴地炮击](station-tunnel.png)

单文件 HTML 的标题页点「试玩第二关」可直接进入。点「开始游戏」仍从第一关出发。第二关直达按钮占用原来货台试战的位置，进入关底练习后返回标题仍可选货台。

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

第 59 版的[固定输入](../../../../scripts/switchyard-station-route.mjs)用普通脉冲枪左线约 69.7 秒，右线提前拆灯约 72.1 秒。第 57 版分别为 30.4 和 33.2 秒。断网 Chromium 以键盘跑左线，以 844 × 390 模拟双指触控跑右线并接齐五种补给，后者约 72.6 秒，剩余三条命。390 × 844 复核开局、暂停与重试。单文件从第一关打到登车，验证转场、重试和标题直达。手机真机帧率、音频和多指手感仍待复核。

![模拟手机横屏接到激光和快速弹](station-supply-3405.png)
