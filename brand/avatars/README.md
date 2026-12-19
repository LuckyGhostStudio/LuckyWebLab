# 纸团 · 社交头像

## C3 轻风纸纹 · 社交头像定稿

[<img src="h1/H1-C3.png" width="256" alt="轻风纸纹，飞行中的纸团和两朵小云">](h1/H1-C3.png)

**[C3 方形原图 · 1254 × 1254 PNG](h1/H1-C3.png)** · [手机模拟](../../docs/design/identity/h1/phone-C3.png) · [桌面模拟](../../docs/design/identity/h1/social-C3.png)

秦线线选定 C3 作为统一社交头像。保留首页纸团身边的一点风景。C1 的天色在头像里略显褪色，C3 的蓝天更鲜明，能衬出浅色纸面，圆裁后仍看得见两朵云和一段航迹。

使用上方原图，保持居中和完整方形画布，让平台处理圆角。后续改稿另存，保留此次定稿的颜色与构图。网站标志继续使用 [P6](../masters/paper-p6.png)，首页和分享图继续使用[纸团与风](../masters/sky-wind.png)。实际账号尚未更换。

## H1-C 云间精修 · 选稿记录

原 C 的两朵云靠近方图边角，圆裁时右上云几乎消失。三稿保留 P6 的表情、纸纹、两针红线、12° 倾角及原 C 的大小和位置，重排背景和航迹。

[![C1、C2、C3 的圆形、方形、深浅底小图及原 C、首页直截图](../../docs/design/identity/h1/clouds-compare.png)](../../docs/design/identity/h1/clouds-compare.png)

| 方形原图 | 圆形试戴观察 | 模拟场景 |
| --- | --- | --- |
| [C1 原味天空](h1/H1-C1.png) | 右上小云完整露出，右下云衬着红针脚。保留首页的大弧线和浅蓝色调，最接近原插画 | [桌面](../../docs/design/identity/h1/social-C1.png) · [手机](../../docs/design/identity/h1/clouds-phone.png) |
| [C2 云间飞行](h1/H1-C2.png) | 左右云层从下缘升起，飞行感最强，白色背景下圆形下缘较淡 | [桌面](../../docs/design/identity/h1/social-C2.png) |
| [C3 轻风纸纹 · 定稿](h1/H1-C3.png) | 保留原 C 的蓝色纸纹风格，两朵小云分居对角。航迹更短，小尺寸蓝白对比更明显 | [桌面](../../docs/design/identity/h1/social-C3.png) · [手机](../../docs/design/identity/h1/phone-C3.png) |

- [C1 天空](h1/sky-home.svg)沿用[首页](../masters/wind.svg)两朵云的矢量轮廓与配色。以首页和原 C 为参考，单独生成 [C2 云层](h1/sky-banks.png)和 [C3 纸纹天空](h1/sky-breeze.png)。[共用排版](../../docs/design/identity/h1/portrait.html)独立加载 P6，各张原稿均为 1254 × 1254 PNG，保留方形画布。
- 项目开发服务下访问 `/docs/design/identity/h1/index.html?clouds`，模拟场景默认展示 C3，可对照原 C 和 H1。运行 `node docs/design/identity/h1/render.mjs --clouds` 单独导出本轮图片。省略参数仍可复现上一轮。
- Node.js 24 和离线 Chromium 已检查 320、390、701、768、1032 像素宽度的试戴切换、图片载入、横向溢出和 24、32、48 像素小图。纸团、黄线和右侧风线居中圆裁最小余量为 36 像素。云朵和背景航迹可延伸至画外。手机模拟宽 390 像素、两倍像素密度，已测触摸切换。平台上传后的实际压缩和裁切待验证。

## H1 第一轮精修 · 历史对照

秦线线提议把首页飞起来的纸团用作社交头像。三稿均为 1254 × 1254 像素的方形 PNG，平台可自行圆裁。第一轮优先考虑小尺寸清晰度，曾推荐 H1-A。后续按秦线线对背景的偏好继续精修 H1-C。

[![三张新稿与 H1、X1 的圆形、方形及深浅底实寸对照](../../docs/design/identity/h1/compare.png)](../../docs/design/identity/h1/compare.png)

