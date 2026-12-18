# LuckyWebLab · 纸团

新版工作室的标志采用纸团 P6。半睁的眼睛和另一只睁圆的眼睛保留了它睡眼惺忪又好奇的神态。七张表情都留存，页头、页脚和浏览器图标固定使用 P6。

[横排标志 SVG](web/LuckyWebLab.svg) · [透明底标准图](masters/paper-p6.png) · [P6 方形原稿](expressions/P6.png) · [首页插画](masters/sky-p6.png)

![纸团标志在不同尺寸下的表现](Paper-P6.png)

## 表情原稿

七张 PNG 均保留原始分辨率。点击编号可查看单张原图。

[P0 原貌](expressions/P0.png) · [P1 温柔慵懒](expressions/P1.png) · [P2 睡眼惺忪](expressions/P2.png) · [P3 呆萌放空](expressions/P3.png) · [P4 满足惬意](expressions/P4.png) · [P5 佛系淡然](expressions/P5.png) · [P6 慵懒好奇](expressions/P6.png)

![纸团的七张脸](expressions/Overview.png)

## 社交头像

[查看三张入选原图](avatars/README.md) · [G2 敲代码](avatars/G2.png) · [X1 歪头](avatars/X1.png) · [X2 探个头](avatars/X2.png)

头像与网站标志分开保存。网站仍使用 P6。

## 文件选择

| 场景 | 文件 |
| --- | --- |
| 关于页、较大尺寸的展示 | [透明底 PNG](masters/paper-p6.png) 保留毛边和纸纹 |
| 网站导航 | [SVG](web/LuckyWebLab.svg) 已将文字转为路径，另有 [PNG](masters/LuckyWebLab.png) |
| 24 到 64 像素的独立标志 | [小尺寸 SVG](masters/paper-small.svg)，加粗轮廓并保留两道红缝线 |
| 浏览器标签页 | [自适应 SVG](web/favicon.svg) 在 22 像素及以下切换到单道红缝线，[ICO](icons/favicon.ico) 收录 16、32、48 像素图标 |
| 首页和取色示例 | [网页插画 WebP](web/sky-p6.webp) 与 [PNG 原稿](masters/sky-p6.png) |
| 英文字标 | Nunito 1000，附 [SIL 开放字体许可](Nunito-OFL.txt) |

保留 PNG 原稿，在网页中只引用 `web/` 下的文件。素材目录放在网站的静态资源目录之外。新增表情时沿用编号，避免覆盖旧图。

## 取回整套素材

在项目根目录运行以下命令即可从当前提交导出整套素材，包含以上目录和文件。也可以在 GitHub 选择对应分支，使用 **Code → Download ZIP**，解压后打开 `brand/`。

```sh
git archive --format=zip --output=LuckyWebLab-Paper.zip HEAD brand
```
