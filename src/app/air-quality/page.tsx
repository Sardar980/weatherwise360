"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Wind, Activity, RefreshCw, ShieldCheck, MapPin } from "lucide-react";
import {
  ActiveLocation,
  FALLBACK_LOCATION,
  LOCATION_CHANGE_EVENT,
  getInitialPageLocation,
} from "@/lib/location";

type AirData = {
  us_aqi?: number;
  pm2_5?: number;
  pm10?: number;
  carbon_monoxide?: number;
  nitrogen_dioxide?: number;
  ozone?: number;
  european_aqi?: number;
};

function getStatus(aqi: number) {
  if (aqi <= 50)
    return {
      label: "Good",
      advice: "Air quality is satisfactory. Normal outdoor activities are suitable.",
    };
  if (aqi <= 100)
    return {
      label: "Moderate",
      advice: "Generally acceptable. Sensitive individuals should monitor symptoms.",
    };
  if (aqi <= 150)
    return {
      label: "Unhealthy for sensitive groups",
      advice: "Children and sensitive individuals should reduce prolonged outdoor exertion.",
    };
  if (aqi <= 200)
    return {
      label: "Unhealthy",
      advice: "Consider reducing outdoor activities and prolonged exertion.",
    };
  if (aqi <= 300)
    return {
      label: "Very unhealthy",
      advice: "Avoid prolonged outdoor activities. Follow local health guidance.",
    };
  return {
    label: "Hazardous",
    advice: "Avoid outdoor exertion and follow official health advisories.",
  };
}

export default function AirQualityPage() {
  const [location, setLocation] = useState<ActiveLocation>(FALLBACK_LOCATION);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AirData | null>(null);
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
        const params = new URLSearchParams({
          latitude: String(location.latitude),
          longitude: String(location.longitude),
          current: "us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone",
          timezone: "auto",
        });

        const response = await fetch(
          `https://air-quality-api.open-meteo.com/v1/air-quality?${params}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error("Air quality service unavailable");
        const result = await response.json();
        if (!result.current) throw new Error("Air quality data unavailable");
        if (active) setData(result.current);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        if (active) setError(e instanceof Error ? e.message : "Unable to load air quality");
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

  const status = data?.us_aqi !== undefined ? getStatus(data.us_aqi) : null;

  const metrics = [
    ["PM2.5", data?.pm2_5, "μg/m³"],
    ["PM10", data?.pm10, "μg/m³"],
    ["Carbon Monoxide", data?.carbon_monoxide, "μg/m³"],
    ["Nitrogen Dioxide", data?.nitrogen_dioxide, "μg/m³"],
    ["Ozone", data?.ozone, "μg/m³"],
    ["European AQI", data?.european_aqi, "Index"],
  ] as const;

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
          <div className="mb-4 flex items-center gap-3 text-emerald-300">
            <Wind size={30} />
            <span className="text-sm font-semibold tracking-wider">ENVIRONMENTAL INTELLIGENCE</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Air Quality Monitor</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-300">
            <MapPin size={15} className="text-emerald-300" />
            <span>Live atmospheric pollution measurements for {location.fullLabel}.</span>
          </p>
          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="primary-btn mt-5 inline-flex items-center gap-2"
          >
            <RefreshCw size={16} /> Refresh readings
          </button>
        </section>

        {loading && (
          <p className="py-12 text-center text-slate-400">Loading air quality readings...</p>
        )}
        {error && <p className="py-8 text-center text-amber-300">{error}</p>}

        {data && status && (
          <>
            <section className="panel mb-6 p-7">
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div>
                  <p className="text-sm text-slate-400">United States Air Quality Index</p>
                  <h2 className="mt-2 text-5xl font-bold text-white">
                    {Math.round(data.us_aqi ?? 0)}
                  </h2>
                  <p className="mt-2 text-lg font-semibold text-emerald-300">{status.label}</p>
                </div>
                <div className="grid h-20 w-20 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-300">
                  <Activity size={42} />
                </div>
              </div>
              <p className="mt-5 rounded-xl border border-white/10 bg-white/[.03] p-4 text-sm leading-6 text-slate-300">
                {status.advice}
              </p>
            </section>

            <h2 className="mb-4 text-xl font-semibold text-white">Pollutant measurements</h2>
            <div className="weather-grid mb-6">
              {metrics.map(([label, value, unit]) => (
                <article className="metric-card" key={label}>
                  <p className="text-sm text-slate-400">{label}</p>
                  <p className="mt-3 text-2xl font-bold text-white">
                    {value === undefined ? "—" : Number(value).toFixed(1)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{unit}</p>
                </article>
              ))}
            </div>
          </>
        )}

        <section className="panel p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="shrink-0 text-blue-300" />
            <p className="text-xs leading-6 text-slate-400">
              Data provided by Open-Meteo Air Quality API. These readings are model-based estimates,
              not a substitute for official monitoring stations or medical advice.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
