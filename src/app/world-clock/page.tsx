"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clock3, Globe2 } from "lucide-react";

const places = [
  ["Islamabad", "Asia/Karachi", "🇵🇰"],
  ["Dubai", "Asia/Dubai", "🇦🇪"],
  ["Istanbul", "Europe/Istanbul", "🇹🇷"],
  ["London", "Europe/London", "🇬🇧"],
  ["Rome", "Europe/Rome", "🇮🇹"],
  ["Berlin", "Europe/Berlin", "🇩🇪"],
  ["New York", "America/New_York", "🇺🇸"],
  ["Tokyo", "Asia/Tokyo", "🇯🇵"],
  ["Sydney", "Australia/Sydney", "🇦🇺"]
];

export default function WorldClockPage() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <main className="weather-shell min-h-screen p-4 md:p-8 text-white">
      <div className="max-w-5xl mx-auto">
        <Link href="/" className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-8"><ArrowLeft size={18}/> Back to Dashboard</Link>
        <header className="rounded-3xl border border-blue-300/20 bg-gradient-to-br from-blue-950/80 via-slate-900 to-slate-950 p-7 md:p-10 mb-7">
          <div className="flex items-center gap-3 text-blue-200"><Globe2 size={25}/><span className="text-xs tracking-[.25em] font-bold">GLOBAL TIME</span></div>
          <h1 className="text-3xl md:text-5xl font-bold mt-5">World Clock</h1>
          <p className="text-slate-300 mt-3">Live local time across major cities around the world.</p>
        </header>
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {places.map(([city, zone, flag]) => <article key={zone} className="rounded-2xl border border-white/10 bg-slate-900/80 p-5">
            <div className="flex justify-between items-center"><span className="text-2xl">{flag}</span><Clock3 size={18} className="text-blue-300"/></div>
            <h2 className="font-semibold mt-4">{city}</h2>
            <div className="text-3xl md:text-4xl font-light tracking-tight mt-2 tabular-nums">{now ? new Intl.DateTimeFormat("en-GB", {hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23",timeZone:zone}).format(now) : "--:--:--"}</div>
            <p className="text-xs text-slate-400 mt-2">{now ? new Intl.DateTimeFormat("en", {weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:zone}).format(now) : "Loading local date..."}</p>
            <p className="text-[10px] text-slate-500 mt-1">{zone}</p>
          </article>)}
        </section>
      </div>
    </main>
  );
}
