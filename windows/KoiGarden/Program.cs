using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace LuckyWebLab.KoiGarden;

internal static class Program
{
    internal const string Title = "水庭 · Koi Garden";
    internal static readonly System.Drawing.Color PondColor = System.Drawing.Color.FromArgb(7, 52, 64);
    internal const string Gallery = "https://luckyghoststudio.github.io/LuckyWebLab/#/wallpapers";
    internal static string Data { get; private set; }
    internal static bool SmokeTest { get; private set; }

    [STAThread]
    static int Main(string[] args)
    {
        SmokeTest = args.Contains("--smoke-test");
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.ThrowException);
        try
        {
            using var instance = new Mutex(true, @"Local\LuckyWebLab.KoiGarden" + (SmokeTest ? ".Test" : ""), out bool first);
            if (!first)
            {
                if (!SmokeTest) MessageBox.Show("水庭正在运行。请在任务栏右下角或隐藏图标中找到锦鲤，右键可设置或退出。", Title);
                return 2;
            }
            Data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "LuckyWebLab", SmokeTest ? "KoiGarden-Smoke" : "KoiGarden");
            Directory.CreateDirectory(Data);
            string sdk = Path.Combine(Data, "WebView2-1.0.3650.58-x64");
            Directory.CreateDirectory(sdk);
            InstallResource("WebView2Loader.dll", Path.Combine(sdk, "WebView2Loader.dll"));
            InstallResource("WebView2-LICENSE.txt", Path.Combine(sdk, "LICENSE.txt"));
            InstallResource("WebView2-NOTICE.txt", Path.Combine(sdk, "NOTICE.txt"));
            var core = Path.Combine(sdk, "Microsoft.Web.WebView2.Core.dll");
            InstallResource("WebView2.Core.dll", core);
            // The SDK lives outside the executable's probing directory. Resolve
            // only its exact assembly identity from the verified bundled copy.
            var managed = Assembly.LoadFrom(core);
            AppDomain.CurrentDomain.AssemblyResolve += (_, request) =>
                request.Name == managed.FullName ? managed : null;
            return Start(sdk);
        }
        catch (Exception error)
        {
            Report(error);
            return 1;
        }
    }

    // Resolve the packaged SDK before JIT compilation of methods using its types.
    [MethodImpl(MethodImplOptions.NoInlining)]
    static int Start(string sdk)
    {
        // The controller property alone takes effect too late for WebView2's initial clear.
        Environment.SetEnvironmentVariable("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", PondColor.ToArgb().ToString("X8"),
            EnvironmentVariableTarget.Process);
        CoreWebView2Environment.SetLoaderDllFolderPath(sdk);
        try { CoreWebView2Environment.GetAvailableBrowserVersionString(); }
        catch (WebView2RuntimeNotFoundException) when (!SmokeTest)
        {
            if (MessageBox.Show("这台电脑缺少 Microsoft Edge WebView2 运行时。要打开微软官方下载页吗？\n\n安装 Evergreen 运行时后，请重新打开水庭。",
                Title, MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                Open("https://developer.microsoft.com/microsoft-edge/webview2/#download-section");
            return 3;
        }
        SynchronizationContext.SetSynchronizationContext(new WindowsFormsSynchronizationContext());
        using var app = new TrayApp();
        Application.Run(app);
        return app.Result;
    }

    internal static void Open(string uri) => Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true });

    internal static void Report(Exception error)
    {
        string log = Path.Combine(Data ?? Path.GetTempPath(), "last-error.txt");
        try { File.WriteAllText(log, error.ToString()); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        if (!SmokeTest) MessageBox.Show("水庭遇到问题。\n" + error.GetBaseException().Message + "\n\n错误详情保存在\n" + log,
            Title, MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }

    internal static string Read(string name) => Encoding.UTF8.GetString(Bytes(name));

    static byte[] Bytes(string name)
    {
        using var stream = typeof(Program).Assembly.GetManifestResourceStream(name)
            ?? throw new FileNotFoundException(name);
        using var output = new MemoryStream();
        stream.CopyTo(output);
        return output.ToArray();
    }

    static void InstallResource(string name, string path)
    {
        byte[] content = Bytes(name);
        if (File.Exists(path) && File.ReadAllBytes(path).SequenceEqual(content)) return;
        var temp = path + ".tmp";
        File.WriteAllBytes(temp, content);
        if (File.Exists(path)) File.Replace(temp, path, null);
        else File.Move(temp, path);
    }
}
