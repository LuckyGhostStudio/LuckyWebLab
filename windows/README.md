# 水庭 · Windows 试用版 1.0.0

这是单显示器的 Windows x64 独立壁纸。网页预览和 Lively 的发布流程保持独立。试用分支上的工作流只核验构建与运行结果，不向公众提供可执行文件。

## 开始试用

1. 适用于 Windows 10 22H2 或 Windows 11 x64，需 .NET Framework 4.8 或更高版本，以及 Microsoft Edge WebView2 Evergreen 运行时。若同一屏幕已有 Lively 或 Wallpaper Engine 在播放其他壁纸，请先停用那张壁纸。
2. 将 KoiGarden.exe 放在准备长期使用的文件夹中，普通用户双击运行即可。无需安装 Lively。若系统缺少 WebView2，程序会询问是否打开[微软官方下载页](https://developer.microsoft.com/microsoft-edge/webview2/#download-section)。
3. 轻点桌面空白处投喂，按住等鱼靠近后缓慢移动，或画圈邀鱼绕月起舞。桌面仍由 Windows 处理图标和框选，拖动时可能同时看到选框。
4. 在任务栏右下角或隐藏图标中找到锦鲤。双击切换播放和暂停，右键可调整亮度、帧率、游速、昼夜、显示器、互动及节能策略。选择「退出水庭」即可结束。
5. 该试用版尚未签名。请核对文件来源和 SHA-256。如安全软件拦截，请保留提示信息供排查，无需关闭安全软件。

### 行为和限制

- 默认跟随主显示器，可指定另一台显示器，每次运行一张壁纸。不会覆盖系统壁纸文件或修改原有壁纸设置。
- 桌面完全被普通应用窗口遮挡时自动暂停，锁屏和睡眠时暂停，电池模式默认限制为每秒 15 帧。透明窗口、特殊游戏窗口和某些桌面管理工具可能影响判断。
- 桌面挂载依赖 Windows 资源管理器的窗口布局。若无法挂载，程序会切换到窗口预览。在托盘菜单选择「重新连接桌面」可重试。
- 鼠标互动采用指针采样。程序不安装全局输入钩子，不接管鼠标，不记录操作轨迹。WebView2 使用程序内嵌的页面，壁纸运行无需联网。浏览器组件由微软维护。
- 首次运行会将 WebView2 加载组件、许可及声明写入 `%LOCALAPPDATA%\LuckyWebLab\KoiGarden`。该目录也保存浏览器配置、settings.json 和异常时的 last-error.txt。
- 「登录时启动」默认关闭，只在手动启用时写入当前用户的 Windows 启动项。卸载前先取消该选项，退出后删除 EXE 与上述本地数据文件夹即可。移动 EXE 前也请先取消该项。

## 构建与验证

使用 .NET 10 SDK 和 NuGet。打包的网页源码来自 `src/wallpapers/koi-garden/index.html`，无需另行复制网页、DLL 或配置文件。

```sh
dotnet restore windows/KoiGarden --locked-mode
dotnet build windows/KoiGarden -c Release --no-restore -warnaserror
```

输出文件位于 `windows/KoiGarden/bin/Release/net48/KoiGarden.exe`。Windows 上可以单独复制到空目录，以 `--smoke-test` 启动，检查 WebView2 初始化、内嵌页面、鼠标投喂、节能和暂停恢复。自动检查不修改登录设置或系统壁纸。浏览器侧的指令测试在仓库根目录运行 `npm run build` 和 `npm test`。

正式发布前还需在真实桌面验证图标双击和拖动、不同缩放率、显示器切换、资源管理器重启、锁屏恢复、全屏视频及退出后原壁纸恢复。