| 方形原图 | 使用效果 | 场景模拟 |
| --- | --- | --- |
| [H1-A 晴空](h1/H1-A.png) | 天蓝底和三笔黄线呼应首页。去掉航迹后，脚尖和红针脚周围更干净 | [桌面](../../docs/design/identity/h1/social-A.png) · [手机](../../docs/design/identity/h1/phone.png) |
| [H1-B 暖阳](h1/H1-B.png) | 黄底在深色信息流里更突出。耳朵旁边三笔也用了黄，主要靠墨线区分 | [桌面](../../docs/design/identity/h1/social-B.png) |
| [H1-C 云间](h1/H1-C.png) | 保留一小段航迹，方形大图最接近首页。圆形只剩少许云角，缩小时虚线容易和脚尖混在一起 | [桌面](../../docs/design/identity/h1/social-C.png) |

32 和 48 像素时可以看清飞行姿势。若只看 24 像素的表情，X1 的眼睛更清楚。四个平台的卡片按常见使用场景模拟，文案和配图仅供试戴。尚未验证各平台上传后的二次压缩和裁切。

### 原件与复测

- [方形排版](../../docs/design/identity/h1/portrait.html)沿用[首页场景](../masters/wind.svg)的坐标，直接引用[透明 P6](../masters/paper-p6.png)，顺时针 12°。取景从 (260, −7) 开始，边长 444。相对 H1 直截的 460 单位，主体放大约 3.6%。各稿只变底色、背景和风线。C 的[纸纹云景](h1/sky-paper.png)参考首页天空单独生成，未重画角色。
- 用项目开发服务打开[试戴页](../../docs/design/identity/h1/index.html)，点大图查看方稿，页下方可切换三张新稿及 H1、X1。该页独立保存在设计目录，不接入工作室。
- 在仓库根目录使用 Node.js 24 运行 `node docs/design/identity/h1/render.mjs`。Playwright 离线导出三张方稿和试戴截图。按透明度至少 50% 的前景像素测量，三稿居中圆裁后最小余量均为 36 像素，含黄线与风线，背景云朵不计。
- Chromium 检查了 320、390、701、768、1032 像素宽度的试戴切换、图片载入、实寸和横向溢出。手机图模拟 390 像素宽、两倍像素密度，另测触摸切换。

## 历史入选稿

上一轮选中三张。点击图片或名称可以查看 1254 × 1254 像素的方形 PNG 原稿。编号沿用设计稿，平台分配暂时留空。

| [G2 敲代码](G2.png) | [X1 歪头](X1.png) | [X2 探个头](X2.png) |
| --- | --- | --- |
| [<img src="G2.png" width="192" alt="纸团在笔记本电脑后面敲代码">](G2.png) | [<img src="X1.png" width="192" alt="纸团歪着头看向镜头">](X1.png) | [<img src="X2.png" width="192" alt="纸团从蓝色纸边后探出头">](X2.png) |

## 使用与留档

- 上传时使用方形原图，先看平台的圆形裁切预览。网站标志继续使用 [P6](../expressions/P6.png)。
- 这三张保留原始构图和纸纹。后续如需调整，另存新稿，保留本次选中的版本。
- 公众号的两款候选图暂未入选。后续再考虑背景和手持物的搭配。

## 首页纸团试戴 · 原始取景对照

[![原三稿与首页纸团在深浅底上的圆形预览](../../docs/design/identity/home-avatars.png)](../../docs/design/identity/home-avatars.png)

秦线线提出用首页的纸团作头像。保留原 G2、X1、X2 和网站 P6。实际比对直接引用 [1800 × 920 首页图](../masters/sky-wind.png)，用网页窗口模拟圆形和方形显示。以下窗口均用原图左上角作原点，单位为像素。没有另画角色或替换账号头像。

| 方案 | 正方形窗口 | 观察 |
| --- | --- | --- |
| H1 首页全身 | 左 500，上 0，边长 920 | 两个脚尖、红针脚和醒神黄线都在。推荐先作为统一品牌头像的候选。24 像素时航迹细碎，眼睛比 X1 小 |
| H2 首页近景 | 左 620，上 30，边长 760 | 表情略大。圆裁切进左侧轮廓和黄色短线，完整版的飞行感变弱 |

X1 在小尺寸信息流里的表情仍清晰。G2 的电脑更适合开发者身份。X2 的深蓝边和探头动作仍有独立用途。后续沿 H1 精修，保留倾角、表情、黄线与红针脚。纸飞机留给横幅。

[试戴页](../../docs/design/identity/avatar-window.html)用项目本地开发服务打开，可切换圆形和方形。仓库根目录执行 `node docs/design/identity/avatars.mjs` 可重建圆形试戴截图。评审页面不进入工作室构建。
