"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Sun, Moon, Sunrise, Sunset, Clock, RefreshCw, MapPin } from "lucide-react";
import {
  ActiveLocation,
  FALLBACK_LOCATION,
  LOCATION_CHANGE_EVENT,
  getInitialPageLocation,
} from "@/lib/location";

type AstroData = {
  sunrise: string;
  sunset: string;
  daylight_duration: number;
  sunshine_duration: number;
  solar_noon: string;
};

function formatLocal12Hour(isoLocal: string) {
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoLocal;
  const h24 = Number(match[1]);
  const m = match[2];
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${m} ${suffix}`;
}

function computeLocalSolarNoon(sunriseIso: string, sunsetIso: string) {
  const m1 = sunriseIso.match(/T(\d{2}):(\d{2})/);
  const m2 = sunsetIso.match(/T(\d{2}):(\d{2})/);
  if (!m1 || !m2) return "--";
  const startMin = Number(m1[1]) * 60 + Number(m1[2]);
  const endMin = Number(m2[1]) * 60 + Number(m2[2]);
  const mid = Math.round((startMin + endMin) / 2);
  const h = Math.floor(mid / 60) % 24;
  const m = mid % 60;
  return formatLocal12Hour(`2000-01-01T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
}

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

function getMoonPhase(date: Date) {
  const knownNewMoon = new Date("2000-01-06T18:14:00Z").getTime();
  const cycle = 29.530588853;
  const days = (date.getTime() - knownNewMoon) / 86400000;
  const age = ((days % cycle) + cycle) % cycle;
  const phases = [
    ["New Moon", "🌑"],
    ["Waxing Crescent", "🌒"],
    ["First Quarter", "🌓"],
    ["Waxing Gibbous", "🌔"],
    ["Full Moon", "🌕"],
    ["Waning Gibbous", "🌖"],
    ["Last Quarter", "🌗"],
    ["Waning Crescent", "🌘"],
  ];
  const index = Math.floor((age / cycle) * 8 + 0.5) % 8;
  return { name: phases[index][0], emoji: phases[index][1], age: age.toFixed(1) };
}

