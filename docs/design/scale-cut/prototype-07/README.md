# 《一刀两半》第七轮 · 从宇宙到一粒沙

[从宇宙开始](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/universe/) · [从星系开始](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/universe/?start=galaxy) · [从星球开始](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/universe/?start=planet) · [小岛单独试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/) · [上轮记录](../prototype-06/README.md) · [专项交接单](../../../scale-cut-handoff.md)

功能提交 `52f1de8` 已更新至仅所有者可访问的私有开发站第 43 版。站点 49 个文件逐个回读，均与本次构建一致。首页和四个试玩地址匿名访问均返回 401。工作室导航和公开站未改。

这次将原来的两段试玩接起来，第一次能从可观测宇宙一路切到一粒沙。先试一趟「可观测宇宙 → 螺旋星系 → 蓝色星球 → 一座小岛 → 一粒沙」。前四幕切开一次就能深入，愿意多切几刀仍可继续，直到碎块小得无法再分。轻点自己选中的碎片，或按「继续」跟随最大的一块。滚轮看近看远，进入下一幕自动回到原始倍率。沙粒之后暂时回到宇宙。

## 两刀看星球

![从球心斜切，露出明亮内核，两块各占一半](1366-core.jpg)

| [蓝色星球](1366-planet.jpg) | [偏心切开](1366-mantle.jpg) | [再补一刀](1366-chips.jpg) |
| --- | --- | --- |
| ![浅海、云旋与夜侧灯火](1366-planet.jpg) | ![切下 12.4% 的表层，错过亮核](1366-mantle.jpg) | ![再切过球心附近，四块中只有两块露出亮核](1366-chips.jpg) |

海陆、恒星系和内部颜色均为艺术设定。行星直径取类地行星的量级，轨道和放大时间经过压缩。切面按每一刀离球心的距离取样，过球心时能看到完整的亮核，擦过边缘则只露出外层。百分比仍按俯视轮廓面积计算，不能用来推断两块的质量或体积。

## 从选中的地方出发

| 旋臂上的一点光 | 看见行星系统 | 镜头跟上蓝色星球 | 在星球上连切 |
| --- | --- | --- | --- |
| ![选中上半块](390-orbit-210.jpg) | ![经过恒星和几条轨道](390-orbit-1600.jpg) | ![蓝色行星移至中央](390-orbit-2750.jpg) | ![偏心切后再切四块](390-chips.jpg) |
| 选中右下方的海面 | 穿过两层云带 | 靠近海岛 | 重新落刀 |
| ![光点落在右下块](390-descent-210.jpg) | ![从云层中间看到岛](390-descent-1430.jpg) | ![小岛逐渐放大](390-descent-1990.jpg) | ![到达小岛](390-island.jpg) |

- 星系里优先找点击位置附近的亮点，经过约 3.4 秒的镜头抵达蓝色行星。行星系统只在转场出现，让玩家从旋臂直接追到可切的星球。点星球后优先找同一块内偏蓝的海面，约 2.85 秒后抵达小岛。各块共用同一颗星球和同一座岛，选块改变出发点。开启减少动态效果后，两段均缩短为约 0.85 秒。
- [选点](../../../../src/lab/scale-cut/space/anchors.ts)会检查碎块的边界。若暗部或云层里没有合适目标，优先就近落点。凹形碎块的重心可能在轮廓外，遇到这种情况就沿扫描线寻找内部区域。[镜头](../../../../src/lab/scale-cut/space/passage.ts)根据碎块当前姿态和表面高度确定起点。
- [星球与云带生成程序](../../../../scripts/scale-cut/planet.cpp)复用本项目的三维噪声函数。常规构建直接内嵌 WebP。需要重绘时先安装支持 OpenMP 的 g++ 和 ImageMagick，执行 `node scripts/scale-cut/bake-space.mjs`。

## 复测

在 Node.js 24、依赖和 Chromium 已就绪的仓库根目录运行以下命令。

```sh
node scripts/build-scale-cut.mjs
node_modules/.bin/tsc --noEmit
node scripts/scale-cut/check-journey.mjs
node scripts/scale-cut/check-space.mjs
node scripts/scale-cut/check-view.mjs
node scripts/check-scale-cut.mjs
```

[五幕脚本](../../../../scripts/scale-cut/check-journey.mjs)离线载入 `offline/scale-cut/universe/index.html`，在手机 390 × 844 模拟触摸与桌面 1366 × 800 鼠标下走通五幕、重切、点选碎块、分幕入口、减少动态效果和重开。跨幕不请求外部资源。脚本还测试 75 条划线下星系与圆形星球的碎块，1,536 次无候选点的定位均在选中轮廓内。追加 `--proof` 更新本页截图。其余脚本覆盖键盘、滚轮、静音、连续落刀、小岛海滩和内陆晶砂。原小岛入口继续使用 `offline/scale-cut/index.html`。

待真人试玩判断两段镜头是否顺畅、能否看清出发点和目标，以及五幕连玩后是否仍想进入更小尺度。真机帧率和音量尚待体验，微观段与结尾仍未定稿。
