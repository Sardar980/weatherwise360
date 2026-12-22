"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Sun, Moon, Sunrise, Sunset, Clock, RefreshCw } from "lucide-react";

type AstroData = {
  sunrise: string;
  sunset: string;
  daylight_duration: number;
  sunshine_duration: number;
  solar_noon: string;
};

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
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
  const [data, setData] = useState<AstroData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");

    try {
      const geo = await fetch(
        "https://geocoding-api.open-meteo.com/v1/search?name=Islamabad&count=1&language=en&format=json"
      );
      if (!geo.ok) throw new Error("Location service unavailable");

      const location = (await geo.json()).results?.[0];
      if (!location) throw new Error("Islamabad location not found");

      const params = new URLSearchParams({
        latitude: String(location.latitude),
        longitude: String(location.longitude),
        daily: "sunrise,sunset,daylight_duration,sunshine_duration",
        timezone: "auto",
        forecast_days: "1",
      });

      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params}`
      );
      if (!response.ok) throw new Error("Astronomy service unavailable");

      const result = await response.json();
      const daily = result.daily;

      if (!daily?.sunrise?.[0] || !daily?.sunset?.[0]) {
        throw new Error("Astronomy data unavailable");
      }

      const sunrise = daily.sunrise[0];
      const sunset = daily.sunset[0];
      const solarNoon = new Date(
        (new Date(sunrise).getTime() + new Date(sunset).getTime()) / 2
      ).toISOString();

      setData({
        sunrise,
        sunset,
        daylight_duration: daily.daylight_duration[0],
        sunshine_duration: daily.sunshine_duration[0],
        solar_noon: solarNoon,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load astronomy data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setMoon(getMoonPhase(new Date()));
    load();
  }, []);

  const [moon, setMoon] = useState({ name: "Calculating...", emoji: "🌙", age: "—" });

  const metrics = [
    {
      title: "Sunrise",
      value: data ? formatTime(data.sunrise) : "--",
      description: "Local sunrise time",
      icon: Sunrise,
    },
    {
      title: "Sunset",
      value: data ? formatTime(data.sunset) : "--",
      description: "Local sunset time",
      icon: Sunset,
    },
    {
      title: "Solar Noon",
      value: data ? formatTime(data.solar_noon) : "--",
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
            <span className="text-sm font-semibold tracking-wider">
              SOLAR & LUNAR INTELLIGENCE
            </span>
          </div>
          <h1 className="text-3xl font-bold text-white">Astronomy Center</h1>
          <p className="mt-2 text-sm text-slate-400">
            Daily solar timings and lunar phase information for Islamabad, Pakistan.
          </p>
          <button
            onClick={load}
            className="primary-btn mt-5 inline-flex items-center gap-2"
          >
            <RefreshCw size={16} /> Refresh astronomy
          </button>
        </section>

        {loading && (
          <p className="py-12 text-center text-slate-400">
            Loading astronomy data...
          </p>
        )}
        {error && (
          <p className="py-8 text-center text-amber-300">{error}</p>
        )}

        {data && (
          <>
            <section className="panel mb-6 p-7">
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div>
                  <p className="text-sm text-slate-400">Today's daylight</p>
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
                  <p className="mt-1 text-xl font-semibold text-white">
                    {formatTime(data.sunrise)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/[.04] p-4">
                  <Sunset className="mb-2 text-orange-300" />
                  <p className="text-xs text-slate-400">Sunset</p>
                  <p className="mt-1 text-xl font-semibold text-white">
                    {formatTime(data.sunset)}
                  </p>
                </div>
              </div>
            </section>

            <h2 className="mb-4 text-xl font-semibold text-white">
              Solar intelligence
            </h2>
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
              <p className="mt-2 text-sm text-slate-400">
                Approximate lunar age: {moon.age} days
              </p>
            </div>
          </div>
          <p className="mt-6 text-xs leading-6 text-slate-500">
            Solar readings are supplied by Open-Meteo. Moon phase is an astronomical
            cycle estimate calculated locally and may differ slightly from official
            observatory calculations.
          </p>
        </section>
      </div>
    </main>
  );
}
