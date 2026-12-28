# 锈海快线 · 第五关《排水井》

[私有试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=shaft) · [八关结构](../plan/README.md) · [关卡逻辑](../../../../src/arcade/switchyard/shaft/well.ts) · [像素画面](../../../../src/arcade/switchyard/shaft/paint.ts)

V70 是第一版可通关的纵向攀登。第四关《沉箱街》结算后可以带剩余生命、枪和快速弹进入。单独试玩、暂停后重试都从井底三命脉冲枪开始。网页版用上方链接直达，单文件在标题页点「试玩第五关」。

## 从井底攀到井口

![第一道水幕和对面的散射枪](curtain.png)

- 固定台阶从井底向上分 24 层，每层高 56 像素。踩稳才改变镜头目标，保留上一层供失手时回落。跌出画面回到最近的固定落脚点，保留生命和装备。进度条只记最高位置和关底击破进度。
- 金边是固定台阶，青边是升降篮。四个外侧篮子分别在第 2 至 4、8 至 10、14 至 16、20 至 22 层往返。可以等篮子升起省两跳，也可以走内侧吃补给。
- 第 6、12、18 层在井中换边。粗水幕挡路但不扣命，变细后可以跳过。喷口预先闪红。墙上的守卫与飞行器会锁定射击，悬挂落雷在红虚线处落下，提前向上开火就能打掉。
- 中途依次有机枪、散射枪、快速弹、激光枪和散射枪。被敌弹、落雷或井口水柱击中沿用失去一命及装备的规则。

## 井口双泵轮

![站到发光的泵轮下向上开火](pump.png)

登上井口平台才激活泵轮，沿途敌人和敌弹退场。站到橙红轮芯下方按住上和射击。另一侧先出现虚线和地面预警，随后喷水。两侧每 2.4 秒轮换。三段护环各 9 点耐久，打破一段会立即停喷、泄压半秒，再把弱点换到另一边。泄压期间连发不会穿过下一段护环。

沿用第四关的《浮灯》《压差》和水声，增加升降篮运行声与喷水声。后续先看水幕开合、落脚手感与泵轮换边的辨识度，再决定专属声音和关底变化。

## 验证

使用 Node.js 24。固定输入分别走全台阶和首个升降篮路线，持续开火，约 24 秒无伤通关。用时仅供回归。浏览器测试用断网 Chromium，含桌面键盘、模拟横竖屏触控和 320 像素宽标题页。尚待真机验证。

```sh
node_modules/.bin/tsc --noEmit
node --test scripts/test-switchyard*.mjs
node scripts/build-switchyard-bridge.mjs
npm run offline:rust-sea
BRIDGE_SHAFT=1 node scripts/check-switchyard-bridge.mjs
BRIDGE_SHAFT=1 BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs
BRIDGE_STREET=1 node scripts/check-switchyard-bridge.mjs
BRIDGE_STREET=1 BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs
```
