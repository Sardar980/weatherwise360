"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  History,
  RefreshCw,
  Thermometer,
  Droplets,
  Wind,
  CalendarDays,
  MapPin,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from "recharts";
import {
  ActiveLocation,
  FALLBACK_LOCATION,
  LOCATION_CHANGE_EVENT,
  getInitialPageLocation,
} from "@/lib/location";

type HistoryDay = {
  date: string;
  temperature: number | null;
  humidity: number | null;
  rainfall: number | null;
  wind: number | null;
};

export default function HistoryPage() {
  const [location, setLocation] = useState<ActiveLocation>(FALLBACK_LOCATION);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<HistoryDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [days, setDays] = useState("7");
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
        const end = new Date();
        end.setDate(end.getDate() - 1);
        const start = new Date(end);
        start.setDate(start.getDate() - Number(days) + 1);

        const dateString = (date: Date) => {
          const y = date.getFullYear();
          const m = String(date.getMonth() + 1).padStart(2, "0");
          const d = String(date.getDate()).padStart(2, "0");
          return `${y}-${m}-${d}`;
        };

        const params = new URLSearchParams({
          latitude: String(location.latitude),
          longitude: String(location.longitude),
          start_date: dateString(start),
          end_date: dateString(end),
          daily: "temperature_2m_mean,precipitation_sum,wind_speed_10m_max",
          hourly: "relative_humidity_2m",
          timezone: "auto",
        });

        const response = await fetch(`https://archive-api.open-meteo.com/v1/archive?${params}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Historical weather service unavailable");

        const result = await response.json();
        const daily = result.daily;
        const hourly = result.hourly;

        if (!daily?.time) throw new Error("Historical data unavailable");

        const history: HistoryDay[] = daily.time.map((date: string, index: number) => {
          const humidityValues = (hourly?.time || [])
            .map((time: string, i: number) =>
              time.startsWith(date) ? hourly.relative_humidity_2m[i] : null
            )
            .filter((value: number | null): value is number => value !== null);

          const humidity = humidityValues.length
            ? humidityValues.reduce((sum: number, value: number) => sum + value, 0) /
              humidityValues.length
            : null;

          return {
            date,
            temperature: daily.temperature_2m_mean[index] ?? null,
            humidity: humidity === null ? null : Number(humidity.toFixed(1)),
            rainfall: daily.precipitation_sum[index] ?? null,
            wind: daily.wind_speed_10m_max[index] ?? null,
          };
        });

        if (active) setData(history);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        if (active) setError(e instanceof Error ? e.message : "Unable to load historical weather");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [location.latitude, location.longitude, days, ready, reloadToken]);

  const average = (key: keyof HistoryDay) => {
    const values = data
      .map((item) => item[key])
      .filter((value): value is number => typeof value === "number");
    return values.length
      ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)
      : "—";
  };

  const totalRain = data.reduce((sum, item) => sum + (item.rainfall ?? 0), 0);

  const chartData = data.map((item) => ({
    ...item,
    label: new Date(`${item.date}T12:00:00Z`).toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }),
  }));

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
          <div className="mb-4 flex items-center gap-3 text-blue-300">
            <History size={30} />
            <span className="text-sm font-semibold tracking-wider">CLIMATE INTELLIGENCE</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Historical Weather</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-300">
            <MapPin size={15} className="text-blue-400" />
            <span>Explore observed historical weather estimates for {location.fullLabel}.</span>
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <select
              aria-label="History duration"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white"
            >
              <option value="7">Last 7 days</option>
              <option value="14">Last 14 days</option>
              <option value="30">Last 30 days</option>
            </select>
            <button
              type="button"
              onClick={() => setReloadToken((prev) => prev + 1)}
              className="primary-btn inline-flex items-center gap-2"
            >
              <RefreshCw size={16} /> Refresh
            </button>
          </div>
        </section>

        {loading && (
          <p className="py-12 text-center text-slate-400">Loading historical records...</p>
        )}
        {error && <p className="py-8 text-center text-amber-300">{error}</p>}

        {!loading && !error && data.length > 0 && (
          <>
            <div className="weather-grid mb-6">
              <article className="metric-card">
                <Thermometer className="mb-3 text-orange-300" />
                <p className="text-sm text-slate-400">Average temperature</p>
                <p className="mt-2 text-3xl font-bold text-white">{average("temperature")}°C</p>
              </article>
              <article className="metric-card">
                <Droplets className="mb-3 text-blue-300" />
                <p className="text-sm text-slate-400">Average humidity</p>
                <p className="mt-2 text-3xl font-bold text-white">{average("humidity")}%</p>
              </article>
              <article className="metric-card">
                <Wind className="mb-3 text-cyan-300" />
                <p className="text-sm text-slate-400">Average max wind</p>
                <p className="mt-2 text-3xl font-bold text-white">{average("wind")} km/h</p>
              </article>
              <article className="metric-card">
                <Droplets className="mb-3 text-indigo-300" />
                <p className="text-sm text-slate-400">Total rainfall</p>
                <p className="mt-2 text-3xl font-bold text-white">{totalRain.toFixed(1)} mm</p>
              </article>
            </div>

            <section className="panel mb-6 p-5 sm:p-7">
              <h2 className="mb-6 text-xl font-semibold text-white">Temperature history</h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="label" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        background: "#111827",
                        border: "1px solid #334155",
                        borderRadius: 12,
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="temperature"
                      name="Mean temperature °C"
                      stroke="#f59e0b"
                      strokeWidth={3}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="panel mb-6 p-5 sm:p-7">
              <h2 className="mb-6 text-xl font-semibold text-white">Daily rainfall</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="label" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        background: "#111827",
                        border: "1px solid #334155",
                        borderRadius: 12,
                      }}
                    />
                    <Bar
                      dataKey="rainfall"
                      name="Rainfall mm"
                      fill="#38bdf8"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="panel overflow-hidden">
              <div className="flex items-center gap-3 border-b border-white/10 p-5">
                <CalendarDays className="text-blue-300" />
                <h2 className="text-lg font-semibold text-white">Daily historical records</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white/[.03] text-slate-400">
                    <tr>
                      <th className="p-4">Date</th>
                      <th className="p-4">Temp °C</th>
                      <th className="p-4">Humidity</th>
                      <th className="p-4">Rain mm</th>
                      <th className="p-4">Wind km/h</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((item) => (
                      <tr key={item.date} className="border-t border-white/5 text-slate-200">
                        <td className="p-4">{item.date}</td>
                        <td className="p-4">{item.temperature ?? "—"}</td>
                        <td className="p-4">{item.humidity ?? "—"}%</td>
                        <td className="p-4">{item.rainfall ?? "—"}</td>
                        <td className="p-4">{item.wind ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        <p className="mt-6 text-xs leading-6 text-slate-500">
          Historical records are provided by the Open-Meteo Historical Weather API. Values are
          model-based historical estimates and may differ from local weather station observations.
        </p>
      </div>
    </main>
  );
}
