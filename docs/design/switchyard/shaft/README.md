# 锈海快线 · 第五关《排水井》

[私有试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=shaft) · [双泵轮练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=pump) · [八关结构](../plan/README.md) · [关卡逻辑](../../../../src/arcade/switchyard/shaft/well.ts) · [像素画面](../../../../src/arcade/switchyard/shaft/paint.ts)

V70 开放纵向攀登，V71 调整镜头、双泵轮和配乐。第四关《沉箱街》结算后可以带剩余生命、枪和快速弹进入。单独试玩、暂停后重试都从井底三命脉冲枪开始。网页版用上方链接直达，单文件在标题页点「试玩第五关」。

## 从井底攀到井口

![第一道水幕和对面的散射枪](curtain.png)

- 固定台阶从井底向上分 24 层，每层高 56 像素。踩稳才改变镜头目标，镜头平滑起停，保留上一层供失手时回落。跌出画面回到最近的固定落脚点，保留生命和装备。进度条只记最高位置和关底击破进度。
- 金边是固定台阶，青边是升降篮，篮子两端的箭头显示移动方向。四个外侧篮子分别在第 2 至 4、8 至 10、14 至 16、20 至 22 层往返。可以等篮子升起省两跳，也可以走内侧吃补给。
- 第 6、12、18 层在井中换边。粗水幕挡路但不扣命，变细后可以跳过。喷口预先闪红。墙上的守卫与飞行器会锁定射击，悬挂落雷在红虚线处落下，提前向上开火就能打掉。
- 中途依次有机枪、散射枪、快速弹、激光枪和散射枪。被敌弹、落雷或井口水柱击中沿用失去一命及装备的规则。

## 井口双泵轮

![站到发光的泵轮下向上开火](pump.png)

登上井口平台才激活泵轮，沿途敌人和敌弹退场。站到橙红轮芯下方按住上和射击。另一侧先出现虚线和地面预警，随后喷水。两侧每 2.4 秒轮换。三段护环各 9 点耐久，打破一段会立即停喷、泄压半秒，再把弱点换到另一边。泄压期间连发不会穿过下一段护环。

### V71 的三段变化

保留原来的换边打法、27 点耐久、喷水范围和泄压时间。泄压时，两轮中间的箭头指向下一处弱点。每轮 144 帧，以下从第 0 帧计。直接进[双泵轮练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=pump)或在第五关暂停后返回标题，选择「双泵轮练习」。练习从井口三命脉冲枪开始，重试直接回井口。

1. 第一段沿用持续水柱，预警 55 帧，第 55 至 115 帧喷水。
2. 第二段分两次短喷，第 55 至 76 帧和第 93 至 115 帧。预警或喷水期间，可以打中喷口外侧的黄色阀轮。水柱立即停止，两个轮芯都能受到伤害，直到换边或破环。
3. 最后一段会放出一颗沿软管摆到中间的蓄水球。球在第 80 帧收回，随后喷水到第 115 帧。提前打中球会取消本轮喷水，球在 16 帧后撞回轮芯，造成 5 点伤害。可以靠反击打出最后一击。

![第二段的黄色阀轮](valve.png)

![向上开火把蓄水球打回轮芯](return.png)

### 第五关声音

攀登曲[《井壁回声》](../../../../src/arcade/switchyard/bridge/music/riser.mp3)和井口曲[《逆转》](../../../../src/arcade/switchyard/bridge/music/impeller.mp3)由 Sound 生成，分别剪成 32 秒和 12 秒的循环，处理低频与接缝后导出单声道 MP3。井口降低原有环境水声，为开阀泄压和水球回击的提示音留出空间。

## 验证

使用 Node.js 24。固定输入分别走全台阶和首个升降篮路线，持续开火，分别用 1446 和 1444 帧无伤通关，与 V70 一致。单练从三命脉冲枪开局，触发黄阀和反击的回放 422 帧无伤通关。用时仅供回归。浏览器测试用断网 Chromium，含桌面键盘、模拟横竖屏触控和 320 像素宽标题页。尚待真机验证。

```sh
node_modules/.bin/tsc --noEmit
node --test scripts/test-switchyard*.mjs
node scripts/build-switchyard-bridge.mjs
npm run offline:rust-sea
BRIDGE_PUMP=1 node scripts/check-switchyard-bridge.mjs
BRIDGE_PUMP=1 BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs
BRIDGE_SHAFT=1 node scripts/check-switchyard-bridge.mjs
BRIDGE_SHAFT=1 BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs
BRIDGE_STREET=1 node scripts/check-switchyard-bridge.mjs
BRIDGE_STREET=1 BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs
```
