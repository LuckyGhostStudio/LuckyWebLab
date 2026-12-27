# 第四关 · 沉箱街

[私有站试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=street) · [离线版](../../../standalone.md#锈海快线) · [八关设计稿](../plan/README.md)

第 67 版首次开放。第三关完整通关后可带剩余生命、武器和快速弹进入。标题直接试玩或重试时用脉冲枪、三条命。第四关暂用第一关已有的原创音乐、海浪和武器音效。

## 屋顶和水路

![屋顶线越过喷火口](roof.png)

沉箱街横向连成一段，潮水约 7.1 秒起落一次。橙边是屋顶，青边是浮台。13 处喷火口先冒火星再喷火，贴近水面的 4 处会被涨潮浇灭。高处可以拿到 M、S、R、L、F。落入水中仍能斜射，按下潜水时收枪。

![横屏触控从水炮下方游过](dive.png)

水面下可以躲过炮火。五道通电拦网向下伸进水中，需要跳出水面越过。水中按跳就能起跳，斜下潜行时不必先松开方向。在屋顶仍按下加跳落到下层。

## 进水阀

![浮箱挡在岸炮前](pump.png)

阀门和岸炮共用一个旋转红芯。浮箱升起后挡住双方的低位射击，退潮时能站在最后一段屋顶直接打红芯。红芯受损过半后，齐射由三发变五发。当前是第一版关底，先验证开火和躲避的时机。

## 验证

在仓库根目录执行以下命令。固定输入保持三条命，屋顶线约 42 秒，水路约 57 秒。这是回归测试用时，玩家首次通关时长待试玩。

```sh
node --test scripts/test-switchyard*.mjs
node scripts/build-switchyard-bridge.mjs
BRIDGE_VIADUCT=1 node scripts/check-switchyard-bridge.mjs
BRIDGE_STREET=1 node scripts/check-switchyard-bridge.mjs
npm run offline:rust-sea
BRIDGE_FILE=offline/RustSea-01.html BRIDGE_STREET=1 node scripts/check-switchyard-bridge.mjs
```
