# 第八关 · 领航室

[整关试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=pilot) · [转向舵轮练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=helm) · [八关结构稿](../plan/README.md)

V78 首版。从《走锚甲板》结算进入，带入剩余生命、枪械和快速弹。离线版标题点「08 领航室」，进入后暂停、返回标题可以单练转向舵轮。直接选关、单练和重试从八命脉冲枪开始。

## 沿驾驶窗突入

方向键或 WASD 移动和瞄准，J 开火，K 跳跃。地上的喷口亮起时准备跳，天花板的喷口亮起时可趴下通过或等它停。三扇舱门挡住双方火力，平射底部红芯就能开门。被门挡住时留意上方的闪灯，追兵会从门前冲出。

![第一扇舱门和低位喷口](door.png)

## 转向舵轮

每轮先清掉贴地冲过来的小车。看虚线高度和白色箭头，第一枚锁销要跳过低扫，第二枚要趴下躲高扫。第三枚交替出招，回正后还会再放一辆车。

![低扫预警时左上方黄栓发亮](warning.png)

可以等扫臂过去再平射最下方的红芯，也可以靠近后斜向上打亮起的黄栓，让扫臂停下并提前露出红芯。每枚锁销各有 12 格耐久，损坏后变成青色空座。换命保留舵轮进度，三枚全破才结算。

![舵轮回正后，底部红芯可用普通枪平射](core.png)

整关结束时，驾驶窗向两侧打开，港口离开视野，船头转向外海。单练只显示击破结算。沿途、关底和尾声使用三段原创配乐，前两段分别循环 32 秒和 20 秒，尾声播放一次。

![尾声，船头驶向外海](sea.png)

## 回放

- [机制](../../../../src/arcade/switchyard/pilot/helm.ts)和[绘制](../../../../src/arcade/switchyard/pilot/paint.ts)按 480 × 270 逻辑画面运行。
- 在 Node.js 24 运行 `node --test scripts/test-switchyard-pilot.mjs scripts/test-switchyard-viewport.mjs`。按每秒 60 帧，[整关回放](../../../../scripts/switchyard-pilot-route.mjs)含尾声 3121 帧，单练 1153 帧。
- 构建后分别用 `BRIDGE_PILOT=1`、`BRIDGE_ANCHOR=1`、`BRIDGE_ORDER=1` 运行 `node scripts/check-switchyard-bridge.mjs`，检查整关和练习、第七关接续、八关入口。加上 `BRIDGE_FILE=offline/RustSea-01.html` 验证离线文件。
