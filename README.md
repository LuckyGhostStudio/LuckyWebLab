# LuckyWebLab

**新会话从 [HANDOFF.md](HANDOFF.md) 继续。** [《退潮以后》界面定稿](docs/design/README.md) · [独立作品导出和测试](docs/standalone.md) · [创作和开发计划](docs/arcade-plans.md) · [四个栏目的创作工作流](docs/creative-workflow.md)

中文创意网页实验室。[工作室首页](https://luckyghoststudio.github.io/LuckyWebLab/) · [《退潮以后》直接试玩](https://luckyghoststudio.github.io/LuckyWebLab/low-tide.html) · [《水庭》](https://luckyghoststudio.github.io/LuckyWebLab/koi.html)。另有[图片取色器](https://luckyghoststudio.github.io/LuckyWebLab/#/tools)。早期六个作品保留在源码和开发预览中。

## 新版工作室

本分支保存[工作室预览](docs/studio.md)和[纸团品牌素材](brand/README.md)。页头、页脚、浏览器图标、关于页和首页插画均采用纸团 P6。可直接查看[七张表情原稿](brand/expressions/)和[标志尺寸对照](brand/Paper-P6.png)。

[上线前兼容性演练](docs/studio-migration.md)在隔离目录检查老访客更新、离线恢复、分享卡和下载。只作本地验证。

## 开发和验证

使用 Node.js 24 和 npm，在线版使用相对资源路径与哈希路由，支持部署到子目录。

```sh
npm ci
npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

开发首页为[新版工作室本地预览](docs/studio.md)，运行 `npm run offline:studio` 可生成独立预览文件。原动态壁纸馆仍可通过 `/index.html` 查看，常规生产构建只发布壁纸馆。

在另一个终端验证生产构建。Playwright 优先使用系统的 /usr/bin/chromium，如果本机没有，先执行 npx playwright install chromium。

```sh
npm run build
npm test
```

测试会在 4173 端口启动生产预览、在 4174 端口启动原型开发服务，覆盖桌面和手机视口。构建之后可以用 npm run preview 手动检查。

## 两种交付方式

- **GitHub Pages 主站**　从 `gh-pages` 根目录发布。工作室使用[保留历史资源的发布包](docs/studio-migration.md#主站更新与回退)。常规 `dist/` 仅为原壁纸馆，不能覆盖新版主站。
- **离线试玩**　运行 npm run offline 生成 offline/LuckyWebLab.html，下载后用浏览器打开。它把公开作品、字体和图像嵌入一个文件。离线版隐藏链接分享，浏览器对本地文件的存储支持可能不同。

## Cloudflare Pages 备用站

在 Workers & Pages 中选择 Pages 的 Git 集成，选择 LuckyGhostStudio/LuckyWebLab。使用免费计划和默认 pages.dev 地址即可。

| 构建项 | 值 |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | 保持仓库根目录 |
| Environment variables | `NODE_VERSION=24` |

Cloudflare 提供 [CF_PAGES 和 CF_PAGES_URL](https://developers.cloudflare.com/pages/configuration/build-configuration/)。构建会取回已发布的水庭 EXE，核对 windows.json 中的大小和 SHA-256 后再生成备用 ZIP。下载失败或校验不符会终止构建。新版本先把通过验证的 EXE 发布到 GitHub Pages 对应的版本目录，再更新 main 上的版本清单。已有本地文件时同样要通过校验。访客的预览、分享图、Windows 和 Lively 下载均使用备用站自己的域名。

部署后用正式的项目域名打开 `/?utm_source=x`，不要分享带提交哈希的预览域名。确认分享图片、复制链接和三个下载入口使用项目域名，核对 EXE 摘要。再用同一组国内外节点比较两个站点。不要把 pages.dev 当成国内连通性保证。GitHub Pages 在测试期间保留。

手动上传可用独立的 Direct Upload 项目。压缩包根目录应包含 index.html 和 sw.js。已知项目域名时，可在构建时指定 `CF_PAGES_URL=https://实际项目名.pages.dev` 来生成该域名的分享卡。未指定时，分享卡指向 GitHub Pages。两种项目的[部署方式](https://developers.cloudflare.com/pages/get-started/direct-upload/)不能直接互换。

## 弱网和断网

公开构建把交互脚本、样式和锦鲤预览嵌入首页。字体可回退到系统字体。Windows 和 Lively 安装包按点击下载。保留 dist 中的 sw.js，使用 HTTPS 或 localhost 访问。首次成功加载并完成缓存后，同一浏览器可以在网络故障时继续使用壁纸馆。首次无法连接托管域名时仍需要其他方式取得页面。

Service Worker 只处理当前站点目录和 index.html 的页面导航，所有分享参数共用一份首页缓存。正常回访会检查新版本，联网失败或等待超过 2.5 秒时优先显示已缓存的内容。较慢的更新完成后下次打开生效。下载、统计和其他项目不在缓存范围内。可在浏览器中清除网站数据以移除缓存。

## 本地原型存档

用上面的开发命令启动 Vite，访问 `http://localhost:5173/archive.html`。原型、收藏和原有分享机制仅供开发调试。原型索引中的片段接在 `archive.html` 后面。生产构建和两个离线版本均不包含存档入口。部署时仅上传 dist 里的文件，保留历史下载包。不要把开发目录作为正式站点发布。

| 存档片段 | 作品 | 可尝试的操作 |
| --- | --- | --- |
| #/orbit | 星际喵喵 | 用方向键、鼠标或滑动接星星，挑战 30 秒纪录 |
| #/pond | 口袋锦鲤池 | 点水面喂鱼，观察鱼群追逐鱼食 |
| #/beats | 像素节拍机 | 调速度、点格子、复制旋律链接 |
| #/pixels | 方格画室 | 画 16 × 16 像素画，导出透明背景 512 × 512 PNG |
| #/light | 彩虹制造所 | 比较不同入射角和玻璃材料造成的色散 |
| #/focus | 番茄专注屋 | 专注 25 分钟，选择 5 分钟或 15 分钟休息 |

## 动态壁纸馆

[分享链接与 Umami 统计说明](docs/koi-analytics.md)

[打开壁纸馆](https://luckyghoststudio.github.io/LuckyWebLab/#/wallpapers) · [查看备选创意](docs/wallpaper-ideas.md)

**Windows 独立版**　适用于 Windows 10 22H2 或 11 的 x64 电脑。点击「下载 Windows 版」，双击 KoiGarden.exe 后即可在桌面互动。右键任务栏锦鲤图标可更改设置或退出。此版未签名，可在「使用与校验」中选择 EXE，在本机比对 SHA-256。独立版的备用 KoiGarden.zip 需要先解压。[使用说明和系统要求](windows/README.md)

**Lively 导入包**　已经使用 [Lively Wallpaper](https://www.rocksdanister.com/lively/) 的用户可选「下载 Lively 版」，将下载的 Koi-Garden-Lively ZIP 直接拖进壁纸库，不用解压。鼠标互动需要 Lively 转发鼠标输入。同一块屏幕上只运行一种壁纸。

每张壁纸在 `src/wallpapers/` 下使用一个独立目录。水庭的 `index.html` 可单独离线运行，也用作馆内实时预览。压缩包包含该目录里的壁纸页面、Lively 元数据、自定义设置、封面、动图和说明，勿将开发文件放入壁纸目录。新增作品时，在 `Gallery.tsx` 中接入预览和下载入口。

开发、构建和离线打包前会自动运行 `npm run wallpapers`。在开发服务器运行期间修改了壁纸，请再运行一次此命令刷新下载包。Lively 的 ZIP 从网页生成，独立版的版本号、大小和 SHA-256 则记录在 `src/wallpapers/windows.json`。

源码分支不存放 EXE。普通检出构建会直接链接到壁纸馆已发布的 Windows 文件。要更新 GitHub Pages 或制作包含 Windows 文件的离线版，请先将通过 Windows 测试的 KoiGarden.exe 放在 `windows/releases/`。以下命令可以从站点分支取回现有版本。

```sh
git fetch origin gh-pages
mkdir -p windows/releases
git show FETCH_HEAD:downloads/koi-garden/1.0.2/KoiGarden.exe > windows/releases/KoiGarden.exe
npm run build
npm test
npm run offline
```

脚本会核对 EXE 的大小和摘要，再生成独立版备用 ZIP。发布时保留站点的 `downloads/` 历史版本，并检查本次 `dist/downloads/koi-garden/<版本号>/` 下的 EXE 和 ZIP。版本升级时先核对 Windows 构建产物，再更新版本清单和相应文档。

## 发布新作品

`src/main.tsx` 是原壁纸馆入口。`src/archive.tsx` 和 `src/catalog.ts` 仅供回看旧版，不会自动发布新作。上线前在 `tests/public.spec.ts` 验证公开路由、分享链接和手机操作，并检查旧版作品未重新进入构建。

第三方许可见 public/third-party.txt。
