# LuckyWebLab

一个可以持续添加作品的中文创意网页集合。首页提供搜索、分类、随机探索、收藏和静音，动态壁纸馆支持在线互动和下载。六个首发作品和壁纸馆使用 React、TypeScript、Vite、Canvas、SVG 和 Web Audio，无需后端、账号或第三方 API 密钥。

## 开发和验证

使用 Node.js 24 和 npm，在线版使用相对资源路径与哈希路由，支持部署到子目录。

```sh
npm ci
npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

在另一个终端验证生产构建。Playwright 优先使用系统的 /usr/bin/chromium，如果本机没有，先执行 npx playwright install chromium。

```sh
npm run build
npm test
```

测试在 4173 端口自动启动生产预览，覆盖桌面和手机视口。构建之后可以用 npm run preview 手动检查。

## 两种交付方式

- **公开网站**　将 dist 目录的内容部署到 HTTPS 静态托管。使用 Cloudflare Pages 时，长期维护建议连接 GitHub 仓库，选择 main 分支，构建命令填 npm run build，输出目录填 dist，Node 版本选 24。也可以用独立的 Direct Upload 项目上传部署包，压缩包根目录应直接包含 index.html。
- **离线试玩**　运行 npm run offline 生成 offline/LuckyWebLab.html，下载后用浏览器打开。它把所有作品、音效代码、字体和图像嵌入一个文件。离线版隐藏链接分享，浏览器对本地文件的存储支持可能不同。

云开发环境的发布和公开网站的发布分别操作。公开网站只需部署 dist 里的文件。收藏、最高分、计时状态、画稿和编曲保存在当前浏览器，清除站点数据会删除它们。旋律分享把速度和音符编码到网址片段中，接收者可以改编并生成新的链接，不会自动覆盖本机作品。

## 作品索引

| 路径 | 作品 | 可尝试的操作 |
| --- | --- | --- |
| #/orbit | 星际喵喵 | 用方向键、鼠标或滑动接星星，挑战 30 秒纪录 |
| #/pond | 口袋锦鲤池 | 点水面喂鱼，观察鱼群追逐鱼食 |
| #/beats | 像素节拍机 | 调速度、点格子、复制旋律链接 |
| #/pixels | 方格画室 | 画 16 × 16 像素画，导出透明背景 512 × 512 PNG |
| #/light | 彩虹制造所 | 比较不同入射角和玻璃材料造成的色散 |
| #/focus | 番茄专注屋 | 专注 25 分钟，选择 5 分钟或 15 分钟休息 |
| #/wallpapers | 动态壁纸馆 · 水庭 | 试着投喂、长按引鱼、画圈起舞，切换日夜并下载 Lively 壁纸 |

## 动态壁纸馆

[打开壁纸馆](https://luckyghoststudio.github.io/LuckyWebLab/#/wallpapers) · [查看备选创意](docs/wallpaper-ideas.md)

在 Windows 上安装 [Lively Wallpaper](https://www.rocksdanister.com/lively/)，将壁纸馆下载的 ZIP 直接拖进壁纸库。鼠标互动需要 Lively 转发鼠标输入。预览里的光线和暂停只影响当前页面，桌面上的亮度、游速、帧率和互动选项在 Lively 中设置。

每张壁纸在 `src/wallpapers/` 下使用一个独立目录。水庭的 `index.html` 可单独离线运行，也用作馆内实时预览。压缩包包含该目录里的壁纸页面、Lively 元数据、自定义设置、封面、动图和说明，勿将开发文件放入壁纸目录。新增作品时，在 `Gallery.tsx` 中接入预览和下载入口。

开发、构建和离线打包前会自动运行 `npm run wallpapers`。在开发服务器运行期间修改了壁纸，请再运行一次此命令刷新下载包。生成的 ZIP 不纳入版本控制。网站离线版也内嵌了下载包。

## 下一件作品

1. 在 src/labs 新建默认导出的组件。组件可读取 sound 属性，按需接入合适的引擎，卸载时清理帧循环、音源和事件监听。
2. 在 src/catalog.ts 登记唯一 id、类别、文案、搜索词和动态导入。在 src/art 添加同名 PNG 封面，推荐 168 × 88，重要内容放在中央。
3. 在 tests/lab.spec.ts 加入有代表性的操作和结果断言，再运行构建与测试。如果引入外部服务或远程资源，请单独验证离线版。

第三方许可见 public/third-party.txt。
