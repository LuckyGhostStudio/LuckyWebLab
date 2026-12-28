# 第四关 · 锅炉腹地

[私有试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=boiler) · [炉门练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=furnace) · [八关结构稿](../plan/README.md)

V72 首版，V73 调整四次过闸和中段轧机，V75 修复轧机提前放行和侧炮被毁后继续开火。第三关《排水井》通关后点「进入第四关　锅炉腹地」，带入剩余生命、武器和快速弹。也可以在单文件标题点「04 锅炉腹地」，进入后暂停回标题可选「炉门练习」。直接进入和重试都从三命脉冲枪开始。

## 输煤带

沿用第二关的横移、跳跃和射击。A、D 或左右键横移，J 向前开火，K 跳，下键趴下。手机按住射击滑向跳可以跳射。地面箭头指向远端连杆的射击位置，对齐后变青。

![跳过锁定在左侧的蒸汽](steam.png)

1. 第一扇闸只有一根连杆。青色盾牌煤斗横穿输煤带，能截住来弹和蒸汽，也会挡低处枪火。等它移开或跳射都能打到远处的红芯。
2. 第二扇闸要分别去左右两侧射击。喷口提前 56 帧锁定位置，青色虚线预示喷汽时有煤斗遮挡，红色表示需自行避让。可以横移、跳过或打坏近处喷口。趴下只能避开飞弹。
3. 输煤带加速。跳过三根灼热横杆或打断锁扣，从缺口穿过去。三枚锁扣都要打断才能过闸。按左、右、中的顺序能捡到机枪、快速弹和散射枪。
4. 双喷口交替锁定，站在左侧平射会先打坏近处喷口。跳起来可以越过它打后面的连杆。
5. 穿过双喷口，炉门从远处靠近。看闸门灯光换位，逐根打断连杆。

## 从闸门进入轧机

V72 的中段持续 8.5 秒，横杆和来弹直接从空轨道出现，没有可射击的目标。离开时还会多出一扇空闸。V73 保留原来的横杆速度、到达时间和补给位置，补上投放横杆的轧机。

![轧机正在装填第二根横杆，中央的黄铜锁扣已经可以射击](press.png)

三根横杆的黄铜锁扣依次在左、中、右。锁扣出现就能打，初始枪三发能打断。横杆出炉后保留锁扣剩余耐久。断口两端亮青灯，站在中间就能穿过。其余位置仍需跳跃。为了拿右路快速弹，也可以放弃走中央缺口，继续朝右跳。

![中路已经打通，右侧快速弹即将到达](belts.png)

V75 保留原有 8.5 秒的输送时间。如果还有锁扣没打断，轧机会把它们挂回原来的位置，保留剩余耐久。地面箭头标出补射位置，打断最后一枚就开闸。补射时不会追加横杆或来弹。

![右锁扣已击破，左、中两枚仍需补射](locks.png)

双闸的侧炮连接同侧连杆，轧机侧炮连接同侧锁扣。炉门两侧的连杆和喷口都能切断同侧炮火。炮口红灯熄灭后，来自该炮口的在途飞弹也会消散。另一侧按原来的时机开火。

四次过闸时，输煤带逐渐提速再减速。煤斗滑出，喷口收回，旧闸升起后就能看到下一段。离开轧机时直接穿过机架，进入双喷口。玩家可以继续横移、跳跃和开火，在途子弹跨段保留。下一段的攻击计时从抵达后开始。

![轧机抬起，后方已能看到双喷口和煤斗](approach.png)

[初代家用机版玩法调研](../../../contra-research.md)中，两次纵深基地分别在第二、四关，第六关是横版能量区。V74 把两段纵深射击放到第二、四关。第二关侧重选线和追车，第四关保留同一套纵深操作，侧重移动掩体和打出通路。

## 炉门

![炉门泄压，散射枪同时覆盖左喷口与中央连杆](furnace.png)

连杆按中、左、右依次解锁，每根 11 点耐久。五格灯在开门前半秒依次点亮。亮出红芯时可以打，击破后换杆至少用半秒。每轮 202 帧，正常开门 104 帧。每打掉一侧喷口，这一侧就停止喷汽，炉门提前 22 帧开、延后 22 帧关。也可以保留两侧喷口，在煤斗后跳射。两种打法都能用初始枪完成。

沿途曲[《炉膛脉冲》](../../../../src/arcade/switchyard/bridge/music/stoker.mp3)循环 32 秒，炉门曲[《三联杆》](../../../../src/arcade/switchyard/bridge/music/piston.mp3)循环 16 秒。两首均用 Sound 原创生成，另有输煤带滚轮声、喷汽声、挡弹和泄压反馈。击破第三根连杆后接通关短曲。

## 验证

在仓库根目录用 Node.js 24 运行。浏览器检查使用本地构建并断网，设置 `BRIDGE_SHOTS` 为已有目录可保存截图。

```sh
node_modules/.bin/tsc --noEmit
node --test scripts/test-switchyard*.mjs
node scripts/build-switchyard-bridge.mjs
npm run offline:rust-sea
BRIDGE_BOILER=1 node scripts/check-switchyard-bridge.mjs
BRIDGE_BOILER=1 BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs
BRIDGE_SHAFT=1 node scripts/check-switchyard-bridge.mjs
BRIDGE_SHAFT=1 BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs
BRIDGE_STATION=1 node scripts/check-switchyard-bridge.mjs
BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs
```

[固定输入](../../../../scripts/switchyard-boiler-route.mjs)按每秒 60 帧回放。整关两种走位分别为 2285 和 2135 帧，炉门单练直打 749 帧、先拆左喷口 721 帧，均保留三命。仅供回归，真机触控、手感与音量待评审。
