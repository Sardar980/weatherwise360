"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock3, Globe2, MapPin } from "lucide-react";
import {
  ActiveLocation,
  LOCATION_CHANGE_EVENT,
  getStoredActiveLocation,
  getStoredSelectedLocation,
} from "@/lib/location";

const places = [
  ["Islamabad", "Asia/Karachi", "🇵🇰"],
  ["Dubai", "Asia/Dubai", "🇦🇪"],
  ["Istanbul", "Europe/Istanbul", "🇹🇷"],
  ["London", "Europe/London", "🇬🇧"],
  ["Rome", "Europe/Rome", "🇮🇹"],
  ["Berlin", "Europe/Berlin", "🇩🇪"],
  ["New York", "America/New_York", "🇺🇸"],
  ["Tokyo", "Asia/Tokyo", "🇯🇵"],
  ["Sydney", "Australia/Sydney", "🇦🇺"],
] as const;

function safeFormatTime(date: Date, zone: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZone: zone,
    }).format(date);
  } catch {
    return date.toLocaleTimeString();
  }
}

function safeFormatDate(date: Date, zone: string) {
  try {
    return new Intl.DateTimeFormat("en", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: zone,
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export default function WorldClockPage() {
  const [now, setNow] = useState<Date | null>(null);
  const [activeLoc, setActiveLoc] = useState<ActiveLocation | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setNow(new Date());
      setActiveLoc(getStoredActiveLocation() || getStoredSelectedLocation());
    });
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    const onLocChange = (event: Event) => {
      const detail = (event as CustomEvent<ActiveLocation>).detail;
      if (detail) setActiveLoc(detail);
    };
    window.addEventListener(LOCATION_CHANGE_EVENT, onLocChange);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(timer);
      window.removeEventListener(LOCATION_CHANGE_EVENT, onLocChange);
    };
  }, []);

  return (
    <main className="weather-shell min-h-screen p-4 md:p-8 text-white">
      <div className="max-w-5xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-8"
        >
          <ArrowLeft size={18} /> Back to Dashboard
        </Link>
        <header className="rounded-3xl border border-blue-300/20 bg-gradient-to-br from-blue-950/80 via-slate-900 to-slate-950 p-7 md:p-10 mb-7">
          <div className="flex items-center gap-3 text-blue-200">
            <Globe2 size={25} />
            <span className="text-xs tracking-[.25em] font-bold">GLOBAL TIME</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-bold mt-5">World Clock</h1>
          <p className="text-slate-300 mt-3">
            Live local time for your active location and major cities around the world.
          </p>
        </header>

        {activeLoc && (
          <section className="mb-6 rounded-2xl border border-sky-400/35 bg-gradient-to-br from-sky-950/70 via-slate-900/90 to-slate-950/90 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <MapPin size={14} />
                  <span>
                    {activeLoc.source === "gps" ? "Active Live Location" : "Active Selected Location"}
                  </span>
                </div>
                <h2 className="mt-2 text-xl font-bold text-white">{activeLoc.fullLabel}</h2>
                <p className="mt-1 text-xs text-slate-400">{activeLoc.timezone}</p>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-4xl font-light tracking-tight tabular-nums text-amber-200">
                  {now ? safeFormatTime(now, activeLoc.timezone) : "--:--:--"}
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  {now ? safeFormatDate(now, activeLoc.timezone) : "Loading local date..."}
                </p>
              </div>
            </div>
          </section>
        )}

        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {places.map(([city, zone, flag]) => (
            <article key={zone} className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
              <div className="flex justify-between items-center">
                <span className="text-2xl">{flag}</span>
                <Clock3 size={18} className="text-blue-300" />
              </div>
              <h2 className="font-semibold mt-4">{city}</h2>
              <div className="text-3xl md:text-4xl font-light tracking-tight mt-2 tabular-nums">
                {now ? safeFormatTime(now, zone) : "--:--:--"}
              </div>
              <p className="text-xs text-slate-400 mt-2">
                {now ? safeFormatDate(now, zone) : "Loading local date..."}
              </p>
              <p className="text-[10px] text-slate-500 mt-1">{zone}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
