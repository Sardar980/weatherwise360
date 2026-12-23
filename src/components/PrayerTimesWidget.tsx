"use client";
import { useEffect, useMemo, useState } from "react";
import { MoonStar, Clock3, MapPin } from "lucide-react";

type Props = { latitude:number; longitude:number; city:string; timezone:string };

export default function PrayerTimesWidget({latitude,longitude,city,timezone}:Props) {
  const [times,setTimes] = useState<Record<string,string>|null>(null);
  const [error,setError] = useState("");
  const [now,setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone, day:"2-digit", month:"2-digit", year:"numeric"
    }).formatToParts(new Date());
    const get = (type:string) => parts.find(p => p.type === type)?.value || "01";
    const date = `${get("day")}-${get("month")}-${get("year")}`;
    fetch(`https://api.aladhan.com/v1/timings/${date}?latitude=${latitude}&longitude=${longitude}&method=1`)
      .then(r => { if(!r.ok) throw new Error("Prayer times unavailable"); return r.json(); })
      .then(j => {
        if(active && j.code === 200) setTimes(j.data.timings);
        else if(active) setError("Prayer timings are temporarily unavailable.");
      })
      .catch(() => { if(active) setError("Prayer timings could not be loaded."); });
    return () => { active = false; };
  }, [latitude,longitude,timezone]);

  const status = useMemo(() => {
    if (!times) return null;
    const local = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone, hour:"2-digit", minute:"2-digit", hourCycle:"h23"
    }).format(new Date(now));
    const [h,m] = local.split(":").map(Number);
    const current = h*60+m;
    const prayers = [
      ["فجر","Fajr"],["ظہر","Dhuhr"],["عصر","Asr"],["مغرب","Maghrib"],["عشاء","Isha"]
    ];
    const list = prayers.map(([label,key]) => {
      const raw = (times[key] || "00:00").split(" ")[0];
      const [hh,mm] = raw.split(":").map(Number);
      return {label,key,time:raw,minutes:hh*60+mm};
    });
    const next = list.find(p => p.minutes > current) || list[0];
    const target = next.minutes > current ? next.minutes : next.minutes+1440;
    const remaining = target-current;
    return {...next,remaining,active:list.filter(p=>p.minutes<=current).at(-1)?.label || "فجر"};
  }, [times,timezone,now]);

  return <section className="mb-6 rounded-2xl border border-amber-300/20 bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-950 p-5 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 text-amber-200"><MoonStar size={19}/><span className="text-xs font-bold tracking-wider">PRAYER & ADHAN</span></div>
        <h2 className="mt-2 text-xl font-bold text-white">نماز کے اوقات</h2>
        <p className="mt-1 flex items-center gap-1 text-xs text-slate-400"><MapPin size={13}/>{city}</p>
      </div>
      {status && <div className="rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-right">
        <div className="text-xs text-amber-200">اگلی نماز · {status.label}</div>
        <div className="mt-1 text-2xl font-bold text-white">{status.time}</div>
        <div className="mt-1 text-[11px] text-slate-300">باقی {Math.floor(status.remaining/60)} گھنٹے {status.remaining%60} منٹ</div>
      </div>}
    </div>
    {times && <div className="mt-4 grid grid-cols-5 gap-2">
      {[["فجر","Fajr"],["ظہر","Dhuhr"],["عصر","Asr"],["مغرب","Maghrib"],["عشاء","Isha"]].map(([label,key])=>
        <div key={key} className="rounded-xl border border-white/10 bg-white/[.04] p-2 text-center">
          <div className="text-xs text-slate-400">{label}</div>
          <div className="mt-1 text-sm font-bold text-white">{times[key] || "--:--"}</div>
        </div>
      )}
    </div>}
    {error && <p className="mt-3 text-xs text-amber-200">{error}</p>}
    {!times && !error && <p className="mt-3 text-xs text-slate-400"><Clock3 size={13} className="mr-1 inline"/>مقامی نماز کے اوقات لوڈ ہو رہے ہیں…</p>}
    <div className="mt-4 rounded-xl border border-amber-300/15 bg-black/20 p-4">
      <h3 className="font-semibold text-amber-200">اذان کا مفہوم</h3>
      <p dir="rtl" className="mt-2 text-sm leading-7 text-slate-200">
        اذان مسلمانوں کو نماز کی طرف بلانے اور اللہ کی وحدانیت، حضرت محمد ﷺ کی رسالت اور نماز کی اہمیت یاد دلانے کا اعلان ہے۔ اس کا پیغام ہے کہ اللہ سب سے بڑا ہے، اللہ کے سوا کوئی معبود نہیں، اور کامیابی نماز قائم کرنے میں ہے۔
      </p>
      <p className="mt-2 text-xs text-slate-400">اگلی نماز کے وقت کو یہاں نمایاں کیا جائے گا۔ یہ اوقات حسابی ہیں؛ مقامی مسجد کے اعلان میں معمولی فرق ہو سکتا ہے۔</p>
    </div>
  </section>;
}
