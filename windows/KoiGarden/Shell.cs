using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Automation;
using System.Windows.Forms;

namespace LuckyWebLab.KoiGarden;

// Explorer has two desktop layouts. The wallpaper owns only its child surface.
// Never hide, destroy or rearrange any of Explorer's own windows.
internal sealed class Shell : IDisposable
{
    delegate bool Visit(IntPtr hwnd, IntPtr data);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string name, string title);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string name, string title);
    [DllImport("user32.dll")] static extern bool EnumWindows(Visit callback, IntPtr data);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
    [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr hwnd, uint msg, IntPtr w, IntPtr l, uint flags, uint timeout, out IntPtr result);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowLong(IntPtr hwnd, int index);
    [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Unicode)] static extern IntPtr CreateWindowEx(
        int ex, string name, string title, int style, int x, int y, int w, int h, IntPtr parent, IntPtr menu, IntPtr instance, IntPtr param);
    [DllImport("user32.dll")] static extern bool DestroyWindow(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr hwnd, uint key, byte alpha, uint flags);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr hwnd, IntPtr after, int x, int y, int w, int h, uint flags);
    [DllImport("user32.dll")] static extern bool ScreenToClient(IntPtr hwnd, ref Point p);
    [DllImport("user32.dll")] static extern bool IsWindow(IntPtr hwnd);
    [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr hwnd);
    [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point p);
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr hwnd, uint flags);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr hwnd, StringBuilder value, int length);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hwnd);
    [DllImport("user32.dll")] internal static extern short GetAsyncKeyState(int key);
    [DllImport("user32.dll")] internal static extern bool GetCursorPos(out Point p);
    [DllImport("dwmapi.dll", EntryPoint = "DwmGetWindowAttribute")] static extern int GetFrame(IntPtr hwnd, int attr, out Rect rect, int size);
    [DllImport("dwmapi.dll", EntryPoint = "DwmGetWindowAttribute")] static extern int GetCloaked(IntPtr hwnd, int attr, out int cloaked, int size);
    [StructLayout(LayoutKind.Sequential)] struct Rect { public int Left, Top, Right, Bottom; }

    const int ExStyle = -20, Layered = 0x80000, NoRedirectionBitmap = 0x200000;
    const int Child = 0x40000000, ClipChildren = 0x02000000, ClipSiblings = 0x04000000;
    const int NoParentNotify = 0x4, BlackRectangle = 0x4;
    const uint NoActivate = 0x10, ShowWindow = 0x40;
    readonly IntPtr desktop, view, iconRoot, parent;
    readonly bool raised;
    internal IntPtr Surface { get; private set; }
    internal Rectangle Bounds { get; }
    internal bool ReusedLayer { get; private set; }
    internal bool Valid => IsWindow(view) && IsWindow(Surface) && GetParent(Surface) == parent;

    private Shell(IntPtr desktop, IntPtr view, IntPtr parent, bool raised, Rectangle bounds)
    {
        this.desktop = desktop;
        this.view = view;
        this.parent = parent;
        this.raised = raised;
        iconRoot = GetAncestor(view, 2);
        Bounds = bounds;
    }

    static Shell Locate(IntPtr progman, Rectangle bounds)
    {
        GetWindowThreadProcessId(progman, out uint explorer);
        bool Owned(IntPtr window) => window != IntPtr.Zero &&
            GetWindowThreadProcessId(window, out uint process) != 0 && process == explorer;
        var view = FindWindowEx(progman, IntPtr.Zero, "SHELLDLL_DefView", null);
        bool raised = (GetWindowLong(progman, ExStyle) & NoRedirectionBitmap) != 0 && view != IntPtr.Zero;
        if (raised && !Owned(FindWindowEx(progman, IntPtr.Zero, "WorkerW", null))) return null;
        var parent = raised ? progman : IntPtr.Zero;
        if (!raised)
        {
            EnumWindows((hwnd, _) =>
            {
                if (!Owned(hwnd)) return true;
                var icons = FindWindowEx(hwnd, IntPtr.Zero, "SHELLDLL_DefView", null);
                if (icons == IntPtr.Zero) return true;
                var worker = FindWindowEx(IntPtr.Zero, hwnd, "WorkerW", null);
                if (!Owned(worker) || !IsWindowVisible(worker)) return true;
                parent = worker;
                view = icons;
                return false;
            }, IntPtr.Zero);
        }
        return parent != IntPtr.Zero && Owned(view) ? new Shell(progman, view, parent, raised, bounds) : null;
    }

    internal static Shell Attach(Rectangle bounds, ref bool requested)
    {
        var progman = FindWindow("Progman", null);
        if (progman == IntPtr.Zero) return null;
        var shell = Locate(progman, bounds);
        if (shell != null) shell.ReusedLayer = !requested;
        else if (!requested)
        {
            // Reuse Explorer's existing wallpaper layer on subsequent launches.
            // Ask at most once per connection, then only observe the new layout.
            requested = true;
            SendMessageTimeout(progman, 0x052C, (IntPtr)13, (IntPtr)1, 2, 1000, out _);
            shell = Locate(progman, bounds);
        }
        return shell != null && shell.CreateSurface() ? shell : null;
    }

    // Exercise both window styles with our own controls, without touching Explorer.
    internal static Shell PreviewSurface(Form host, Control sibling, bool layered)
    {
        var shell = new Shell(host.Handle, sibling.Handle, host.Handle, layered,
            host.RectangleToScreen(host.ClientRectangle));
        if (!shell.CreateSurface()) throw new InvalidOperationException("无法创建测试壁纸层");
        return shell;
    }

    bool CreateSurface()
    {
        var pt = Bounds.Location;
        if (!ScreenToClient(parent, ref pt)) return false;
        Surface = CreateWindowEx(NoParentNotify | (raised ? Layered : 0), "STATIC", "LuckyWebLab.KoiGarden",
            Child | ClipChildren | ClipSiblings | BlackRectangle, pt.X, pt.Y, Bounds.Width, Bounds.Height,
            parent, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero);
        if (Surface == IntPtr.Zero) return false;
        // The raised desktop can composite an almost transparent first frame.
        // Classic desktops keep the child hidden until Reveal.
        if (raised && (!SetLayeredWindowAttributes(Surface, 0, 1, 2) || !Show()))
        {
            Dispose();
            return false;
        }
        return true;
    }

    internal bool Reveal() => Valid && (raised ? SetLayeredWindowAttributes(Surface, 0, 255, 2) : Show());

    bool Show()
    {
        var pt = Bounds.Location;
        return Valid && ScreenToClient(parent, ref pt) &&
            SetWindowPos(Surface, raised ? view : IntPtr.Zero, pt.X, pt.Y, Bounds.Width, Bounds.Height,
                NoActivate | ShowWindow);
    }

    internal bool OverDesktop(Point point, bool startingPress)
    {
        if (!Bounds.Contains(point)) return false;
        var hit = WindowFromPoint(point);
        var root = GetAncestor(hit, 2);
        if (root != iconRoot && root != desktop && root != parent) return false;
        var name = new StringBuilder(64);
        GetClassName(hit, name, name.Capacity);
        string kind = name.ToString();
        if (kind != "SysListView32" && kind != "SHELLDLL_DefView" && kind != "WorkerW" && kind != "Progman")
            return false;
        if (!startingPress || kind != "SysListView32") return true;
        // Consult accessibility only on a desktop press. Do not capture clicks on shortcuts.
        try
        {
            var item = AutomationElement.FromPoint(new System.Windows.Point(point.X, point.Y));
            var type = item?.Current.ControlType;
            return type == ControlType.List || type == ControlType.Pane;
        }
        catch (ElementNotAvailableException) { return false; }
        catch (COMException) { return false; }
        catch (InvalidOperationException) { return false; }
    }

    internal bool Covered(Rectangle workArea)
    {
        // Subtract opaque application windows on this display, including snapped pairs.
        using var visible = new Region(workArea);
        using var identity = new Matrix();
        EnumWindows((hwnd, _) =>
        {
            if (hwnd == iconRoot || hwnd == desktop || hwnd == parent || IsIconic(hwnd) || !IsWindowVisible(hwnd))
                return true;
            if ((GetWindowLong(hwnd, ExStyle) & (Layered | 0x80 | 0x20)) != 0) return true;
            if (GetCloaked(hwnd, 14, out int hidden, 4) == 0 && hidden != 0) return true;
            if (GetFrame(hwnd, 9, out Rect rect, 16) != 0) return true;
            var area = Rectangle.FromLTRB(rect.Left, rect.Top, rect.Right, rect.Bottom);
            if (!workArea.IntersectsWith(area)) return true;
            area.Inflate(2, 2);
            visible.Exclude(area);
            return true;
        }, IntPtr.Zero);
        return visible.GetRegionScans(identity).Length == 0;
    }

    public void Dispose()
    {
        if (Surface != IntPtr.Zero && GetParent(Surface) == parent) DestroyWindow(Surface);
        Surface = IntPtr.Zero;
    }
}
