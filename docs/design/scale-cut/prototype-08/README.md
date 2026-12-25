# 《一刀两半》第八轮 · 沙粒里面的光

[从沙粒开始](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/universe/?start=grain) · [石英晶格](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/universe/?start=quartz) · [硅原子](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/universe/?start=atom) · [从宇宙开始](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/universe/) · [上轮记录](../prototype-07/README.md) · [专项交接单](../../../scale-cut-handoff.md)

功能提交 `a0bf7e9` 已更新至私有站第 45 版，只有所有者可访问。回读全部 49 个站点文件均与本次部署构建一致，匿名访问首页与本作各入口均返回 401。工作室与公开站未变。

秦线线同意从第五幕的沙粒继续深入。本轮选取一粒以石英为主的沙，为原来的五幕加上两个能自由连切的微观尺度。七幕都能重切、滚轮缩放和多次切割。硅原子目前是最后一幕，切开后可回到宇宙。保留[原小岛与沙粒短版](https://luckyweblab-dev.peachybaron512.chatgpt.site/scale-cut/)，方便单独试地形。

## 从沙粒进入石英

| 点上方碎片 | 晶格显现 | 六边形窗口分离 | 金色硅与蓝色氧 | 斜切平分 |
| --- | --- | --- | --- | --- |
| ![选中沙粒](390-into-210.jpg) | ![放大选中的点](390-into-1240.jpg) | ![聚焦中间的晶格](390-into-1970.jpg) | ![石英晶格](390-quartz.jpg) | ![两块各占一半](390-split.jpg) |

[石英图案](../../../../src/lab/scale-cut/quartz.ts)按 α 石英的近似晶格参数排布硅和氧，在一小段深度内作倾斜投影。晶格的六边形观察窗宽约 1.6 纳米，玻璃边缘、配色、原子大小、断面和窗口重复排列均为视觉示意。切的是这个观察窗的投影。原子个数和成键情况不参与评分。

## 从一颗金色的硅进入电子云

| 点右下碎片的硅 | 金色光点放大 | 电子云展开 | 硅原子示意 | 偏心切开 |
| --- | --- | --- | --- | --- |
| ![切成四块后选点](390-within-210.jpg) | ![追踪金色光点](390-within-1150.jpg) | ![电子云展开](390-within-2210.jpg) | ![硅原子](390-atom.jpg) | ![偏心切开电子云](390-cloud-cut.jpg) |

优先选同一块中靠近点击位置的硅。极薄碎块可能看不到金色圆点，仍能从碎块内部放大到同一幅原子示意图。按「继续」默认取最大块。两段[放大镜头](../../../../src/lab/scale-cut/micro.ts)各约 2.85 秒，开启减少动态效果后约 0.85 秒。

[电子云生成程序](../../../../scripts/scale-cut/atom.cpp)用带颜色的采样点表现疏密和层次。光点不对应单个电子，颜色和中心亮光是艺术处理，未求解波函数。约 0.2 纳米用于表示原子尺度，电子云边界自然渐隐。占比只衡量约定的圆形投影面积，和概率、质量、电子数无关。断面使用独立的散射光点，以免每块碎片都重复出现中心亮光。

桌面截图可对照[完整晶格](1366-quartz.jpg)、[晶格平分](1366-split.jpg)、[分成四块](1366-chips-micro.jpg)、[硅原子](1366-atom.jpg)和[电子云切面](1366-cloud-cut.jpg)。

## 复测

在 Node.js 24、项目依赖和 Chromium 已就绪时，从仓库根目录运行以下命令。构建直接内嵌素材。需要重新生成电子云时，安装支持 OpenMP 的 g++ 和 ImageMagick 后执行 `node scripts/scale-cut/bake-space.mjs`。

```sh
node scripts/build-scale-cut.mjs
node_modules/.bin/tsc --noEmit
node scripts/scale-cut/check-journey.mjs
node scripts/scale-cut/check-space.mjs
node scripts/scale-cut/check-view.mjs
node scripts/check-scale-cut.mjs
```

[七幕复测](../../../../scripts/scale-cut/check-journey.mjs)在离线 Chromium 的 390 × 844 触屏模拟和 1366 × 800 鼠标环境下运行。脚本核对七幕连玩、晶格与电子云平分、切到四块后金色光点的屏幕位置、无金色圆点的薄片、重切、直达入口、减少动态效果、缩放和重开。晶格经过 75 次划线尝试分成 144 块，858 次定位检查均落在相应轮廓内。加 `--proof` 更新本页截图。另在 320 × 568 窗口用键盘从两个沙粒入口走通了各自的后续旅程。测试使用离线拦截返回构建的 HTML，当前浏览器策略禁止打开本地文件地址，未验证双击打开。其余脚本覆盖宇宙、星系、滚轮和小岛短版。

下一轮先听真人反馈。关注从晶格中追到金色光点是否自然、电子云的边缘能否让人判断第一刀，以及切开后是否想追着亮核继续放大。原子核、质子和普朗克长度结尾仍处于构想阶段。
