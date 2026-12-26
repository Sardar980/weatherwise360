"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Pause, Play, SkipForward, Sparkles, X } from "lucide-react";

type Slide = {
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
};

const INTRO_SLIDES: Slide[] = [
  {
    eyebrow: "WEATHERWISE 360 · VERSION 3.0",
    title: "Global Atmospheric Intelligence",
    subtitle:
      "Real-time Open-Meteo telemetry, hourly and 16-day forecasts, air quality, and live severe-weather advisories.",
    image:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=2000&q=85",
  },
  {
    eyebrow: "3D WORLD GEOGRAPHY EXPLORER",
    title: "Karakoram Peaks, Oceans, Lakes & Dams",
    subtitle:
      "Explore K2, Nanga Parbat, Hunza, Tarbela & Diamer-Bhasha dams, Lake Baikal, major islands, and world rivers in 3D.",
    image:
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=85",
  },
  {
    eyebrow: "ISLAMIC CENTER & AI ASSISTANT",
    title: "Complete Quran, Verified Adhan, Qibla & Smart Briefings",
    subtitle:
      "114 Surahs, 30 Juz, verified Public Domain Adhan voices, great-circle Qibla compass, and context-aware weather intelligence.",
    image:
      "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=2000&q=85",
  },
];

const TOTAL_DURATION_MS = 15000;

type CinematicIntroModalProps = {
  open: boolean;
  onClose: () => void;
};

export default function CinematicIntroModal({ open, onClose }: CinematicIntroModalProps) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      setElapsedMs(0);
      setPaused(false);
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || paused) return;
    const timer = window.setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + 100;
        if (next >= TOTAL_DURATION_MS) {
          window.clearInterval(timer);
          window.setTimeout(onClose, 180);
          return TOTAL_DURATION_MS;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [open, paused, onClose]);

  if (!open || typeof document === "undefined") return null;

  const progressPct = Math.min(100, (elapsedMs / TOTAL_DURATION_MS) * 100);
  const slideIndex = Math.min(
    INTRO_SLIDES.length - 1,
    Math.floor((elapsedMs / TOTAL_DURATION_MS) * INTRO_SLIDES.length)
  );
  const slide = INTRO_SLIDES[slideIndex];
  const remainingSec = Math.max(0, Math.ceil((TOTAL_DURATION_MS - elapsedMs) / 1000));

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="WeatherWise 360 Version 3.0 Cinematic Presentation"
      style={{ zIndex: 9800 }}
      className="fixed inset-0 flex items-center justify-center bg-[#030814]/95 p-4 backdrop-blur-xl"
    >
      <div className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-sky-400/25 bg-slate-950 shadow-2xl">
        {/* Background real photographic scene */}
        <div
          className="relative flex min-h-[420px] flex-col justify-between bg-cover bg-center p-6 transition-all duration-700 sm:min-h-[480px] sm:p-10"
          style={{ backgroundImage: `url("${slide.image}")` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#040b1a] via-[#06132b]/75 to-[#040b1a]/65" />

          {/* Top bar */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 overflow-hidden rounded-xl border border-sky-300/40 bg-slate-950/90 p-1 shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/weatherwise360-logo.svg"
                  alt="WEATHERWISE 360"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <div className="text-sm font-black tracking-[0.16em] text-white">
                  WEATHERWISE <span className="text-sky-400">360</span>
                </div>
                <div className="text-[10px] font-semibold tracking-wider text-amber-300">
                  CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close intro"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 text-white transition hover:bg-white/15"
            >
              <X size={18} />
            </button>
          </div>

          {/* Center narrative */}
          <div className="relative z-10 my-auto max-w-2xl py-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/35 bg-sky-500/15 px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-sky-200">
              <Sparkles size={12} /> {slide.eyebrow}
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-5xl">
              {slide.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
              {slide.subtitle}
            </p>
          </div>

          {/* Bottom controls & progress */}
          <div className="relative z-10 space-y-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-300 to-amber-300 transition-all duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {INTRO_SLIDES.map((s, idx) => (
                  <button
                    key={s.eyebrow}
                    type="button"
                    onClick={() => setElapsedMs((idx / INTRO_SLIDES.length) * TOTAL_DURATION_MS)}
                    className={`h-2 rounded-full transition-all ${
                      idx === slideIndex ? "w-8 bg-sky-400" : "w-2 bg-white/30 hover:bg-white/55"
                    }`}
                    aria-label={`Jump to chapter ${idx + 1}`}
                  />
                ))}
                <span className="ml-2 text-xs font-medium text-slate-300">
                  {remainingSec}s remaining
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  {paused ? <Play size={13} /> : <Pause size={13} />} {paused ? "Resume" : "Pause"}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-400 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-300"
                >
                  <SkipForward size={14} /> Skip to App
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
