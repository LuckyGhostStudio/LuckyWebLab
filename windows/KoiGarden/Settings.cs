using System;
using System.IO;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

namespace LuckyWebLab.KoiGarden;

internal sealed class Settings
{
    public int Lighting { get; set; }
    public int Brightness { get; set; } = 94;
    public int Speed { get; set; } = 85;
    public int Rate { get; set; } = 2;
    public bool? Adaptive { get; set; }
    // v1.0.0 saved 30 FPS on first launch. Keep other saved caps as explicit choices.
    internal bool UseAdaptive => Adaptive ?? Rate == 2;
    public bool Interact { get; set; } = true;
    public bool Ripples { get; set; } = true;
    public bool Flowers { get; set; } = true;
    public bool Flies { get; set; } = true;
    public bool AutoPause { get; set; } = true;
    public bool SaveBattery { get; set; } = true;
    public string Display { get; set; } = "";

    static string FileName => Path.Combine(Program.Data, "settings.json");
    static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 16384 };

    internal static Settings Load()
    {
        if (Program.SmokeTest || !File.Exists(FileName)) return new Settings();
        try
        {
            var settings = Json.Deserialize<Settings>(File.ReadAllText(FileName));
            if (settings != null && settings.Lighting >= 0 && settings.Lighting <= 2 &&
                settings.Brightness >= 35 && settings.Brightness <= 100 && settings.Speed >= 40 &&
                settings.Speed <= 150 && settings.Rate >= 0 && settings.Rate <= 3) return settings;
        }
        catch (Exception e) when (e is ArgumentException || e is IOException ||
            e is UnauthorizedAccessException || e is InvalidOperationException || e is FormatException ||
            e is OverflowException) { }
        return new Settings();
    }

    internal void Save()
    {
        var temp = FileName + ".tmp";
        File.WriteAllText(temp, Json.Serialize(this));
        if (File.Exists(FileName)) File.Replace(temp, FileName, null);
        else File.Move(temp, FileName);
    }

    internal string State(bool paused, bool battery) => Json.Serialize(new
    {
        kind = "state",
        paused,
        properties = new
        {
            lighting = Lighting, brightness = Brightness, speed = Speed,
            rate = SaveBattery && battery ? 0 : Rate,
            adaptive = UseAdaptive && !(SaveBattery && battery),
            interact = Interact, ripples = Ripples, flowers = Flowers, flies = Flies
        }
    });

    // Only changed by the explicit, unchecked-by-default tray menu item.
    const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    const string Value = "LuckyWebLab.KoiGarden";
    static string Command => "\"" + Application.ExecutablePath + "\"";
    internal static bool LaunchAtLogin
    {
        get
        {
            using var key = Registry.CurrentUser.OpenSubKey(RunKey);
            return string.Equals(key?.GetValue(Value) as string, Command, StringComparison.OrdinalIgnoreCase);
        }
        set
        {
            using var key = Registry.CurrentUser.CreateSubKey(RunKey);
            if (value) key.SetValue(Value, Command);
            else key.DeleteValue(Value, false);
        }
    }
}
