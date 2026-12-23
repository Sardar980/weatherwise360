"use client";

import { useEffect, useState } from "react";
import { ImagePlus, Palette, RotateCw, X } from "lucide-react";

const STORAGE_KEY = "weatherwise360-wallpaper";

const presets = [
  { id: "aurora", name: "Aurora", background: "radial-gradient(ellipse at 75% 15%, rgba(30,180,160,.48), transparent 38%), radial-gradient(ellipse at 20% 75%, rgba(76,70,190,.55), transparent 45%), linear-gradient(135deg,#071b2b,#10152f 55%,#07101e)" },
  { id: "sunset", name: "Sunset", background: "radial-gradient(ellipse at 75% 15%, rgba(255,150,75,.5), transparent 40%), radial-gradient(ellipse at 20% 80%, rgba(180,65,110,.4), transparent 45%), linear-gradient(135deg,#25132d,#302044 55%,#10172b)" },
  { id: "ocean", name: "Ocean", background: "radial-gradient(ellipse at 80% 20%, rgba(20,150,220,.5), transparent 42%), radial-gradient(ellipse at 15% 80%, rgba(20,90,170,.4), transparent 45%), linear-gradient(135deg,#061a32,#092b43 55%,#081526)" },
  { id: "storm", name: "Storm", background: "radial-gradient(ellipse at 70% 15%, rgba(110,120,155,.35), transparent 40%), radial-gradient(ellipse at 20% 80%, rgba(60,75,115,.35), transparent 45%), linear-gradient(135deg,#101522,#202b40 55%,#090e1a)" },
  { id: "night", name: "Midnight", background: "radial-gradient(ellipse at 75% 10%, rgba(90,80,190,.4), transparent 42%), radial-gradient(ellipse at 15% 80%, rgba(35,65,130,.35), transparent 45%), linear-gradient(135deg,#080b22,#171735 55%,#080d19)" },
  { id: "snow", name: "Snow", background: "radial-gradient(ellipse at 75% 15%, rgba(150,205,240,.32), transparent 42%), radial-gradient(ellipse at 15% 80%, rgba(100,145,205,.28), transparent 45%), linear-gradient(135deg,#14263c,#233d59 55%,#101b30)" },
];

type Settings = { mode: "auto" | "preset" | "custom"; preset: string; image: string };

export default function WallpaperManager() {
  const [settings, setSettings] = useState<Settings>({ mode: "preset", preset: "aurora", image: "" });
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [autoIndex, setAutoIndex] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setSettings({ ...{ mode: "preset", preset: "aurora", image: "" }, ...JSON.parse(saved) });
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || settings.mode !== "auto") return;
    const timer = window.setInterval(() => setAutoIndex(i => (i + 1) % presets.length), 20000);
    return () => window.clearInterval(timer);
  }, [ready, settings.mode]);

  function save(next: Settings) {
    setSettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setMessage("Wallpaper preference saved.");
    } catch {
      setMessage("Could not save. Try a smaller image.");
    }
  }

  const activePreset = presets.find(p => p.id === settings.preset) || presets[0];
  const background = settings.mode === "custom" && settings.image
    ? `url("${settings.image}") center / cover no-repeat`
    : settings.mode === "auto"
      ? presets[autoIndex].background
      : activePreset.background;

  function uploadImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage("Please choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMessage("Image is too large. Please choose a file under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => save({ mode: "custom", preset: settings.preset, image: String(reader.result) });
    reader.onerror = () => setMessage("Could not read this image.");
    reader.readAsDataURL(file);
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="ww-wallpaper-background"
        style={{ background }}
      />
      <div className="ww-wallpaper-control">
        <button
          onClick={() => setOpen(v => !v)}
          className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2.5 text-xs font-semibold text-white shadow-xl backdrop-blur-xl hover:bg-slate-800"
          aria-label="Customize wallpaper"
        >
          <Palette size={16} /> Wallpaper
        </button>

        {open && (
          <div className="mt-2 w-[min(320px,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-[#101a2c]/95 p-4 text-white shadow-2xl backdrop-blur-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Your atmosphere</h3>
                <p className="mt-1 text-[11px] text-slate-400">Personalize your weather experience</p>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10" aria-label="Close"><X size={17}/></button>
            </div>

            <button
              onClick={() => { save({ ...settings, mode: "auto" }); setAutoIndex(0); }}
              className={`mb-3 flex w-full items-center justify-between rounded-xl border p-3 text-sm ${settings.mode === "auto" ? "border-blue-400 bg-blue-500/15 text-blue-200" : "border-white/10 bg-white/[.04] text-slate-200"}`}
            >
              <span className="flex items-center gap-2"><RotateCw size={16}/> Auto rotation</span>
              <span className="text-[10px] text-slate-400">Every 20 sec</span>
            </button>

            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">Choose a scene</p>
            <div className="grid grid-cols-3 gap-2">
              {presets.map(p => (
                <button
                  key={p.id}
                  onClick={() => save({ ...settings, mode: "preset", preset: p.id })}
                  className={`overflow-hidden rounded-xl border p-1 text-left ${settings.mode === "preset" && settings.preset === p.id ? "border-blue-400" : "border-white/10"}`}
                >
                  <span className="block h-12 rounded-lg" style={{ background: p.background }}/>
                  <span className="block px-1 py-2 text-[11px] text-slate-200">{p.name}</span>
                </button>
              ))}
            </div>

            <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-400/40 bg-blue-500/10 p-3 text-sm text-blue-200 hover:bg-blue-500/20">
              <ImagePlus size={17}/> Upload your wallpaper
              <input type="file" accept="image/*" className="hidden" onChange={e => uploadImage(e.target.files?.[0])}/>
            </label>
            <p className="mt-2 text-[10px] leading-4 text-slate-500">Your uploaded image is saved in this browser. Maximum file size: 2 MB.</p>
            {message && <p className="mt-3 text-xs text-emerald-300">{message}</p>}
          </div>
        )}
      </div>
    </>
  );
}
