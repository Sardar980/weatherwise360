"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CloudSun,
  ImagePlus,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  DEFAULT_WALLPAPER_SETTINGS,
  WALLPAPER_SCENES,
  WALLPAPER_SYNC_EVENT,
  WallpaperCategory,
  WallpaperSettings,
  loadWallpaperSettings,
  saveWallpaperSettings,
} from "@/lib/wallpapers";

const CATEGORIES: { id: WallpaperCategory; label: string }[] = [
  { id: "all", label: "All Scenes" },
  { id: "sunny", label: "Sunny & Golden" },
  { id: "rain", label: "Rain & Storm" },
  { id: "snow", label: "Snow & Alpine" },
  { id: "ocean", label: "Ocean & Nature" },
  { id: "night", label: "Night & Aurora" },
];

export default function WallpapersPage() {
  const [settings, setSettings] = useState<WallpaperSettings>(DEFAULT_WALLPAPER_SETTINGS);
  const [category, setCategory] = useState<WallpaperCategory>("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const sync = (detail?: WallpaperSettings) => {
      setSettings(detail || loadWallpaperSettings());
    };
    const raf = window.requestAnimationFrame(() => sync());
    const onSync = (event: Event) => {
      sync((event as CustomEvent<WallpaperSettings>).detail);
    };
    window.addEventListener(WALLPAPER_SYNC_EVENT, onSync);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(WALLPAPER_SYNC_EVENT, onSync);
    };
  }, []);

  const update = (patch: Partial<WallpaperSettings>, message: string) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      saveWallpaperSettings(next);
      return next;
    });
    setNotice(message);
  };

  const handleUpload = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice("Please select a valid image file (PNG, JPG, WEBP).");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setNotice("Please choose an image smaller than 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      update(
        {
          custom: String(reader.result),
          auto: false,
          weatherSync: false,
        },
        "Custom wallpaper applied across WeatherWise 360."
      );
    };
    reader.readAsDataURL(file);
  };

  const activeScene =
    WALLPAPER_SCENES.find((s) => s.id === settings.scene) || WALLPAPER_SCENES[0];
  const activePreview = settings.custom || activeScene.image;

  const filtered = WALLPAPER_SCENES.filter((scene) => {
    if (category !== "all" && scene.category !== category) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        scene.name.toLowerCase().includes(q) ||
        scene.description.toLowerCase().includes(q) ||
        scene.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <AppShell
      title="Premium Wallpapers Library"
      subtitle="Curated high-resolution weather atmospheres synchronized with live conditions and ambient motion."
    >
      <div className="space-y-6">
        {/* Active atmosphere hero */}
        <section className="ww-premium-card overflow-hidden p-4 sm:p-6">
          <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
            <div
              className="relative min-h-[210px] overflow-hidden rounded-2xl border border-white/15 bg-cover bg-center"
              style={{ backgroundImage: `url("${activePreview}")` }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-300/35 bg-slate-950/70 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
                    <Sparkles size={12} /> Active Atmosphere
                  </span>
                  <h2 className="mt-1.5 text-xl font-bold text-white">
                    {settings.custom ? "Personal Uploaded Scene" : activeScene.name}
                  </h2>
                  <p className="text-xs text-slate-300">
                    {settings.custom ? "Saved locally in your browser" : activeScene.description}
                  </p>
                </div>
                {settings.custom && (
                  <button
                    type="button"
                    onClick={() =>
                      update(
                        { custom: "", scene: "sunny", weatherSync: true, auto: true },
                        "Restored dynamic weather-synced wallpapers."
                      )
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/20 bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900"
                  >
                    <RotateCcw size={13} /> Restore Defaults
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() =>
                    update(
                      { weatherSync: !settings.weatherSync, custom: "" },
                      settings.weatherSync
                        ? "Live weather wallpaper sync paused."
                        : "Live weather wallpaper sync enabled."
                    )
                  }
                  className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-white/10 bg-white/[.04] px-4 py-2.5 text-left transition hover:bg-white/[.08]"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      <CloudSun size={15} className="text-sky-300" /> Live Weather Sync
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Automatically match skies to active weather
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      settings.weatherSync
                        ? "bg-emerald-500/20 text-emerald-200"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {settings.weatherSync ? "ON" : "OFF"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    update(
                      { auto: !settings.auto, custom: "" },
                      settings.auto
                        ? "Automatic wallpaper rotation paused."
                        : "Automatic wallpaper rotation enabled."
                    )
                  }
                  className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-white/10 bg-white/[.04] px-4 py-2.5 text-left transition hover:bg-white/[.08]"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      <RotateCw size={15} className="text-amber-300" /> Auto Rotation
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Cycle scenes every {settings.interval}s
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      settings.auto
                        ? "bg-emerald-500/20 text-emerald-200"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {settings.auto ? "ON" : "OFF"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    update(
                      { animated: !settings.animated },
                      settings.animated
                        ? "Atmospheric motion effects paused."
                        : "Atmospheric motion effects enabled."
                    )
                  }
                  className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-white/10 bg-white/[.04] px-4 py-2.5 text-left transition hover:bg-white/[.08]"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      {settings.animated ? (
                        <Play size={15} className="text-sky-300" />
                      ) : (
                        <Pause size={15} className="text-slate-400" />
                      )}
                      Scene Animation
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Subtle atmospheric motion &amp; particle depth
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      settings.animated
                        ? "bg-emerald-500/20 text-emerald-200"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {settings.animated ? "ON" : "OFF"}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Rotation interval"
                  value={settings.interval}
                  onChange={(e) =>
                    update(
                      { interval: Number(e.target.value) },
                      `Rotation interval set to ${e.target.value}s.`
                    )
                  }
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-slate-900/90 px-3 text-xs font-semibold text-white outline-none"
                >
                  <option value={10}>Every 10 seconds</option>
                  <option value={15}>Every 15 seconds</option>
                  <option value={30}>Every 30 seconds</option>
                  <option value={60}>Every 1 minute</option>
                  <option value={120}>Every 2 minutes</option>
                  <option value={300}>Every 5 minutes</option>
                </select>

                <label className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400">
                  <ImagePlus size={15} /> Upload Custom
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          </div>

          {notice && (
            <div className="mt-4 rounded-xl border border-sky-400/30 bg-sky-500/15 px-3.5 py-2 text-xs font-medium text-sky-100">
              {notice}
            </div>
          )}
        </section>

        {/* Filter & Search Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  category === cat.id
                    ? "border-sky-400/50 bg-sky-500/20 text-white"
                    : "border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/[.08]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search wallpapers..."
              className="min-h-[40px] w-full rounded-xl border border-white/15 bg-slate-900/75 pl-9 pr-3 text-xs text-white placeholder:text-slate-400 outline-none focus:border-sky-400"
            />
          </div>
        </div>

        {/* Gallery Grid */}
        <div className="grid gap-3.5 grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((scene) => {
            const isSelected = !settings.custom && settings.scene === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() =>
                  update(
                    { scene: scene.id, custom: "", weatherSync: false, auto: false },
                    `${scene.name} is now your active WeatherWise 360 wallpaper.`
                  )
                }
                className={`group overflow-hidden rounded-2xl border text-left transition ${
                  isSelected
                    ? "border-sky-400 ring-2 ring-sky-400/35"
                    : "border-white/12 bg-slate-950/60 hover:border-sky-400/45"
                }`}
              >
                <div
                  className="relative h-36 w-full bg-cover bg-center transition duration-500 group-hover:scale-105"
                  style={{ backgroundImage: `url("${scene.image}")` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-black/20" />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-950/70 px-2 py-0.5 text-xs">
                    {scene.icon}
                  </span>
                  {isSelected && (
                    <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                      <Check size={11} /> Active
                    </span>
                  )}
                </div>
                <div className="bg-slate-950/80 p-3">
                  <div className="text-sm font-bold text-white">{scene.name}</div>
                  <div className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                    {scene.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
