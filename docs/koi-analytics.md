# 水庭分享和数据读法

## 第一次分享

- [发到 X](https://luckyghoststudio.github.io/LuckyWebLab/?utm_source=x)
- [发给朋友](https://luckyghoststudio.github.io/LuckyWebLab/?utm_source=friends#/wallpapers)
- [发到社区](https://luckyghoststudio.github.io/LuckyWebLab/?utm_source=community#/wallpapers)
- [微信](https://luckyghoststudio.github.io/LuckyWebLab/?utm_source=wechat#/wallpapers)
- [自己测试，不计入](https://luckyghoststudio.github.io/LuckyWebLab/?stats=off#/wallpapers)

统计来源填在 # 前面。只接受 x、friends、community、wechat、qq、xiaohongshu、bilibili、weibo、share 和 qa。网页内复制的链接统一标为 share。qa 用于上线检查。不要在链接中放个人名字。转发原链接会沿用原有来源，渠道数据只能估计。

分享文案可用「做了一池小锦鲤。点水面能喂鱼，按住慢慢拖，试试看能不能带走一条。画个大圈再松手，还有个小彩蛋。手机浏览器直接玩，Windows 也能设成桌面壁纸。」

## X 首轮试验

第一条帖子只放一条网站链接，保留 `?utm_source=x`。落地页会直接打开鱼池。X 和 Open Graph 的大图、标题和说明已写入静态 HTML。站内复制链接使用 share 标签，便于区分后续分享。直接转发原帖的点击仍会带 x 标签。

发布后在 24 小时和 72 小时各记录一次展示量、链接点击次数（如 X 提供）、回复中遇到的问题和 Umami 中来源为 x 的样本。链接点击率用同一时点的点击次数除以展示量。若看不到点击次数就留空，不能用 Umami 的访问数代替。两期都是累计值，不要相加。

## 统计范围

首页不弹窗，也不展示统计横幅。新访客默认关闭访问统计，可在「关于 → 隐私设置」中主动开启或停止。老访客在同一浏览器中已保存的选择继续生效。开启之前的访问和操作不会补报。未开启时无需连接 Umami 即可试玩、分享和下载。

看板只代表选择开启且能连通统计服务的样本。分享后即使显示零访问，也可能有人打开了页面。GitHub Pages 不向站点维护者提供逐次访问日志，仓库 Traffic 也不能用作壁纸馆的浏览量。

## 看板

打开 [Umami Cloud](https://cloud.umami.is/)，选择 LuckyWebLab，先看实时，再按当天和来源筛选。排除 qa 或只选自己的投放渠道。记录人数时区分访客估算、访问次数和页面浏览量。浏览器启用 DNT 或 GPC 时停用统计。

| 想了解什么 | 在 Umami 看什么 |
| --- | --- |
| 打开后是否愿意动手 | 页面 /LuckyWebLab/ → pond_start |
| 会不会再试一次 | pond_start → pond_again，第二次可以是重复投喂 |
| 三种手势哪些被发现 | feed 投喂、hold 非快速划过的长按、moon 成功唤月。pond_all 表示三种均完成过 |
| 偏好何种预览 | light_day、light_night、light_auto、play、pause、fullscreen |
| 对桌面版是否有兴趣 | guide 主动打开使用与校验、download_windows 点击 EXE、download_zip 点击备用 ZIP、download_lively 点击 Lively 包 |
| 是否有传播迹象 | copy_link 写入剪贴板成功，另看 utm_source=share 的访问和 pond_start |
| 待了多久 | view_10s、view_30s、view_60s、view_120s 是前台停留门槛。active_10s 等同档位是估算的互动时长门槛 |

在漏斗中按顺序选页面和事件，允许中间穿插其他操作。事件按本次页面加载去重，刷新可再触发。看同一来源的原始人数和比例，尤其注意手机和 Windows 的差别。下载按钮点击不能证明已下载、安装或使用。复制链接也无法确认已经分享。

页面隐藏或离开时会尽力提交 pond_time，附累计前台秒数 visible_s、估算互动秒数 active_s 和池内有效手势数 gestures。前台排除失焦和后台时间，互动只累计相邻两次明确操作间不超过 30 秒且未中断的间隔。一次投喂后静静看鱼一分钟，前台约一分钟，互动可能为零。多次切后台会产生同一页的多份累计快照，不能相加。浏览器强关也可能漏报。优先看门槛事件的覆盖率，Umami 默认的访问时长有自己的计算口径。

## 接入范围

只有 GitHub Pages 正式域名下的网站入口使用 [Umami 的公开上报接口](https://docs.umami.is/docs/api/sending-stats)，站点 ID 在 index.html，不需要私钥，也不加载第三方页面脚本。限定上报字段，不传原始查询参数、网址片段、来源网址、手势轨迹、校验文件或本地存档。浏览器请求仍会包含网络和浏览器信息。Umami 利用 IP 和浏览器信息等[估算访客](https://docs.umami.is/docs/metric-definitions)，并非精确去重的真人数。

选择只保存在浏览器。在「关于 → 隐私设置」可随时撤回，已发送的数据按服务保留规则处理。未发起网络请求的本地测试使用 Playwright 拦截上报接口。Windows 独立版和 Lively 导入包均未加入统计。

Cloudflare 备用站不向 GitHub Pages 的 Umami 项目发送数据。Cloudflare 的 [Web Analytics](https://developers.cloudflare.com/pages/how-to/web-analytics/) 需要额外的浏览器脚本，本次不启用。托管平台的请求量可能包含资源请求、抓取和测试流量，不能直接解读为访客人数。
