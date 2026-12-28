# 第七关 · 走锚甲板

[整关试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=anchor) · [双卷扬机练习](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=drums) · [八关结构稿](../plan/README.md)

V76 首版。从《沉箱街》结算进入，带入剩余生命、枪械和快速弹。单文件标题点「07 走锚甲板」，进入后暂停、返回标题可选「双卷扬机练习」。直达、单练和重试从三命脉冲枪开始。

## 从沉箱街登船

方向键或 WASD 移动和瞄准，J 开火，K 跳跃。第一段钢缆前可以跳上高台拿机枪。接近绞盘时，看钢缆上方的五格灯和左右箭头。黄灯亮起后有 48 帧预警，红缆持续 27 帧。贴地的缆要跳过，两根稍高的缆也可以原地趴下躲开。高台沿途另有散射枪、快速弹和激光枪。

![越过绷紧的第一道钢缆](wire.png)

两辆青色运锚车停在断口等人。上车后会自动驶向对岸，可以站住射击，也可以持续向右跑。第二辆车经过一道悬闸，朝红色底座射击或松开方向键再按下趴过。跳离车面后要看准落点。落海复活会回到岸边，没过岸的车也会归位。

![第二辆运锚车驶出，射击击破前方悬闸](cart.png)

## 双卷扬机

左右卷扬机各有 16 格耐久，轮流露出红芯。看准亮起的一边，转身平射。钢缆只扫本侧甲板，可以换边，或在最后一格灯亮起时跳射。上轮黄销出现十字时，斜射打中就能卸掉本轮拉力，钢缆收回、黄销变青，红芯保持开放到本轮结束。

![左轮拉紧钢缆，右轮仍被护板覆盖](drums.png)

先拆哪一边都可以。被摧毁的一侧停机，留下安全落脚点。余下的卷扬机交替升降，低位平射，高位可跳射或等它落下。两台全部击破才结算。沿途曲《带缆出港》循环 32 秒，关底曲《对拉》循环 16 秒，均用 Sound 原创生成。

## 回归检查

Node.js 24 下运行下列命令。浏览器测试禁用网络。设定 BRIDGE_SHOTS 为已有目录可保存截图。

```sh
node_modules/.bin/tsc --noEmit
node --test scripts/test-switchyard*.mjs
node scripts/build-switchyard-bridge.mjs
npm run offline:rust-sea
for test in ANCHOR STREET ORDER BOILER; do
  env BRIDGE_$test=1 node scripts/check-switchyard-bridge.mjs
  env BRIDGE_$test=1 BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs
done
```

[固定输入](../../../../scripts/switchyard-anchor-route.mjs)以每秒 60 帧回放，整关 2225 帧、脉冲枪单练 460 帧，均保留三命。另有[机关和复活测试](../../../../scripts/test-switchyard-anchor.mjs)。真机触控、初见难度和音量仍待评审。