export default function AstronomyPage() {
  const [location, setLocation] = useState<ActiveLocation>(FALLBACK_LOCATION);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AstroData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [moon, setMoon] = useState({ name: "Calculating...", emoji: "🌙", age: "—" });

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setLocation(getInitialPageLocation());
      setMoon(getMoonPhase(new Date()));
      setReady(true);
    });
    const onLocationChange = (event: Event) => {
      const detail = (event as CustomEvent<ActiveLocation>).detail;
      if (detail) setLocation(detail);
    };
    window.addEventListener(LOCATION_CHANGE_EVENT, onLocationChange);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(LOCATION_CHANGE_EVENT, onLocationChange);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          latitude: String(location.latitude),
          longitude: String(location.longitude),
          daily: "sunrise,sunset,daylight_duration,sunshine_duration",
          timezone: "auto",
          forecast_days: "1",
        });

        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Astronomy service unavailable");

        const result = await response.json();
        const daily = result.daily;

        if (!daily?.sunrise?.[0] || !daily?.sunset?.[0]) {
          throw new Error("Astronomy data unavailable");
        }

        const sunrise = daily.sunrise[0] as string;
        const sunset = daily.sunset[0] as string;

        if (active) {
          setData({
            sunrise: formatLocal12Hour(sunrise),
            sunset: formatLocal12Hour(sunset),
            daylight_duration: daily.daylight_duration[0],
            sunshine_duration: daily.sunshine_duration[0],
            solar_noon: computeLocalSolarNoon(sunrise, sunset),
          });
        }
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        if (active) setError(e instanceof Error ? e.message : "Unable to load astronomy data");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [location.latitude, location.longitude, ready, reloadToken]);

  const metrics = [
    {
      title: "Sunrise",
      value: data ? data.sunrise : "--",
      description: "Local sunrise time",
      icon: Sunrise,
    },
    {
      title: "Sunset",
      value: data ? data.sunset : "--",
      description: "Local sunset time",
      icon: Sunset,
    },
    {
      title: "Solar Noon",
      value: data ? data.solar_noon : "--",
      description: "Midpoint between sunrise and sunset",
      icon: Sun,
    },
    {
      title: "Daylight Duration",
      value: data ? formatDuration(data.daylight_duration) : "--",
      description: "Time between sunrise and sunset",
      icon: Clock,
    },
    {
      title: "Sunshine Duration",
      value: data ? formatDuration(data.sunshine_duration) : "--",
      description: "Estimated sunshine duration",
      icon: Sun,
    },
  ];

  return (
    <main className="weather-shell min-h-screen p-5 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft size={17} /> Back to Dashboard
        </Link>

        <section className="panel mb-6 p-6 sm:p-8">
          <div className="mb-4 flex items-center gap-3 text-amber-300">
            <Sun size={30} />
            <span className="text-sm font-semibold tracking-wider">SOLAR &amp; LUNAR INTELLIGENCE</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Astronomy Center</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-300">
            <MapPin size={15} className="text-amber-300" />
            <span>
              Daily solar timings and lunar phase information for {location.fullLabel}.
            </span>
          </p>
          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="primary-btn mt-5 inline-flex items-center gap-2"
          >
            <RefreshCw size={16} /> Refresh astronomy
          </button>
        </section>

        {loading && (
          <p className="py-12 text-center text-slate-400">Loading astronomy data...</p>
        )}
        {error && <p className="py-8 text-center text-amber-300">{error}</p>}

        {data && (
          <>
            <section className="panel mb-6 p-7">
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div>
                  <p className="text-sm text-slate-400">Today&apos;s daylight</p>
                  <h2 className="mt-2 text-5xl font-bold text-white">
                    {formatDuration(data.daylight_duration)}
                  </h2>
                  <p className="mt-2 text-sm text-amber-300">
                    Total time between sunrise and sunset
                  </p>
                </div>
                <div className="grid h-24 w-24 place-items-center rounded-3xl bg-amber-400/10 text-amber-300">
                  <Sun size={52} />
                </div>
              </div>
              <div className="mt-7 grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-white/[.04] p-4">
                  <Sunrise className="mb-2 text-amber-300" />
                  <p className="text-xs text-slate-400">Sunrise</p>
                  <p className="mt-1 text-xl font-semibold text-white">{data.sunrise}</p>
                </div>
                <div className="rounded-xl bg-white/[.04] p-4">
                  <Sunset className="mb-2 text-orange-300" />
                  <p className="text-xs text-slate-400">Sunset</p>
                  <p className="mt-1 text-xl font-semibold text-white">{data.sunset}</p>
                </div>
              </div>
            </section>

            <h2 className="mb-4 text-xl font-semibold text-white">Solar intelligence</h2>
            <div className="weather-grid mb-6">
              {metrics.map(({ title, value, description, icon: Icon }) => (
                <article className="metric-card" key={title}>
                  <Icon className="mb-3 text-amber-300" size={24} />
                  <p className="text-sm text-slate-400">{title}</p>
                  <p className="mt-2 text-2xl font-bold text-white">{value}</p>
                  <p className="mt-2 text-xs text-slate-500">{description}</p>
                </article>
              ))}
            </div>
          </>
        )}

        <section className="panel p-7">
          <div className="flex items-center gap-3 text-indigo-300">
            <Moon size={28} />
            <h2 className="text-xl font-semibold text-white">Moon Phase</h2>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-6">
            <span className="text-7xl">{moon.emoji}</span>
            <div>
              <p className="text-2xl font-bold text-white">{moon.name}</p>
              <p className="mt-2 text-sm text-slate-400">Approximate lunar age: {moon.age} days</p>
            </div>
          </div>
          <p className="mt-6 text-xs leading-6 text-slate-500">
            Solar readings are supplied by Open-Meteo. Moon phase is an astronomical cycle estimate
            calculated locally and may differ slightly from official observatory calculations.
          </p>
        </section>
      </div>
    </main>
  );
}
