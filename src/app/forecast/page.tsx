"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CloudSun, CloudRain, Sun, RefreshCw, MapPin } from "lucide-react";
import {
  ActiveLocation,
  FALLBACK_LOCATION,
  LOCATION_CHANGE_EVENT,
  getInitialPageLocation,
} from "@/lib/location";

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

function formatLocalHHMM(isoLocal?: string) {
  if (!isoLocal || !isoLocal.includes("T")) return "--:--";
  return isoLocal.slice(11, 16);
}

export default function ForecastPage() {
  const [location, setLocation] = useState<ActiveLocation>(FALLBACK_LOCATION);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setLocation(getInitialPageLocation());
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
        const url = new URL("https://api.open-meteo.com/v1/forecast");
        url.search = new URLSearchParams({
          latitude: String(location.latitude),
          longitude: String(location.longitude),
          daily:
            "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset",
          forecast_days: "16",
          timezone: "auto",
        }).toString();

        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error("Forecast service unavailable");
        const result = await response.json();
        if (active) setData(result.daily);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        if (active) setError(e instanceof Error ? e.message : "Could not load forecast");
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

  const handleRefresh = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  return (
    <main className="weather-shell min-h-screen p-5 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
          <ArrowLeft size={17} /> Back to Dashboard
        </Link>

        <div className="panel mb-6 p-6 sm:p-8">
          <div className="mb-3 flex items-center gap-3 text-blue-300">
            <CloudSun size={28} />
            <span className="text-sm font-semibold">WEATHERWISE 360</span>
          </div>
          <h1 className="text-3xl font-bold text-white">16-Day Weather Forecast</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-300">
            <MapPin size={15} className="text-blue-400" />
            <span>Extended weather outlook for {location.fullLabel}.</span>
            <span className="text-xs text-slate-500">({location.timezone})</span>
          </p>
          <button
            type="button"
            onClick={handleRefresh}
            className="primary-btn mt-5 inline-flex items-center gap-2"
          >
            <RefreshCw size={16} /> Refresh forecast
          </button>
        </div>

        {loading && <p className="py-12 text-center text-slate-400">Loading forecast...</p>}
        {error && <p className="py-8 text-center text-amber-300">{error}</p>}

        {data && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.time.map((date, i) => (
              <article key={date} className="panel p-5">
                <p className="text-sm font-semibold text-white">
                  {new Date(`${date}T12:00:00Z`).toLocaleDateString("en", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC",
                  })}
                </p>
                <div className="my-4 flex items-center justify-between">
                  <CloudSun size={35} className="text-amber-300" />
                  <div className="text-right">
                    <p className="text-2xl font-bold text-white">
                      {Math.round(data.temperature_2m_max[i])}°
                    </p>
                    <p className="text-sm text-slate-400">
                      {Math.round(data.temperature_2m_min[i])}° low
                    </p>
                  </div>
                </div>
                <div className="space-y-2 border-t border-white/[.08] pt-3 text-xs text-slate-400">
                  <p className="flex justify-between">
                    <span className="flex items-center gap-2">
                      <CloudRain size={14} /> Rain chance
                    </span>
                    <b className="text-blue-300">{data.precipitation_probability_max[i]}%</b>
                  </p>
                  <p className="flex justify-between">
                    <span className="flex items-center gap-2">
                      <Sun size={14} /> UV index
                    </span>
                    <b className="text-white">{data.uv_index_max[i]}</b>
                  </p>
                  <p className="flex justify-between">
                    <span>Sunrise</span>
                    <b className="text-white">{formatLocalHHMM(data.sunrise[i])}</b>
                  </p>
                  <p className="flex justify-between">
                    <span>Sunset</span>
                    <b className="text-white">{formatLocalHHMM(data.sunset[i])}</b>
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="mt-7 text-center text-xs text-slate-500">
          Forecast data powered by Open-Meteo. Extended forecasts are estimates and may change.
        </p>
      </div>
    </main>
  );
}
