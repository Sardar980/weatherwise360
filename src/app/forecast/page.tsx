"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  Clock3,
  CloudRain,
  GitCompare,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Sun,
  Sunrise,
  Wind,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AppShell from "@/components/AppShell";
import CitySearch from "@/components/CitySearch";
import {
  ActiveLocation,
  CitySuggestion,
  FALLBACK_LOCATION,
  LOCATION_CHANGE_EVENT,
  buildActiveLocation,
  getInitialPageLocation,
  reverseGeocodeCoordinates,
  saveActiveLocation,
  searchCities,
  setAutoLocationPreference,
} from "@/lib/location";
import {
  DetailedWeatherBundle,
  convertTemp,
  describeWeatherCode,
  fetchDetailedWeather,
} from "@/lib/weather";
import { recordGamificationEvent } from "@/lib/gamification";

type ForecastTab = "hourly" | "daily" | "trends" | "compare";

function formatLocalHHMM(isoLocal?: string) {
  if (!isoLocal || !isoLocal.includes("T")) return "--:--";
  return isoLocal.slice(11, 16);
}

function formatDayShort(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatDayLong(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en", {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default function ForecastPage() {
  const [location, setLocation] = useState<ActiveLocation>(FALLBACK_LOCATION);
  const [ready, setReady] = useState(false);
  const [bundle, setBundle] = useState<DetailedWeatherBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [activeTab, setActiveTab] = useState<ForecastTab>("daily");
  const [compareDayA, setCompareDayA] = useState(0);
  const [compareDayB, setCompareDayB] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setLocation(getInitialPageLocation());
      setReady(true);
      recordGamificationEvent("visit_forecast");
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
        const result = await fetchDetailedWeather(
          location.latitude,
          location.longitude,
          16,
          controller.signal
        );
        if (active) setBundle(result);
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

  const applyCity = useCallback((place: CitySuggestion) => {
    setAutoLocationPreference(false);
    const next = buildActiveLocation({
      city: place.name,
      region: place.region,
      country: place.country,
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: place.timezone,
      source: "selected",
    });
    setLocation(next);
    saveActiveLocation(next);
    recordGamificationEvent("search_city", { city: next.city });
  }, []);

  const handleSubmitQuery = useCallback(
    async (q: string) => {
      try {
        const matches = await searchCities(q, 1);
        if (!matches[0]) {
          setError(`City "${q}" was not found.`);
          return;
        }
        applyCity(matches[0]);
      } catch {
        setError("City search unavailable.");
      }
    },
    [applyCity]
  );

  const handleUseMyLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      return;
    }
    setGpsLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const place = await reverseGeocodeCoordinates(pos.coords.latitude, pos.coords.longitude);
          setAutoLocationPreference(true);
          const next = buildActiveLocation({
            city: place.city,
            region: place.region,
            country: place.country,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
            source: "gps",
          });
          setLocation(next);
          saveActiveLocation(next);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not detect your city name.");
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsLoading(false);
        setError("Location permission denied or GPS unavailable.");
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }, []);

  const hourly48 =
    bundle?.hourly.time.slice(0, 48).map((t, i) => ({
      iso: t,
      time: formatLocalHHMM(t),
      day: t.slice(5, 10),
      temp: convertTemp(bundle.hourly.temperature_2m[i], unit),
      feels: convertTemp(bundle.hourly.apparent_temperature[i], unit),
      rainProb: bundle.hourly.precipitation_probability[i] ?? 0,
      rainMm: Number((bundle.hourly.precipitation[i] ?? 0).toFixed(1)),
      wind: Math.round(bundle.hourly.wind_speed_10m[i] ?? 0),
      gusts: Math.round(bundle.hourly.wind_gusts_10m[i] ?? 0),
      uv: Number((bundle.hourly.uv_index[i] ?? 0).toFixed(1)),
      meta: describeWeatherCode(bundle.hourly.weather_code[i] ?? 0, 1),
    })) || [];

  const daily16 =
    bundle?.daily.time.map((date, i) => ({
      index: i,
      date,
      shortLabel: formatDayShort(date),
      longLabel: formatDayLong(date),
      max: convertTemp(bundle.daily.temperature_2m_max[i], unit),
      min: convertTemp(bundle.daily.temperature_2m_min[i], unit),
      rainProb: bundle.daily.precipitation_probability_max[i] ?? 0,
      rainMm: Number((bundle.daily.precipitation_sum[i] ?? 0).toFixed(1)),
      wind: Math.round(bundle.daily.wind_speed_10m_max[i] ?? 0),
      gusts: Math.round(bundle.daily.wind_gusts_10m_max[i] ?? 0),
      uv: Number((bundle.daily.uv_index_max[i] ?? 0).toFixed(1)),
      sunrise: formatLocalHHMM(bundle.daily.sunrise[i]),
      sunset: formatLocalHHMM(bundle.daily.sunset[i]),
      daylightHrs: ((bundle.daily.daylight_duration[i] ?? 0) / 3600).toFixed(1),
      meta: describeWeatherCode(bundle.daily.weather_code[i] ?? 0, 1),
    })) || [];

  const dayA = daily16[compareDayA];
  const dayB = daily16[compareDayB];

  return (
    <AppShell
      eyebrow="FORECAST PRO · 48-HOUR & 16-DAY"
      title="Extended Forecast Intelligence"
      subtitle={`Extended weather outlook for ${location.fullLabel} (${location.timezone}).`}
      headerRight={
        <>
          <button
            type="button"
            onClick={() => setUnit((prev) => (prev === "C" ? "F" : "C"))}
            className="inline-flex h-10 items-center rounded-xl border border-white/15 bg-white/[.06] px-3 text-xs font-bold text-white hover:bg-white/15"
          >
            °{unit}
          </button>
          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.06] px-3 text-xs font-semibold text-slate-200 hover:bg-white/15"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh forecast</span>
          </button>
        </>
      }
    >
      {/* Location Bar + View Mode Tabs */}
      <div className="ww-glass-card mb-6 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <CitySearch
              onSelectCity={applyCity}
              onSubmitQuery={(q) => void handleSubmitQuery(q)}
              onUseMyLocation={handleUseMyLocation}
              gpsLoading={gpsLoading}
              autoLocationEnabled={location.source === "gps"}
              placeholder="Switch city for 48-hour and 16-day forecasts..."
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Forecast views">
            {(
              [
                ["daily", "16-Day Forecast", CalendarDays],
                ["hourly", "48h Hourly", Clock3],
                ["trends", "Charts & Trends", BarChart3],
                ["compare", "Compare Days", GitCompare],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeTab === key}
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  activeTab === key
                    ? "border-sky-400/50 bg-sky-500/20 text-white"
                    : "border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/10"
                }`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <MapPin size={13} className="text-sky-400" />
          <span>
            Extended weather outlook for <strong className="text-white">{location.fullLabel}</strong>. ({location.timezone})
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          {error}
        </div>
      )}

      {loading && !bundle ? (
        <div className="ww-glass-card flex min-h-[300px] items-center justify-center">
          <LoaderCircle className="mr-2 animate-spin text-sky-400" size={24} />
          <span className="text-sm text-slate-300">Loading 48-hour &amp; 16-day forecast...</span>
        </div>
      ) : bundle ? (
        <>
          {/* TAB 1: 16-DAY DETAILED CARDS */}
          {activeTab === "daily" && (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {daily16.map((d) => (
                <article key={d.date} className="ww-glass-card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-white">{d.longLabel}</p>
                      <p className="mt-0.5 text-xs text-sky-300">{d.meta.label}</p>
                    </div>
                    <span className="text-2xl" aria-hidden="true">
                      {d.meta.emoji}
                    </span>
                  </div>

                  <div className="my-4 flex items-baseline justify-between">
                    <span className="text-3xl font-bold text-white">
                      {d.max}°{unit}
                    </span>
                    <span className="text-sm text-slate-400">
                      Low {d.min}°{unit}
                    </span>
                  </div>

                  <div className="space-y-2 border-t border-white/[.08] pt-3 text-xs text-slate-400">
                    <p className="flex justify-between">
                      <span className="flex items-center gap-1.5">
                        <CloudRain size={13} className="text-sky-400" /> Rain
                      </span>
                      <b className="text-sky-300">
                        {d.rainProb}% ({d.rainMm} mm)
                      </b>
                    </p>
                    <p className="flex justify-between">
                      <span className="flex items-center gap-1.5">
                        <Wind size={13} className="text-indigo-300" /> Wind / Gusts
                      </span>
                      <b className="text-white">
                        {d.wind} / {d.gusts} km/h
                      </b>
                    </p>
                    <p className="flex justify-between">
                      <span className="flex items-center gap-1.5">
                        <Sun size={13} className="text-amber-300" /> UV Max
                      </span>
                      <b className="text-white">{d.uv}</b>
                    </p>
                    <p className="flex justify-between">
                      <span className="flex items-center gap-1.5">
                        <Sunrise size={13} className="text-amber-200" /> Sunrise / Sunset
                      </span>
                      <b className="text-white">
                        {d.sunrise} · {d.sunset}
                      </b>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* TAB 2: 48-HOUR HOURLY BREAKDOWN */}
          {activeTab === "hourly" && (
            <div className="space-y-5">
              <div className="ww-glass-card p-5 sm:p-6">
                <h2 className="mb-1 text-base font-bold text-white">48-Hour Temperature Trajectory</h2>
                <p className="mb-4 text-xs text-slate-400">
                  Actual vs Apparent temperature (°{unit})
                </p>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={hourly48}>
                      <defs>
                        <linearGradient id="fpTemp" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                      <XAxis dataKey="time" tick={{ fill: "#94a3b8", fontSize: 10 }} interval={5} />
                      <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} width={34} />
                      <Tooltip
                        contentStyle={{
                          background: "#0b1629",
                          border: "1px solid rgba(148,197,255,0.25)",
                          borderRadius: 12,
                          color: "#fff",
                        }}
                      />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="temp"
                        name={`Temperature °${unit}`}
                        stroke="#38bdf8"
                        strokeWidth={2.5}
                        fill="url(#fpTemp)"
                      />
                      <Line
                        type="monotone"
                        dataKey="feels"
                        name={`Feels Like °${unit}`}
                        stroke="#f59e0b"
                        strokeWidth={1.8}
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {hourly48.slice(0, 36).map((slot) => (
                  <div key={slot.iso} className="metric-card text-center">
                    <div className="text-[10px] text-slate-500">{slot.day}</div>
                    <div className="text-xs font-bold text-slate-300">{slot.time}</div>
                    <div className="my-2 text-2xl">{slot.meta.emoji}</div>
                    <div className="text-lg font-bold text-white">
                      {slot.temp}°{unit}
                    </div>
                    <div className="mt-1 text-[10px] text-sky-300">
                      {slot.rainProb}% · {slot.rainMm} mm
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      {slot.wind} km/h wind
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: WEEKLY TRENDS, RAINFALL & WIND VISUALIZATION */}
          {activeTab === "trends" && (
            <div className="space-y-5">
              <div className="ww-glass-card p-5 sm:p-6">
                <h2 className="mb-1 text-base font-bold text-white">16-Day Temperature Trends</h2>
                <p className="mb-4 text-xs text-slate-400">
                  Daily High vs Low temperature progression (°{unit})
                </p>
                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={daily16}>
                      <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                      <XAxis dataKey="shortLabel" tick={{ fill: "#94a3b8", fontSize: 10 }} interval={1} />
                      <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} width={34} />
                      <Tooltip
                        contentStyle={{
                          background: "#0b1629",
                          border: "1px solid rgba(148,197,255,0.25)",
                          borderRadius: 12,
                          color: "#fff",
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="max"
                        name={`High °${unit}`}
                        stroke="#fb923c"
                        strokeWidth={2.5}
                      />
                      <Line
                        type="monotone"
                        dataKey="min"
                        name={`Low °${unit}`}
                        stroke="#38bdf8"
                        strokeWidth={2.5}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <div className="ww-glass-card p-5 sm:p-6">
                  <h2 className="mb-1 text-base font-bold text-white">Rainfall Outlook</h2>
                  <p className="mb-4 text-xs text-slate-400">
                    Precipitation probability (%) and total volume (mm)
                  </p>
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={daily16.slice(0, 10)}>
                        <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                        <XAxis dataKey="shortLabel" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                        <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} width={34} />
                        <Tooltip
                          contentStyle={{
                            background: "#0b1629",
                            border: "1px solid rgba(148,197,255,0.25)",
                            borderRadius: 12,
                            color: "#fff",
                          }}
                        />
                        <Legend />
                        <Bar dataKey="rainProb" name="Rain chance (%)" fill="#38bdf8" radius={[5, 5, 0, 0]} />
                        <Bar dataKey="rainMm" name="Rain volume (mm)" fill="#6366f1" radius={[5, 5, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="ww-glass-card p-5 sm:p-6">
                  <h2 className="mb-1 text-base font-bold text-white">Wind &amp; Gust Visualization</h2>
                  <p className="mb-4 text-xs text-slate-400">
                    Daily maximum sustained wind vs peak gusts (km/h)
                  </p>
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={daily16.slice(0, 10)}>
                        <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                        <XAxis dataKey="shortLabel" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                        <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} width={34} />
                        <Tooltip
                          contentStyle={{
                            background: "#0b1629",
                            border: "1px solid rgba(148,197,255,0.25)",
                            borderRadius: 12,
                            color: "#fff",
                          }}
                        />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="gusts"
                          name="Peak gusts (km/h)"
                          stroke="#a78bfa"
                          fill="#a78bfa"
                          fillOpacity={0.2}
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="wind"
                          name="Max wind (km/h)"
                          stroke="#2dd4bf"
                          fill="#2dd4bf"
                          fillOpacity={0.25}
                          strokeWidth={2.5}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: WEATHER CONDITION COMPARISON BETWEEN FORECAST DAYS */}
          {activeTab === "compare" && dayA && dayB && (
            <div className="ww-glass-card p-5 sm:p-6">
              <h2 className="text-base font-bold text-white">Forecast Day-to-Day Comparison</h2>
              <p className="mt-1 text-xs text-slate-400">
                Select any two upcoming days in {location.displayName} to compare conditions side-by-side.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-slate-300">
                  <span className="font-semibold text-white">Day A</span>
                  <select
                    value={compareDayA}
                    onChange={(e) => setCompareDayA(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-sm text-white"
                  >
                    {daily16.map((d) => (
                      <option key={d.date} value={d.index}>
                        {d.longLabel} ({d.max}°/{d.min}°)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs text-slate-300">
                  <span className="font-semibold text-white">Day B</span>
                  <select
                    value={compareDayB}
                    onChange={(e) => setCompareDayB(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-sm text-white"
                  >
                    {daily16.map((d) => (
                      <option key={d.date} value={d.index}>
                        {d.longLabel} ({d.max}°/{d.min}°)
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {[dayA, dayB].map((d, idx) => (
                  <div key={`${d.date}-${idx}`} className="metric-card">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                        {idx === 0 ? "Day A" : "Day B"}
                      </span>
                      <span className="text-2xl">{d.meta.emoji}</span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-white">{d.longLabel}</h3>
                    <p className="text-xs text-slate-400">{d.meta.label}</p>
                    <div className="mt-4 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">High / Low</span>
                        <b className="text-white">
                          {d.max}° / {d.min}°{unit}
                        </b>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Rain Chance / Vol</span>
                        <b className="text-sky-300">
                          {d.rainProb}% ({d.rainMm} mm)
                        </b>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Max Wind / Gusts</span>
                        <b className="text-white">
                          {d.wind} / {d.gusts} km/h
                        </b>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">UV Index</span>
                        <b className="text-amber-300">{d.uv}</b>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Daylight</span>
                        <b className="text-white">{d.daylightHrs} hrs</b>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Delta Analysis Card */}
                <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 p-5">
                  <div className="text-xs font-bold uppercase tracking-wider text-sky-200">
                    Delta (Day B vs Day A)
                  </div>
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-300">High Temp Change</span>
                      <b className="text-white">
                        {dayB.max - dayA.max >= 0 ? "+" : ""}
                        {dayB.max - dayA.max}°{unit}
                      </b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Rain Probability Delta</span>
                      <b className="text-sky-200">
                        {dayB.rainProb - dayA.rainProb >= 0 ? "+" : ""}
                        {dayB.rainProb - dayA.rainProb}%
                      </b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Wind Delta</span>
                      <b className="text-white">
                        {dayB.wind - dayA.wind >= 0 ? "+" : ""}
                        {dayB.wind - dayA.wind} km/h
                      </b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">UV Delta</span>
                      <b className="text-amber-200">
                        {dayB.uv - dayA.uv >= 0 ? "+" : ""}
                        {(dayB.uv - dayA.uv).toFixed(1)}
                      </b>
                    </div>
                  </div>
                  <p className="mt-4 rounded-xl bg-black/25 p-3 text-xs leading-5 text-slate-200">
                    {dayB.rainProb < dayA.rainProb && dayB.wind <= dayA.wind
                      ? `${dayB.shortLabel} looks drier and calmer for outdoor plans.`
                      : dayA.rainProb < dayB.rainProb
                      ? `${dayA.shortLabel} offers lower rain risk than ${dayB.shortLabel}.`
                      : `Both days have similar rain risk; check peak UV and temperature comfort before scheduling outdoor travel.`}
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      ) : null}

      <p className="mt-6 text-center text-xs text-slate-500">
        Forecast telemetry powered by Open-Meteo. Extended 16-day forecasts are model-based estimates and may evolve.
      </p>
    </AppShell>
  );
}
