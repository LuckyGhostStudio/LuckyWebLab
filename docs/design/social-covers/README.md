# 纸团与风 · 《退潮以后》社交封面

秦线线认可 [47 秒连续演示](../../reviews/studio-launch/README.md#第二版短片复现)，公众号和 X 文章由本人撰写。这组封面待评审。未改站内作品、网页和账号。

## X 头图

[建议版](../../../brand/headers/x-wind.png) · [按首页位置留白](../../../brand/headers/x-home.png) · [首页原图](../../../brand/masters/sky-wind.png) · [头像 C3](../../../brand/avatars/h1/H1-C3.png)

沿用首页的 `.welcome` 天空和 [wind.webp](../../../brand/web/wind.webp)，去掉文字、按钮与边框。1500 × 500 的画布上，建议版插画宽 70%，右边距 3.5%，按原比例垂直居中。初排时手机头像压住了左侧云角，右移后留出间隙。下排保留首页原位置。

[![桌面浅色和手机深色模拟](X-C3-preview.jpg)](X-C3-preview.jpg)

## 游戏封面

以[游戏开场插画](../../../src/arcade/low-tide/art/title.webp)和第一关最后一钩的实机画面为参照，用图像生成工具按比例分别绘制。保留手写标题，移除游戏按钮。A 组采用女孩托腮、海鸥和浮标的安静画面。B 组用夸张的大金块和钩爪表现玩法。各图均为宣传插画，细节与游戏画面有差异，独立保存在设计目录。

| 场合 | PNG 原稿 | 导出尺寸与用法 |
| --- | --- | --- |
| 公众号头图 | [A 栈桥](originals/A-pier.png) | 1880 × 800。若同时要选方图，在左侧圈住女孩和海鸥 |
| 方形分享 | [A 方图](originals/A-square.png) | 1080 × 1080。可单传方图时用这一张 |
| 横屏视频 | [B 捞金](originals/B-catch.png) | 1600 × 900。适合单独的 16∶9 封面 |
| B 站及多比例裁切 | [B 四比三](originals/B-standard.png) | 1440 × 1080。若需同图兼顾两种横幅，用这张裁成 16∶9 可保留标题、人物和金块 |
| 竖版列表 | [B 三比四](originals/B-portrait.png) | 1080 × 1440 |
| 竖屏视频 | [B 九比十六](originals/B-tall.png) | 1080 × 1920 |

[![小图和裁切模拟](Thumbnails.jpg)](Thumbnails.jpg)

## 复现

在仓库根目录使用 Node.js 24 运行 `node docs/design/social-covers/export.mjs`。可选的第一个参数指定导出目录，默认使用 `offline/studio-launch/covers/`。导出站点原图、两份 PNG 头图、六份 JPG 封面和两张模拟图。

[导出脚本](export.mjs)使用离线 Chromium 渲染，检查文件尺寸、比例、解码、体积和[预览页](preview.html)。直接打开预览页时读仓库原件，导出预览时读实际交付文件。已比对两次输出、600 和 390 像素的资料页、72 像素方图和双列视频卡片。时长只出现在模拟图。未登录上传平台，实际裁切、压缩和创作标识以各平台发布页为准。
