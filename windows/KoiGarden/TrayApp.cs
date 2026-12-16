using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Win32;
using Microsoft.Web.WebView2.Core;
using Timer = System.Windows.Forms.Timer;

namespace LuckyWebLab.KoiGarden;

internal sealed class TrayApp : ApplicationContext
{
    readonly Settings options = Settings.Load();
    readonly Control dispatcher = new Control();
    readonly Timer monitor = new Timer { Interval = 1100 };
    readonly Timer pointer = new Timer { Interval = 24 };
    readonly ContextMenuStrip menu = new ContextMenuStrip();
    readonly NotifyIcon tray = new NotifyIcon();
    readonly Icon icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
    CoreWebView2Environment environment;
    GardenView garden;
    Shell shell;
    Form preview;
    bool paused, locked, asleep, covered, busy, closing, failed, reset, wasDown = true, pressed;
    Point previous;
    internal int Result { get; private set; } = 1;

    internal TrayApp()
    {
        dispatcher.CreateControl();
        monitor.Tick += (_, _) => CheckDisplay();
        pointer.Tick += (_, _) => TrackPointer();
        if (!Program.SmokeTest)
        {
            menu.ShowImageMargin = true;
            menu.Opening += (_, e) => { BuildMenu(); e.Cancel = false; };
            tray.Icon = icon;
            tray.Text = Program.Title;
            tray.ContextMenuStrip = menu;
            tray.Visible = true;
            tray.DoubleClick += (_, _) => TogglePause();
            SystemEvents.DisplaySettingsChanged += DisplayChanged;
            SystemEvents.SessionSwitch += SessionChanged;
            SystemEvents.PowerModeChanged += PowerChanged;
            Application.ApplicationExit += OnExit;
        }
        dispatcher.BeginInvoke(new Action(Start));
    }

