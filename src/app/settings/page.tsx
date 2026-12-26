"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Settings, LoaderCircle, CheckCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [unit, setUnit] = useState("C");
  const [city, setCity] = useState("");
  const [notifications, setNotifications] = useState(true);
  const [language, setLanguage] = useState("en");
  const [autoLocation, setAutoLocation] = useState(true);
  const [timeFormat, setTimeFormat] = useState("12");
  const [wallpaperAuto, setWallpaperAuto] = useState(true);
  const [weatherSync, setWeatherSync] = useState(true);
  const [wallpaperInterval, setWallpaperInterval] = useState("15");
  const [animations, setAnimations] = useState(true);
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    async function loadSettings() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("temperature_unit, default_city, notifications_enabled, language")
        .eq("id", user.id)
        .maybeSingle();

      const localLastCity = (() => {
        try {
          return localStorage.getItem("ww360-last-city") || "";
        } catch {
          return "";
        }
      })();

      if (error) {
        setMessage("Settings load nahi ho sakin: " + error.message);
      } else if (data) {
        setUnit(data.temperature_unit || "C");
        setCity(data.default_city || localLastCity || "Havelian");
        setNotifications(data.notifications_enabled ?? true);
        setLanguage(data.language || "en");
      } else {
        setCity(localLastCity || "Havelian");
      }

      try {
        const gps = localStorage.getItem("ww360-auto-location");
        if (gps !== null) setAutoLocation(gps === "true");
        setTimeFormat(localStorage.getItem("ww360-time-format") || "12");
        const wallpaper = JSON.parse(localStorage.getItem("weatherwise360-wallpaper-v2") || "{}");
        setWallpaperAuto(wallpaper.auto !== false);
        setWeatherSync(wallpaper.weatherSync !== false);
        setWallpaperInterval(String(wallpaper.interval || 15));
        setAnimations(wallpaper.animated !== false);
        setTheme(localStorage.getItem("ww360-theme") || "dark");
      } catch {}
      setLoading(false);
    }

    void loadSettings();
  }, [supabase, router]);

  async function saveSettings() {
    setSaving(true);
    setMessage("");

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const cleanCity = city.trim() || "Havelian";

    const { error } = await supabase
      .from("profiles")
      .update({
        temperature_unit: unit,
        default_city: cleanCity,
        notifications_enabled: notifications,
        language,
      })
      .eq("id", user.id);

    if (error) {
      setMessage("Save failed: " + error.message);
    } else {
      setMessage("Settings successfully saved!");
    }

    try {
      localStorage.setItem("ww360-last-city", cleanCity);
      localStorage.setItem("ww360-auto-location", String(autoLocation));
      localStorage.setItem("ww360-time-format", timeFormat);
      localStorage.setItem("ww360-theme", theme);
      const currentWallpaper = JSON.parse(localStorage.getItem("weatherwise360-wallpaper-v2") || "{}");
      localStorage.setItem("weatherwise360-wallpaper-v2", JSON.stringify({
        ...currentWallpaper,
        auto: wallpaperAuto,
        weatherSync,
        interval: Number(wallpaperInterval),
        animated: animations
      }));
    } catch {}
    setSaving(false);
  }

  if (loading) {
    return (
      <main className="weather-shell min-h-screen flex items-center justify-center text-white">
        <LoaderCircle className="animate-spin mr-2" /> Loading settings...
      </main>
    );
  }

  return (
    <main className="weather-shell min-h-screen p-4 md:p-8 text-white">
      <div className="max-w-3xl mx-auto">
        <Link href="/" className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-8">
          <ArrowLeft size={18} /> Back to Overview
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 rounded-xl bg-blue-500/15 text-blue-400">
            <Settings size={26} />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Personal Settings</h1>
            <p className="text-slate-400">Customize your WeatherWise 360 experience.</p>
          </div>
        </div>

        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 space-y-7">
          <div>
            <h2 className="font-semibold text-lg mb-3">Temperature Unit</h2>
            <div className="flex gap-3">
              {["C", "F"].map((value) => (
                <button
                  key={value}
                  onClick={() => setUnit(value)}
                  className={`px-6 py-3 rounded-xl border ${unit === value ? "bg-blue-600 border-blue-500" : "bg-slate-800 border-white/10"}`}
                >
                  {value === "C" ? "Celsius (°C)" : "Fahrenheit (°F)"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-semibold text-lg mb-3">Default Location</h2>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter your default city"
              className="w-full rounded-xl bg-slate-800 border border-white/10 px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <h2 className="font-semibold text-lg mb-3">Notifications</h2>
            <label className="flex items-center justify-between gap-4 rounded-xl bg-slate-800 p-4 cursor-pointer">
              <span>
                <span className="block font-medium">Weather Notifications</span>
                <span className="block text-sm text-slate-400">Enable weather alert notifications in the app.</span>
              </span>
              <input
                type="checkbox"
                checked={notifications}
                onChange={(e) => setNotifications(e.target.checked)}
                className="w-5 h-5 accent-blue-500"
              />
            </label>
          </div>

          <div>
            <h2 className="font-semibold text-lg mb-3">Language</h2>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl bg-slate-800 border border-white/10 px-4 py-3 text-white"
            >
              <option value="en">English</option>
              <option value="ur">Urdu</option>
            </select>
          </div>

          <div className="border-t border-white/10 pt-6 space-y-5">
            <div>
              <h2 className="font-semibold text-lg mb-3">Location & Privacy</h2>
              <label className="flex items-center justify-between gap-4 rounded-xl bg-slate-800 p-4 cursor-pointer">
                <span><span className="block font-medium">Automatic GPS Location</span><span className="block text-sm text-slate-400">When enabled, use your current location. When disabled, keep your selected city.</span></span>
                <input type="checkbox" checked={autoLocation} onChange={e => setAutoLocation(e.target.checked)} className="w-5 h-5 accent-blue-500"/>
              </label>
            </div>
            <div>
              <h2 className="font-semibold text-lg mb-3">Wallpaper Experience</h2>
              <div className="space-y-3">
                {(
                  [
                    ["Automatic wallpaper rotation", wallpaperAuto, setWallpaperAuto],
                    ["Match wallpapers to live weather", weatherSync, setWeatherSync],
                    ["Atmospheric animations", animations, setAnimations],
                  ] as Array<[string, boolean, (value: boolean) => void]>
                ).map(([label, value, setter]) => (
                  <label key={label} className="flex items-center justify-between gap-4 rounded-xl bg-slate-800 p-4 cursor-pointer">
                    <span className="font-medium">{label}</span>
                    <input type="checkbox" checked={value} onChange={e => setter(e.target.checked)} className="w-5 h-5 accent-blue-500"/>
                  </label>
                ))}
                <label className="block text-sm text-slate-300">Wallpaper change interval
                  <select value={wallpaperInterval} onChange={e => setWallpaperInterval(e.target.value)} className="mt-2 w-full rounded-xl bg-slate-800 border border-white/10 px-4 py-3 text-white">
                    <option value="10">Every 10 seconds</option><option value="15">Every 15 seconds</option><option value="30">Every 30 seconds</option><option value="60">Every minute</option><option value="120">Every 2 minutes</option><option value="300">Every 5 minutes</option>
                  </select>
                </label>
              </div>
            </div>
            <div>
              <h2 className="font-semibold text-lg mb-3">Display Preferences</h2>
              <label className="block text-sm text-slate-300">Clock format
                <select value={timeFormat} onChange={e => setTimeFormat(e.target.value)} className="mt-2 w-full rounded-xl bg-slate-800 border border-white/10 px-4 py-3 text-white">
                  <option value="12">12-hour clock</option><option value="24">24-hour clock</option>
                </select>
              </label>
              <label className="block text-sm text-slate-300 mt-4">Appearance
                <select value={theme} onChange={e => setTheme(e.target.value)} className="mt-2 w-full rounded-xl bg-slate-800 border border-white/10 px-4 py-3 text-white">
                  <option value="dark">Dark premium</option><option value="light">Light preference</option>
                </select>
                <span className="block text-xs text-slate-500 mt-1">Saved as a display preference for future theme support.</span>
              </label>
            </div>
          </div>

          <button
            onClick={saveSettings}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-5 py-3 font-semibold"
          >
            {saving ? <LoaderCircle className="animate-spin" size={18} /> : <Save size={18} />}
            {saving ? "Saving..." : "Save Settings"}
          </button>

          {message && (
            <p className={`text-sm flex items-center gap-2 ${message.includes("successfully") ? "text-green-400" : "text-red-400"}`}>
              {message.includes("successfully") && <CheckCircle size={17} />}
              {message}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
