# 工作室访客内容清理

[网站交接](../../studio-handoff.md) · [当前路由](../../studio.md#栏目和路由) · [上轮首页选稿](../../design/studio-entry/README.md)

第一阶段从 `760ed8a` 接手，页面基线为私有站第 7 版（`f7a89c6`）。保留 B 双主打、纸团 P6、现有云岛、两张主打图和游戏厅实机图。新插画和四枚图标留待下一轮单独评审。

| 实际构建页面 | 桌面 1440 × 900 | 手机模拟 375 × 812 |
| --- | --- | --- |
| 首页 | [三列分区](1440-home.jpg) | [三行分区](375-home.jpg) |
| 童年游戏厅 | [实机与介绍](1440-arcade.jpg) | [实机与介绍](375-arcade.jpg) |
| 图片取色器 | [水庭示例](1440-tools.jpg) | [水庭示例](375-tools.jpg) |

## 入口与取色

- 首页主打卡直达游戏标题或鱼池。分区、页头和手机菜单共用三个栏目。「随便逛逛」从同一份清单抽取具体作品，键盘后退可再次操作。平板宽度 671 像素刚切换至三列时，第一张卡曾单独换行一个「玩」字。副标题统一到五个字后复测。
- 游戏厅撤下选稿、构想、版本研究及单项标签栏。旧画册和两条子栏目书签进入游戏厅。旧实验室书签回首页，保留四区规划。旧取色样例转到云岛。按当前历史项替换地址，保留查询参数，避免按后退键再次进入同一条旧路由。
- 站内与独立取色器可选云岛、《退潮以后》开场封面、《水庭》封面，也可读取本机图片。站内只记示例地址，复制受限时自动选中颜色值。独立对照镜仍能对 A 至 G 取色并返回画册。
- 本次工作室构建含已核验的 Windows 下载文件，共 23 个文件、4,101,760 字节。上版为 30 个文件、7,529,209 字节。七张概念图合计 3,409,654 字节，约 3.25 MiB，均退出站点构建。首页此前已按需加载图片，不能将部署体积之差算作首屏节省量。

## 历史资料

- [两轮画册、第三轮交叉试画及界面原稿](../../design/README.md) · [原稿取舍](../../design-notes.md) · [课间游戏、版本与授权研究](../../product-notes.md#童年游戏厅调研与远期想法)
- [清理前的灵感簿、版本年表和游戏厅源码](https://github.com/LuckyGhostStudio/LuckyWebLab/blob/760ed8aabbc7bf1fc0ddb1a0dd3c776b3ec4a864/src/studio/Arcade.tsx)及[当时的样式](https://github.com/LuckyGhostStudio/LuckyWebLab/blob/760ed8aabbc7bf1fc0ddb1a0dd3c776b3ec4a864/src/studio/studio.css)。本地可用 `git show 760ed8a:src/studio/Arcade.tsx` 查阅。
- [独立评审入口](../../../src/standalone/tools.tsx)使用[画册和对照镜](../../../src/standalone/Compare.tsx)、[选稿样例](../../../src/standalone/concepts.ts)与[专用样式](../../../src/standalone/compare.css)。本地开发地址为 `/work.html?compare`，断网版为 `offline/works/Compare.html`。历史首页评审仍从原提交读界面和栏目标题组件，避免当前路由影响旧版重建。

## 复测方法

使用 Node.js 24，按[工作流](../../creative-workflow.md#交付与复盘)安装依赖。先运行 `npm run build:studio`，再运行 `node scripts/check-studio.mjs`。脚本在断网 Chromium 中用本地构建文件响应请求，核对清单、实际请求、旧地址、游戏开局出钩和暂停返回、取色与旧鱼池分享。追加 `--proof` 重写本目录六张全页截图。首页另测 320、360、390、670、671、768、940、941、1024、1440 宽的分区换行和横向溢出。

运行 `npm run build`、`npm test` 和 `npm run test:works`。画册、滑动分界、放大、返回和延迟加载测试移至 [compare.spec.ts](../../../tests/compare.spec.ts)。[站内测试](../../../tests/studio.spec.ts)检查导航、随机落点、焦点、历史、成品示例和私图隔离。游戏测试只替换了返回游戏厅后的页面识别条件。另按[迁移演练](../../studio-migration.md)验证两种路径及统计选择。

截图和脚本验证的是桌面 Chromium 与手机模拟。真实手机触控、系统剪贴板权限和公网速度仍需实测。
