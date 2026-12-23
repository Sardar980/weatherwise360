 "use client";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Clock3, MapPin, MoonStar, Sunrise, Sun, RefreshCw } from "lucide-react";

const MONTHS = ["Muharram","Safar","Rabi al-Awwal","Rabi al-Thani","Jumada al-Awwal","Jumada al-Thani","Rajab","Sha'ban","Ramadan","Shawwal","Dhul Qa'dah","Dhul Hijjah"];
const DEFAULT_LAT = 33.6844, DEFAULT_LON = 73.0479;

export default function PrayerCalendarPage() {
  const [lat,setLat] = useState(DEFAULT_LAT);
  const [lon,setLon] = useState(DEFAULT_LON);
  const [city,setCity] = useState("Islamabad, Pakistan");
  const [timings,setTimings] = useState<Record<string,string> | null>(null);
  const [hijri,setHijri] = useState<{year:string;month:{number:number;en:string};day:string} | null>(null);
  const [year,setYear] = useState("");
  const [month,setMonth] = useState(1);
  const [days,setDays] = useState<any[]>([]);
  const [busy,setBusy] = useState(true);
  const [error,setError] = useState("");

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(async p => {
      setLat(p.coords.latitude); setLon(p.coords.longitude);
      try {
        const r = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&language=en&format=json`);
        const j = await r.json();
        if (j.results?.[0]) setCity(`${j.results[0].name}, ${j.results[0].country || ""}`);
      } catch {}
    }, () => {});
  }, []);

  useEffect(() => {
    let live = true;
    async function load() {
      setBusy(true); setError("");
      try {
        const today = new Date();
        const stamp = `${String(today.getDate()).padStart(2,"0")}-${String(today.getMonth()+1).padStart(2,"0")}-${today.getFullYear()}`;
        const r = await fetch(`https://api.aladhan.com/v1/timings/${stamp}?latitude=${lat}&longitude=${lon}&method=1`);
        const j = await r.json();
        if (!r.ok || j.code !== 200) throw new Error("Prayer times are temporarily unavailable.");
        if (!live) return;
        setTimings(j.data.timings);
        const h = j.data.date.hijri;
        setHijri(h); setYear(h.year); setMonth(Number(h.month.number));
      } catch(e) { if(live) setError(e instanceof Error ? e.message : "Could not load prayer times."); }
      finally { if(live) setBusy(false); }
    }
    load();
    return () => { live = false; };
  }, [lat,lon]);

  useEffect(() => {
    if (!year) return;
    let live = true;
    async function loadMonth() {
      try {
        const r = await fetch(`https://api.aladhan.com/v1/hijriCalendar/${year}/${month}?latitude=${lat}&longitude=${lon}&method=1`);
        const j = await r.json();
        if (live && j.code === 200) setDays(j.data || []);
      } catch { if(live) setDays([]); }
    }
    loadMonth();
    return () => { live = false; };
  }, [year,month,lat,lon]);

  const prayers = timings ? [
    ["Fajr",timings.Fajr,"🌅"],["Dhuhr",timings.Dhuhr,"☀️"],["Asr",timings.Asr,"🌤️"],["Maghrib",timings.Maghrib,"🌇"],["Isha",timings.Isha,"🌙"]
  ] : [];

  return <main className="weather-shell min-h-screen p-4 sm:p-7">
    <div className="mx-auto max-w-6xl">
      <a href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-blue-200 no-underline"><ArrowLeft size={16}/> Back to WeatherWise 360</a>
      <section className="panel relative mb-6 overflow-hidden p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl"/>
        <div className="relative">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[2px] text-amber-200"><MoonStar size={17}/> ISLAMIC LIFE & CALENDAR</div>
          <h1 className="text-3xl font-bold text-white sm:text-5xl">Prayer Times & Hijri Calendar</h1>
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-300"><MapPin size={15}/>{city}</p>
          {hijri && <p className="mt-4 text-lg font-semibold text-amber-200">{hijri.day} {hijri.month.en} {hijri.year} AH</p>}
          <p className="mt-2 text-xs text-slate-400">Created by Sardar Mobeen · WeatherWise 360</p>
        </div>
      </section>

      {error && <div className="mb-5 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">{error}</div>}
      <section className="mb-6">
        <div className="mb-3 flex items-center justify-between"><div><h2 className="text-xl font-bold text-white">Daily Prayer Schedule</h2><p className="mt-1 text-xs text-slate-400">Calculated for your selected location</p></div><button onClick={()=>{setLat(DEFAULT_LAT);setLon(DEFAULT_LON);setCity("Islamabad, Pakistan");}} className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-200"><RefreshCw size={13} className="mr-1 inline"/> Islamabad</button></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {prayers.map(([name,time,emoji])=><div key={String(name)} className="metric-card"><div className="text-2xl">{emoji}</div><div className="mt-3 text-sm text-slate-400">{name}</div><div className="mt-1 text-2xl font-bold text-white">{time || "--:--"}</div></div>)}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="panel flex items-center gap-3 p-4"><Sunrise className="text-amber-300"/><div><div className="text-xs text-slate-400">Sunrise</div><b className="text-white">{timings?.Sunrise || "--:--"}</b></div></div>
          <div className="panel flex items-center gap-3 p-4"><Sun className="text-orange-300"/><div><div className="text-xs text-slate-400">Sunset</div><b className="text-white">{timings?.Sunset || "--:--"}</b></div></div>
        </div>
        {busy && <p className="mt-3 text-xs text-blue-200"><Clock3 size={13} className="mr-1 inline animate-pulse"/> Loading live prayer timings…</p>}
      </section>

      <section className="panel p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div><div className="flex items-center gap-2 text-amber-200"><CalendarDays size={18}/><h2 className="text-xl font-bold text-white">Hijri Calendar</h2></div><p className="mt-1 text-xs text-slate-400">Browse all twelve Hijri months</p></div>
          <select value={month} onChange={e=>setMonth(Number(e.target.value))} className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white">{MONTHS.map((m,i)=><option key={m} value={i+1}>{m}</option>)}</select>
        </div>
        <div className="mb-3 text-sm font-semibold text-amber-100">{MONTHS[month-1]} {year} AH</div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 sm:gap-2">{["MON","TUE","WED","THU","FRI","SAT","SUN"].map(d=><div key={d} className="py-2">{d}</div>)}</div>
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((d,i)=>{const offset=(new Date(d.date.gregorian.date.split("-").reverse().join("-")+"T12:00:00").getDay()+6)%7;return <div key={i} style={i===0?{gridColumnStart:offset+1}:undefined} className="min-h-[64px] rounded-xl border border-white/[.07] bg-white/[.025] p-1 text-center sm:p-2"><div className="text-sm font-bold text-white">{d.date.hijri.day}</div><div className="mt-1 text-[9px] text-slate-500">{d.date.gregorian.day} {d.date.gregorian.month.en.slice(0,3)}</div></div>;})}
        </div>
        {!days.length && <p className="py-8 text-center text-sm text-slate-400">Loading Hijri calendar dates…</p>}
        <p className="mt-5 text-[10px] leading-5 text-slate-500">Prayer calculations and Hijri calendar data are provided by AlAdhan. Local moon-sighting announcements may differ by one day.</p>
      </section>
      <footer className="py-6 text-center text-xs text-slate-500">WeatherWise 360 · Created by Sardar Mobeen</footer>
    </div>
  </main>;
}
