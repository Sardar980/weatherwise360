"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bot, Compass, Maximize2, Send, Sparkles } from "lucide-react";
import { computeQibla } from "@/lib/islamic";

type HomeQuickIntelligenceStripProps = {
  latitude: number;
  longitude: number;
  cityLabel: string;
  temperatureText?: string;
  conditionLabel?: string;
};

export default function HomeQuickIntelligenceStrip({
  latitude,
  longitude,
  cityLabel,
  temperatureText,
  conditionLabel,
}: HomeQuickIntelligenceStripProps) {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const qibla = computeQibla(latitude, longitude);

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      router.push("/assistant");
      return;
    }
    router.push(`/assistant?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <section
      aria-label="Qibla Direction and Weather Assistant"
      className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      {/* Compact Qibla Compass Widget */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-300/25 bg-gradient-to-br from-[#0b2321]/92 via-[#091b2d]/94 to-[#071122]/96 p-4 shadow-xl backdrop-blur-md sm:p-5">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-400/10 blur-2xl" />
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            {/* Compact live SVG Qibla dial */}
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-amber-300/35 bg-slate-950/80 shadow-inner">
              <svg viewBox="0 0 80 80" className="h-14 w-14" aria-hidden="true">
                <circle cx="40" cy="40" r="35" fill="none" stroke="rgba(253,224,71,0.22)" strokeWidth="1.5" />
                <text x="40" y="13" textAnchor="middle" fill="#94a3b8" fontSize="8" fontWeight="700">
                  N
                </text>
                <g transform={`rotate(${qibla.bearing} 40 40)`}>
                  <polygon points="40,12 45,40 40,36 35,40" fill="#fbbf24" />
                  <polygon points="40,68 43,40 40,44 37,40" fill="#475569" />
                  <circle cx="40" cy="40" r="3.5" fill="#fef08a" />
                </g>
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                <Compass size={13} /> Live Qibla Direction
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="text-xl font-black text-white">
                  {qibla.bearing}° {qibla.cardinal}
                </span>
                <span className="text-xs font-medium text-emerald-300">
                  {qibla.distanceKm.toLocaleString()} km to Kaaba
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                Calculated from {cityLabel}
              </p>
            </div>
          </div>

          <Link
            href="/islamic?tab=qibla&fullscreen=1"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/15 px-3 py-2 text-xs font-bold text-amber-100 transition hover:bg-amber-400/25"
          >
            <Maximize2 size={13} /> Full Compass
          </Link>
        </div>
      </div>

      {/* Compact Weather Assistant Entry */}
      <div className="relative overflow-hidden rounded-2xl border border-sky-400/25 bg-gradient-to-br from-[#0b1f3b]/92 via-[#091830]/94 to-[#071122]/96 p-4 shadow-xl backdrop-blur-md sm:p-5">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-sky-400/10 blur-2xl" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-sky-300">
            <Bot size={14} /> WeatherWise AI Assistant
          </div>
          <Link
            href="/assistant"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-sky-200"
          >
            Open Full Chat <ArrowRight size={12} />
          </Link>
        </div>

        <p className="mt-1.5 text-xs text-slate-300">
          <Sparkles size={12} className="mr-1 inline text-amber-300" />
          Live telemetry ready for <strong className="text-white">{cityLabel}</strong>
          {temperatureText && conditionLabel ? ` (${temperatureText}, ${conditionLabel})` : ""}.
        </p>

        <form onSubmit={handleAsk} className="mt-3 flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask: What should I wear? Rain or travel outlook?"
            aria-label="Ask WeatherWise Assistant"
            className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950/75 px-3 text-xs text-white placeholder:text-slate-400 outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400"
          >
            <Send size={13} /> Ask
          </button>
        </form>
      </div>
    </section>
  );
}