    async void Start()
    {
        try
        {
            environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Data, "Browser"));
            if (closing) return;
            if (Program.SmokeTest)
            {
                await Smoke();
                Result = 0;
                ExitThread();
                return;
            }
            await Reconnect(true);
            if (!closing) monitor.Start();
        }
        catch (Exception e) { StopWithError(e); }
    }

    Screen Display => Screen.AllScreens.FirstOrDefault(s => s.DeviceName == options.Display) ?? Screen.PrimaryScreen;
    bool Frozen => paused || locked || asleep || (options.AutoPause && covered);

    async Task Reconnect(bool first = false)
    {
        if (busy || closing) return;
        busy = true;
        try
        {
            DropSurface();
            reset = failed = covered = false;
            var bounds = Display.Bounds;
            for (int attempt = 0; attempt < 3 && shell == null && !closing; attempt++)
            {
                if (attempt != 0) await Task.Delay(1100);
                if (!closing) shell = Shell.Attach(bounds);
            }
            if (closing) return;
            if (shell == null)
            {
                OpenPreview();
                tray.ShowBalloonTip(6000, "桌面暂不可用", "已切换为窗口预览。右键托盘锦鲤可重新连接桌面。", ToolTipIcon.Warning);
            }

            garden = new GardenView();
            garden.Failed += () => failed = true;
            await garden.Load(environment, shell?.Surface ?? preview.Handle, shell?.Bounds.Size ?? preview.ClientSize);
            if (closing) return;
            if (shell != null && !shell.Show())
            {
                DropSurface();
                OpenPreview();
                garden = new GardenView();
                garden.Failed += () => failed = true;
                await garden.Load(environment, preview.Handle, preview.ClientSize);
            }
            if (closing) return;
            Apply();
            if (first && shell != null && !File.Exists(Path.Combine(Program.Data, "settings.json")))
            {
                tray.ShowBalloonTip(4500, "水庭已启动", "在桌面空白处轻点喂鱼。右键任务栏锦鲤可暂停、设置或退出。", ToolTipIcon.Info);
                Save();
            }
        }
        finally { busy = false; }
    }

    void OpenPreview()
    {
        preview = new Form
        {
            Text = "水庭 · 窗口预览（右键托盘图标重新连接桌面）", Icon = icon,
            BackColor = Color.FromArgb(8, 52, 59), StartPosition = FormStartPosition.CenterScreen,
            ClientSize = new Size(880, 500), MinimumSize = new Size(400, 300)
        };
        preview.ClientSizeChanged += (_, _) =>
        {
            if (preview != null && preview.WindowState != FormWindowState.Minimized)
                garden?.Resize(preview.ClientSize);
        };
        preview.FormClosed += (_, _) => { if (!closing && !busy) Quit(); };
        preview.Show();
    }

    async void CheckDisplay()
    {
        if (busy || closing || locked || asleep) return;
        try
        {
            if (failed || reset || (shell != null && (!shell.Valid || shell.Bounds != Display.Bounds)))
            {
                await Reconnect();
                return;
            }
            covered = shell != null ? options.AutoPause && shell.Covered(Display.WorkingArea)
                : preview?.WindowState == FormWindowState.Minimized;
            Apply();
        }
        catch (Exception e) { StopWithError(e); }
    }

    // Poll only the current pointer while active. No global hooks or input interception.
    void TrackPointer()
    {
        if (closing || busy || shell == null || garden == null) return;
        if (!Shell.GetCursorPos(out var point)) return;
        bool down = (Shell.GetAsyncKeyState(1) & 0x8000) != 0;
        bool start = down && !wasDown;
        wasDown = down;
        if (!start && down && !pressed) return;
        if (!start && down == pressed && point == previous) return;
        previous = point;
        bool over = shell.OverDesktop(point, start);
        if (!over && !pressed) return;
        string action = !over ? "cancel" : start ? "down" : !down && pressed ? "up" : "move";
        pressed = over && down;
        var box = shell.Bounds;
        try { garden.Pointer(action, (point.X - box.Left) / (double)box.Width, (point.Y - box.Top) / (double)box.Height, pressed); }
        catch (Exception e) when (e is InvalidOperationException || e is System.Runtime.InteropServices.COMException)
        {
            failed = true;
            StopPointer();
        }
    }

    void StopPointer()
    {
        pointer.Stop();
        pressed = false;
        wasDown = true;
    }

    void Apply()
    {
        if (closing) return;
        bool battery = SystemInformation.PowerStatus.PowerLineStatus == PowerLineStatus.Offline;
        garden?.Apply(options.State(Frozen, battery));
        if (options.Interact && !Frozen && shell != null) pointer.Start();
        else StopPointer();
        tray.Text = "水庭 · " + (paused ? "暂停中" : Frozen ? "自动暂停" : preview != null ? "窗口预览" :
            battery && options.SaveBattery ? "电池节能" : "正在运行") + " · 右键设置";
    }

    void TogglePause()
    {
        paused = !paused;
        Apply();
    }

    void Save()
    {
        try { options.Save(); }
        catch (Exception e) when (e is IOException || e is UnauthorizedAccessException)
        {
            tray.ShowBalloonTip(4000, "无法保存设置", "本次设置仍然生效，请检查本地应用数据目录权限。", ToolTipIcon.Warning);
        }
    }

    void BuildMenu()
    {
        while (menu.Items.Count > 0) menu.Items[0].Dispose();
        ToolStripMenuItem Item(string label, Action click, bool check = false)
        {
            var item = new ToolStripMenuItem(label) { Checked = check };
            item.Click += (_, _) => click();
            menu.Items.Add(item);
            return item;
        }
        void Change(Action edit)
        {
            edit();
            Save();
            if (!options.AutoPause) covered = false;
            Apply();
        }
        void Toggle(string label, bool state, Action<bool> edit) =>
            Item(label, () => Change(() => edit(!state)), state);
        void Options(string label, string[] names, int value, Action<int> edit)
        {
            var list = Item(label, () => { });
            for (int i = 0; i < names.Length; i++)
            {
                int idx = i;
                var item = new ToolStripMenuItem(names[idx]) { Checked = idx == value };
                item.Click += (_, _) => Change(() => edit(idx));
                list.DropDownItems.Add(item);
            }
        }
        Item(paused ? "继续播放" : "暂停壁纸", TogglePause);
        Item("重新连接桌面", () => { reset = true; CheckDisplay(); }).Enabled = !busy;
        menu.Items.Add(new ToolStripSeparator());
        var screens = Screen.AllScreens;
        string[] displays = new[] { "跟随主显示器" }.Concat(screens.Select((s, i) =>
            $"显示器 {i + 1}   {s.Bounds.Width} × {s.Bounds.Height}" + (s.Primary ? "（主）" : ""))).ToArray();
        Options("显示器", displays, Array.FindIndex(screens, s => s.DeviceName == options.Display) + 1,
            i => { options.Display = i == 0 ? "" : screens[i - 1].DeviceName; reset = true; });
        Options("光线", new[] { "跟随本地时间", "晴昼", "月夜" }, options.Lighting, i => options.Lighting = i);
        var brightness = new[] { 35, 50, 65, 80, 94, 100 };
        var speed = new[] { 40, 60, 85, 100, 125, 150 };
        Options("亮度", brightness.Select(n => n + "%").ToArray(), Array.IndexOf(brightness, options.Brightness), i => options.Brightness = brightness[i]);
        Options("游速", speed.Select(n => n + "%").ToArray(), Array.IndexOf(speed, options.Speed), i => options.Speed = speed[i]);
        Options("帧率上限", new[] { "15 FPS", "24 FPS", "30 FPS", "60 FPS" }, options.Rate, i => options.Rate = i);
        Toggle("鼠标互动", options.Interact, v => options.Interact = v);
        Toggle("鼠标涟漪", options.Ripples, v => options.Ripples = v);
        Toggle("飘落花瓣", options.Flowers, v => options.Flowers = v);
        Toggle("夜间流萤", options.Flies, v => options.Flies = v);
        menu.Items.Add(new ToolStripSeparator());
        Toggle("桌面被遮挡时暂停", options.AutoPause, v => options.AutoPause = v);
        Toggle("电池供电时限制为 15 FPS", options.SaveBattery, v => options.SaveBattery = v);
        try
        {
            bool auto = Settings.LaunchAtLogin;
            Item("登录时启动", () =>
            {
                try { Settings.LaunchAtLogin = !auto; }
                catch (Exception e) { MessageBox.Show(e.Message, Program.Title); }
            }, auto);
        }
        catch (UnauthorizedAccessException) { }
        menu.Items.Add(new ToolStripSeparator());
        Item("动态壁纸馆", () => Program.Open(Program.Gallery));
        Item("关于水庭", () => MessageBox.Show("水庭 1.0.0 · Windows x64 试用版\nLuckyGhostStudio\n\n轻点空白桌面撒食，长按引鱼，画圈邀鱼绕月起舞。\n桌面框选仍由 Windows 处理。\n\nWebView2 许可与本地设置\n" + Program.Data, Program.Title));
        Item("退出水庭", Quit);
    }

    void Post(Action action)
    {
        if (!closing && dispatcher.IsHandleCreated) dispatcher.BeginInvoke(action);
    }
    void DisplayChanged(object sender, EventArgs e) => Post(() => reset = true);
    void SessionChanged(object sender, SessionSwitchEventArgs e) => Post(() =>
    {
        if (e.Reason == SessionSwitchReason.SessionLock) locked = true;
        if (e.Reason == SessionSwitchReason.SessionUnlock) locked = false;
        Apply();
    });
    void PowerChanged(object sender, PowerModeChangedEventArgs e) => Post(() =>
    {
        if (e.Mode == PowerModes.Suspend) asleep = true;
        if (e.Mode == PowerModes.Resume) asleep = false;
        Apply();
    });
    void OnExit(object sender, EventArgs e) => Shutdown();
    void DropSurface()
    {
        StopPointer();
        garden?.Dispose();
        garden = null;
        shell?.Dispose();
        shell = null;
        preview?.Dispose();
        preview = null;
    }
    void StopWithError(Exception e)
    {
        if (closing) return;
        Program.Report(e);
        ExitThread();
    }

    void Quit()
    {
        Result = 0;
        ExitThread();
    }

    void Shutdown()
    {
        if (closing) return;
        closing = true;
        monitor.Stop();
        if (!Program.SmokeTest)
        {
            Application.ApplicationExit -= OnExit;
            SystemEvents.DisplaySettingsChanged -= DisplayChanged;
            SystemEvents.SessionSwitch -= SessionChanged;
            SystemEvents.PowerModeChanged -= PowerChanged;
        }
        tray.Visible = false;
        DropSurface();
    }
    protected override void ExitThreadCore() { Shutdown(); base.ExitThreadCore(); }
    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            Shutdown();
            tray.Dispose();
            icon.Dispose();
            menu.Dispose();
            monitor.Dispose();
            pointer.Dispose();
            dispatcher.Dispose();
        }
        base.Dispose(disposing);
    }

    // CI exercises the actual embedded WebView and bridge in a standalone window.
    // It never changes the runner's wallpaper or login settings.
    async Task Smoke()
    {
        OpenPreview();
        garden = new GardenView();
        await garden.Load(environment, preview.Handle, preview.ClientSize);
        garden.Apply(options.State(false, true));
        garden.Pointer("down", 0.5, 0.5, true);
        garden.Pointer("up", 0.5, 0.5, false);
        await Task.Delay(280);
        var result = await garden.Inspect("!!(document.querySelector('#pool')?.width && fish.length === 5 && settings.rate === 0 && feed.length > 0)");
        if (result != "true") throw new InvalidOperationException("WebView2 载入或投喂检查失败");
        garden.Apply(options.State(true, false));
        await Task.Delay(250);
        if (await garden.Inspect("paused && settings.rate === 2") != "true")
            throw new InvalidOperationException("暂停与恢复帧率检查失败");
        garden.Apply(options.State(false, false));
        await Task.Delay(200);
        if (await garden.Inspect("!paused") != "true") throw new InvalidOperationException("恢复播放检查失败");
    }
}
