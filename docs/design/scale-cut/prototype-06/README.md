# 《一刀两半》第六轮 · 星尘边缘和滚轮缩放

[宇宙与星系](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/universe/) · [小岛与沙粒](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/) · [上轮试玩](../prototype-05/README.md) · [专项交接单](../../../scale-cut-handoff.md)

功能提交 `c4cf95e` 已更新到私有开发站第 41 版。回读 49 个站点文件均与部署构建一致。匿名访问首页与两个试玩入口均返回 401。

秦线线觉得螺旋星系的边缘像「背景没抠干净」，也想用滚轮自由看近看远。下图左边是第五轮，右边是本轮。均为独立页面离线截图，使用相同的视口与镜头位置。

![星系边界对照，左侧有蓝色描边，右侧的旋臂向外逐渐稀疏](edge.jpg)

![切开前后两版使用同一条刀线，均得到 50.8% 和 49.2%](edge-cut.jpg)

## 看近和看远

- 在画面上向上滚放大，向下滚缩小。范围为 0.6 倍至 3 倍，指针附近的细节保持在原处。偏移有边界，以免把整块移出屏幕。Ctrl 或 Command 加滚轮仍交给浏览器。
- 右上角倍率按钮还原视图，保留切痕。右侧原来的重开按钮回到第一幕。放大后可以继续切，也可以点选碎片深入。物体超出窗口时可划到窗口边缘完成切割。进入下一幕回到原始倍率。
- 两段试玩共用滚轮逻辑。此次保留触屏的单指划动和轻点操作，未增加双指手势。
- 实测画面包括[原始倍率](galaxy.jpg)、[放大到 3 倍](magnified.jpg)和[放大后切开，再还原视图](split.jpg)。

## 实现与复测

[程序绘制的星系](../../../../scripts/scale-cut/galaxy.cpp)原先在外圈补了一条连续的蓝带，页面沿着计分轮廓截断它，再加整圈外发光。本轮由各处的气体分布和星光强度生成透明度。[网格](../../../../src/lab/scale-cut/space/model.ts)外圈的厚度随星尘一起减小，切口仍沿实际刀线显现。平分沿用原始二维轮廓，淡出的辉光、当前缩放倍率和断面都不参与面积计算。

[缩放视图](../../../../src/lab/scale-cut/view.ts)用画面坐标记录位移和倍率，只移动绘图层。手势按当前画面的实际边界映射回模型。占比标签单独定位，字号保持不变。拖动切线时锁定视图，转场从放大后的选点出发。

在 Node.js 24 下从仓库根目录执行，已安装依赖时跳过第一步。常规构建直接使用仓库中的透明 WebP。修改发光算法时可先按上轮说明执行 `node scripts/scale-cut/bake-space.mjs`。

```sh
npm ci
node scripts/build-scale-cut.mjs
node_modules/.bin/tsc --noEmit
node scripts/scale-cut/check-view.mjs
node scripts/scale-cut/check-space.mjs
node scripts/check-scale-cut.mjs
```

[滚轮复测脚本](../../../../scripts/scale-cut/check-view.mjs)覆盖指针锚点、浏览器快捷键、两幕间选块、3 倍下滑至屏幕边缘、保留分数还原视图和重开。追加 `--proof` 更新三张页面截图。两张对照图分别从第五轮和第六轮构建的 1420 × 950 视口截取星系画布，以同一条斜线复现结果。浏览器自动化使用 Chromium，触屏为模拟输入。实际滚轮速度、触控板灵敏度和真机帧率仍需体验。
