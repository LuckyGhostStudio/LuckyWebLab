using System;
using System.Drawing;
using System.Globalization;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;

namespace LuckyWebLab.KoiGarden;

internal sealed class GardenView : IDisposable
{
    CoreWebView2Controller controller;
    CoreWebView2 web;
    string lastState;
    bool disposed, ready, lowMemory;
    internal event Action Failed;

    // Keep WebView2 startup and the expensive initial canvas draw off Explorer's window tree.
    internal async Task Prepare(CoreWebView2Environment environment, IntPtr stagingWindow, Size size)
    {
        var next = await environment.CreateCoreWebView2ControllerAsync(stagingWindow);
        if (disposed) { next.Close(); return; }
        controller = next;
        controller.IsVisible = false;
        Resize(size);
        web = controller.CoreWebView2;
        web.Settings.AreDefaultContextMenusEnabled = false;
        web.Settings.AreDevToolsEnabled = false;
        web.Settings.AreBrowserAcceleratorKeysEnabled = false;
        web.Settings.IsZoomControlEnabled = false;
        web.Settings.AreHostObjectsAllowed = false;
        web.Settings.IsStatusBarEnabled = false;
        web.Settings.IsWebMessageEnabled = true;
        web.NewWindowRequested += (_, e) => e.Handled = true;
        web.PermissionRequested += (_, e) => e.State = CoreWebView2PermissionState.Deny;
        web.DownloadStarting += (_, e) => e.Cancel = true;
        var loaded = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
        bool started = false;
        web.NavigationStarting += (_, e) =>
        {
            if (started) e.Cancel = true;
            started = true;
        };
        web.NavigationCompleted += (_, e) => loaded.TrySetResult(e.IsSuccess);
        web.ProcessFailed += (_, e) =>
        {
            if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited ||
                e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited)
            {
                if (!ready) loaded.TrySetResult(false);
                else Failed?.Invoke();
            }
        };
        await web.AddScriptToExecuteOnDocumentCreatedAsync(Program.Read("bridge.js"));
        if (disposed) return;
        const string policy = "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'\">";
        web.NavigateToString(Program.Read("garden.html").Replace("<head>", "<head>" + policy));
        if (await Task.WhenAny(loaded.Task, Task.Delay(20000)) != loaded.Task || !loaded.Task.Result)
            throw new InvalidOperationException("无法载入内置的水庭页面。");
    }

    internal void ShowAt(IntPtr parent, Size size)
    {
        controller.ParentWindow = parent;
        Resize(size);
        controller.IsVisible = true;
        ready = true;
    }

    internal void ReduceMemory(bool value)
    {
        if (!ready || value == lowMemory) return;
        try
        {
            web.MemoryUsageTargetLevel = value ? CoreWebView2MemoryUsageTargetLevel.Low
                                               : CoreWebView2MemoryUsageTargetLevel.Normal;
        }
        catch (NotImplementedException) { /* Older WebView2 runtimes. */ }
        lowMemory = value;
    }

    internal void Resize(Size size)
    {
        if (controller == null || size.Width <= 0 || size.Height <= 0) return;
        controller.Bounds = new Rectangle(Point.Empty, size);
        controller.NotifyParentWindowPositionChanged();
    }

    internal void Apply(string state)
    {
        if (!ready || state == lastState) return;
        web.PostWebMessageAsJson(state);
        lastState = state;
    }

    internal void Pointer(string action, double x, double y, bool pressed)
    {
        if (!ready) return;
        web.PostWebMessageAsJson(string.Format(CultureInfo.InvariantCulture,
            "{{\"kind\":\"pointer\",\"action\":\"{0}\",\"x\":{1:F6},\"y\":{2:F6},\"pressed\":{3}}}",
            action, x, y, pressed ? "true" : "false"));
    }

    internal Task<string> Inspect(string expression) => web.ExecuteScriptAsync(expression);

    public void Dispose()
    {
        disposed = true;
        ready = false;
        if (controller == null) return;
        try { controller.Close(); }
        catch (Exception e) when (e is InvalidOperationException || e is System.Runtime.InteropServices.COMException) { }
        controller = null;
        web = null;
    }
}
