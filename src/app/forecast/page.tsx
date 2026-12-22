"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CloudSun, CloudRain, Sun, Wind, RefreshCw } from "lucide-react";

type Forecast = {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_probability_max: number[];
  uv_index_max: number[];
  sunrise: string[];
  sunset: string[];
};

export default function ForecastPage() {
  const [data, setData] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const geo = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=Islamabad&count=1&language=en&format=json");
      const location = (await geo.json()).results?.[0];
      if (!location) throw new Error("Location not found");

      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.search = new URLSearchParams({
        latitude: String(location.latitude),
        longitude: String(location.longitude),
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset",
        forecast_days: "16",
        timezone: "auto"
      }).toString();

      const response = await fetch(url);
      if (!response.ok) throw new Error("Forecast service unavailable");
      const result = await response.json();
      setData(result.daily);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load forecast");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <main className="weather-shell min-h-screen p-5 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400">
          <ArrowLeft size={17}/> Back to Dashboard
        </Link>

        <div className="panel mb-6 p-6 sm:p-8">
          <div className="mb-3 flex items-center gap-3 text-blue-300">
            <CloudSun size={28}/>
            <span className="text-sm font-semibold">WEATHERWISE 360</span>
          </div>
          <h1 className="text-3xl font-bold text-white">16-Day Weather Forecast</h1>
          <p className="mt-2 text-sm text-slate-400">Extended weather outlook for Islamabad, Pakistan.</p>
          <button onClick={load} className="primary-btn mt-5 inline-flex items-center gap-2">
            <RefreshCw size={16}/> Refresh forecast
          </button>
        </div>

        {loading && <p className="py-12 text-center text-slate-400">Loading forecast...</p>}
        {error && <p className="py-8 text-center text-amber-300">{error}</p>}

        {data && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.time.map((date, i) => (
              <article key={date} className="panel p-5">
                <p className="text-sm font-semibold text-white">
                  {new Date(date + "T12:00:00").toLocaleDateString("en", {weekday:"long", month:"short", day:"numeric"})}
                </p>
                <div className="my-4 flex items-center justify-between">
                  <CloudSun size={35} className="text-amber-300"/>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-white">{Math.round(data.temperature_2m_max[i])}°</p>
                    <p className="text-sm text-slate-400">{Math.round(data.temperature_2m_min[i])}° low</p>
                  </div>
                </div>
                <div className="space-y-2 border-t border-white/[.08] pt-3 text-xs text-slate-400">
                  <p className="flex justify-between"><span className="flex items-center gap-2"><CloudRain size={14}/> Rain chance</span><b className="text-blue-300">{data.precipitation_probability_max[i]}%</b></p>
                  <p className="flex justify-between"><span className="flex items-center gap-2"><Sun size={14}/> UV index</span><b className="text-white">{data.uv_index_max[i]}</b></p>
                  <p className="flex justify-between"><span>Sunrise</span><b className="text-white">{new Date(data.sunrise[i]).toLocaleTimeString("en",{hour:"2-digit",minute:"2-digit"})}</b></p>
                  <p className="flex justify-between"><span>Sunset</span><b className="text-white">{new Date(data.sunset[i]).toLocaleTimeString("en",{hour:"2-digit",minute:"2-digit"})}</b></p>
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="mt-7 text-center text-xs text-slate-500">Forecast data powered by Open-Meteo. Extended forecasts are estimates and may change.</p>
      </div>
    </main>
  );
}
