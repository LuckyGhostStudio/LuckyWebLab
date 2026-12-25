# LuckyWebLab · 纸团

新版工作室的标志采用纸团 P6。半睁的眼睛和另一只睁圆的眼睛保留了它睡眼惺忪又好奇的神态。七张表情都留存，页头、页脚和浏览器图标固定使用 P6。

[横排标志 SVG](web/LuckyWebLab.svg) · [透明底标准图](masters/paper-p6.png) · [P6 方形原稿](expressions/P6.png) · [首页插画「纸团与风」](masters/sky-wind.png) · [原云端小岛](masters/sky-p6.png)

![纸团标志在不同尺寸下的表现](Paper-P6.png)

## 首页插画与分区图标

秦线线选定了[首页插画 A「纸团与风」](../docs/design/studio-scenes/README.md)。纸飞机带出风向，纸团歪着身子，眼睛还没有完全睁开。沿用首页的双主打布局。这里的画法用于工作室，作品封面和作品内部保留各自的风格。

[![纸团与风、四个分区、最小尺寸和插画用色](../docs/reviews/studio-wind/sheet.jpg)](../docs/reviews/studio-wind/sheet.jpg)

| 要素 | 制作与检查 |
| --- | --- |
| 纸团 | 直接引用 1591 × 989 透明 P6 母版，等比放到 900 × 460 画布的 (296, 82)，宽 390，绕中心顺时针转 12°。保留原纸纹、毛边、不对称的眼睛、两个脚尖与右侧两针红线。勿在纸团上再叠滤镜或补高光 |
| 线条 | 新绘前景以 `#222839` 为主，圆端、圆角，飞机外轮廓 5，航迹 4，云边 3.1。图标在 140 方格内用 4.4 的主线。以上为原稿坐标。用固定种子的轻微位移保留笔触，导出后浏览器无需实时计算 |
| 颜色与纸面 | 飞机用米白 `#FFFAF0`、折面蓝 `#93C9E9` 和两笔 `#CE4828`。醒神的三笔用 `#FFCF43`。天空从 `#B7E4F7` 经 `#CDEFFB` 到 `#E0F4FA`，168°，中间色在 78%。云边用 `#5689A2`，暗面用 `#D2ECF3` 平涂。纹理集中在纸团身上 |
| 阴影 | 插画靠平涂暗面和交叠形成层次，不加外发光。分区卡深蓝边 `#182747`，静止硬投影向下 4 CSS 像素，手机 3 像素。沿用桃、薄荷、黄底，实验室暂用浅紫作样片 |
| 图标 | [四枚原件](masters/sections.svg)从左上按行排斜摇杆、云窗与纸飞机、冒泡锥形瓶、半开工具箱。壁纸馆可容纳不同风景。实验室预留，不增加入口。网页每格 280 像素，卡片中最小显示 64 CSS 像素，375 宽时约 71，1440 宽时约 137。更小的导航沿用线性符号 |
| 裁切 | [场景原件](masters/wind.svg)保留 900∶460。桌面右侧等比完整显示，最大宽 1080，671 至 940 宽时缩至 56%。670 及以下切换手机图，贴底居中，标题下预留 46vw。手机版飞机下移 11 个画布单位，云边、航迹和红线加粗，略去云上的细排线。320 宽时仍需完整看见两耳、针脚、航迹及下方风线 |

### 夜景 D · 月亮与睡帽

工作室在暗色下使用[夜间桌面图](web/wind-night.webp)和[手机图](web/breeze-night.webp)。[D 组合原稿](../docs/design/studio-night/scene.mjs)将[小弯月](../docs/design/studio-night/moon.svg)、[睡帽](../docs/design/studio-night/cap.svg)与原有风线、P6 合成。执行 `node scripts/studio-night.mjs` 重建。页头和页脚只将横排字标换成暖白，保持 P6。浏览器图标、社交头像、日间插画和取色样例不变。[实际网页](../docs/reviews/studio-night/README.md)

### 保留与派生

用 Node.js 24 和项目的 Playwright Chromium，在仓库根目录执行 `node scripts/studio-wind.mjs`。脚本将 [P6 原稿](masters/paper-p6.png)嵌入 SVG 后栅格化，外部查看器可能会屏蔽 SVG 的相对图片引用。请用[合成图](masters/sky-wind.png)核对。原件、旧版和[选稿](../docs/design/studio-scenes/art.jpg)分开保留。再执行 `node docs/reviews/studio-wind/sheet.mjs` 可重建上图。改稿后另按[实测记录](../docs/reviews/studio-wind/README.md)检查网页和点击路径。

## 表情原稿

七张 PNG 均保留原始分辨率。点击编号可查看单张原图。

[P0 原貌](expressions/P0.png) · [P1 温柔慵懒](expressions/P1.png) · [P2 睡眼惺忪](expressions/P2.png) · [P3 呆萌放空](expressions/P3.png) · [P4 满足惬意](expressions/P4.png) · [P5 佛系淡然](expressions/P5.png) · [P6 慵懒好奇](expressions/P6.png)

![纸团的七张脸](expressions/Overview.png)

## 社交头像

[C3 轻风纸纹 · 定稿 PNG](avatars/h1/H1-C3.png) · [使用方式、试戴和历轮原稿](avatars/README.md)

社交头像统一使用 C3。保留鲜明的蓝色纸纹、两朵小云和短航迹。网站标志仍使用 P6，首页插画和分享图保持原样。

X 头图待评审。[1500 × 500 适配版](headers/x-wind.png)和[首页位置版](headers/x-home.png)都使用首页插画和原渐变。见 [C3 头像搭配及导出方法](../docs/design/social-covers/README.md)。

## 文件选择

| 场景 | 文件 |
| --- | --- |
| 关于页、较大尺寸的展示 | [透明底 PNG](masters/paper-p6.png) 保留毛边和纸纹 |
| 网站导航 | [SVG](web/LuckyWebLab.svg) 已将文字转为路径，另有 [PNG](masters/LuckyWebLab.png) |
| 24 到 64 像素的独立标志 | [小尺寸 SVG](masters/paper-small.svg)，加粗轮廓并保留两道红缝线 |
| 浏览器标签页 | [自适应 SVG](web/favicon.svg) 在 22 像素及以下切换到单道红缝线，[ICO](icons/favicon.ico) 收录 16、32、48 像素图标 |
| 首页插画 | [透明桌面图 1800 × 920](web/wind.webp) 与 [透明手机图 900 × 460](web/breeze.webp)，由 CSS 铺满天空 |
| 分区卡片 | [四格图标 560 × 560](web/sections.webp) |
| 取色示例与分享卡 | [实底示例](web/sky-wind.webp)和[同尺寸 PNG](masters/sky-wind.png)。保留 `#/tools/sky` 地址 |
| 旧版与独立评审 | 云端小岛的 [WebP](web/sky-p6.webp) 与 [PNG 原稿](masters/sky-p6.png) |
| 英文字标 | Nunito 1000，附 [SIL 开放字体许可](Nunito-OFL.txt) |

保留 PNG 原稿，在网页中只引用 `web/` 下的文件。素材目录放在网站的静态资源目录之外。新增表情时沿用编号，避免覆盖旧图。

## 取回整套素材

在项目根目录运行以下命令即可从当前提交导出整套素材，包含以上目录和文件。也可以在 GitHub 选择对应分支，使用 **Code → Download ZIP**，解压后打开 `brand/`。

```sh
git archive --format=zip --output=LuckyWebLab-Paper.zip HEAD brand
```
