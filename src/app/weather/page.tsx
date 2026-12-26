"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  Cloud,
  Compass,
  Droplets,
  Eye,
  Gauge,
  LoaderCircle,
  Map as MapIcon,
  MapPin,
  RefreshCw,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Umbrella,
  Wind,
  Sparkles,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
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
  SAVED_CITIES_KEY,
  buildActiveLocation,
  formatLocationLabels,
  getInitialPageLocation,
  reverseGeocodeCoordinates,
  saveActiveLocation,
  searchCities,
  setAutoLocationPreference,
} from "@/lib/location";
import {
  DetailedWeatherBundle,
  compassDirection,
  computeComfortScore,
  convertTemp,
  deriveLiveAlerts,
  describeUsAqi,
  describeUvIndex,
  describeWeatherCode,
  fetchDetailedWeather,
} from "@/lib/weather";
import { recordGamificationEvent } from "@/lib/gamification";

const WeatherMap = dynamic(() => import("@/components/maps/WeatherMap"), {
  ssr: false,
  loading: () => (
    <div className="ww-glass-card flex h-[420px] items-center justify-center text-sm text-slate-400">
      <LoaderCircle className="mr-2 animate-spin text-sky-400" size={18} />
      Loading interactive weather map...
    </div>
  ),
});

function formatHHMM(isoLocal?: string) {
  if (!isoLocal || !isoLocal.includes("T")) return "--:--";
  return isoLocal.slice(11, 16);
}

function dayLabel(date: string, index: number) {
  if (index === 0) return "Today";
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default function WeatherStudioPage() {
  const [location, setLocation] = useState<ActiveLocation>(FALLBACK_LOCATION);
  const [ready, setReady] = useState(false);
  const [bundle, setBundle] = useState<DetailedWeatherBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [savedCities, setSavedCities] = useState<string[]>([]);
  const [showRadarMap, setShowRadarMap] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setLocation(getInitialPageLocation());
      try {
        const stored = localStorage.getItem(SAVED_CITIES_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) setSavedCities(parsed.slice(0, 8));
        }
      } catch {
        // Ignore storage errors
      }
      setReady(true);
      recordGamificationEvent("visit_weather");
    });

    const onLocChange = (event: Event) => {
      const detail = (event as CustomEvent<ActiveLocation>).detail;
      if (detail) setLocation(detail);
    };
    window.addEventListener(LOCATION_CHANGE_EVENT, onLocChange);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(LOCATION_CHANGE_EVENT, onLocChange);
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
          7,
          controller.signal
        );
        if (!active) return;
        setBundle(result);

        // Award real live weather condition spotting progress
        if (
          result.current.precipitation > 0 ||
          (result.current.weather_code >= 51 && result.current.weather_code <= 82)
        ) {
          recordGamificationEvent("spot_rain", { city: location.city });
        }
        if ((result.daily.uv_index_max[0] ?? 0) >= 6) {
          recordGamificationEvent("spot_high_uv", { city: location.city });
        }
        if (result.current.wind_speed_10m >= 20 || result.current.wind_gusts_10m >= 30) {
          recordGamificationEvent("spot_wind", { city: location.city });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load live weather data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [location.latitude, location.longitude, location.city, ready, reloadToken]);

  const applySelectedCity = useCallback((place: CitySuggestion) => {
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

  const handleQuerySubmit = useCallback(
    async (query: string) => {
      setError("");
      try {
        const matches = await searchCities(query, 1);
        if (!matches[0]) {
          setError(`City "${query}" was not found.`);
          return;
        }
        applySelectedCity(matches[0]);
      } catch {
        setError("Location search is temporarily unavailable.");
      }
    },
    [applySelectedCity]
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
          const place = await reverseGeocodeCoordinates(
            pos.coords.latitude,
            pos.coords.longitude
          );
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
          recordGamificationEvent("search_city", { city: next.city });
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not resolve city name for your GPS coordinates."
          );
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsLoading(false);
        setError("Location permission denied or GPS unavailable. Showing selected location.");
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }, []);

  const current = bundle?.current;
  const condition = current ? describeWeatherCode(current.weather_code, current.is_day) : null;
  const alerts = bundle ? deriveLiveAlerts(bundle) : [];
  const uvToday = bundle?.daily.uv_index_max[0] ?? 0;
  const uvMeta = describeUvIndex(uvToday);
  const aqiMeta = describeUsAqi(bundle?.airQuality?.us_aqi);
  const visibilityKm =
    bundle?.hourly.visibility?.[0] !== undefined
      ? (bundle.hourly.visibility[0] / 1000).toFixed(1)
      : null;

  const comfort =
    current && bundle
      ? computeComfortScore({
          tempC: current.temperature_2m,
          humidity: current.relative_humidity_2m,
          windKmh: current.wind_speed_10m,
          uv: uvToday,
          aqi: bundle.airQuality?.us_aqi,
          rainProb: bundle.daily.precipitation_probability_max[0] ?? 0,
        })
      : null;

  const hourly24 =
    bundle?.hourly.time.slice(0, 24).map((t, i) => ({
      time: formatHHMM(t),
      temp: convertTemp(bundle.hourly.temperature_2m[i], unit),
      feels: convertTemp(bundle.hourly.apparent_temperature[i], unit),
      rainProb: bundle.hourly.precipitation_probability[i] ?? 0,
      wind: Math.round(bundle.hourly.wind_speed_10m[i] ?? 0),
      uv: Number((bundle.hourly.uv_index[i] ?? 0).toFixed(1)),
      emoji: describeWeatherCode(bundle.hourly.weather_code[i] ?? 0, 1).emoji,
    })) || [];

  const weekTemps = bundle?.daily
    ? {
        min: Math.min(...bundle.daily.temperature_2m_min.slice(0, 7)),
        max: Math.max(...bundle.daily.temperature_2m_max.slice(0, 7)),
      }
    : { min: 0, max: 40 };
  const weekSpan = Math.max(1, weekTemps.max - weekTemps.min);

  return (
    <AppShell
      eyebrow="WEATHER STUDIO · LIVE TELEMETRY"
      title="Premium Weather Experience"
      subtitle="Real-time atmospheric telemetry, hourly timeline, air quality, UV, wind gusts & interactive radar."
      headerRight={
        <>
          <button
            type="button"
            onClick={() => setUnit((prev) => (prev === "C" ? "F" : "C"))}
            className="inline-flex h-10 items-center rounded-xl border border-white/15 bg-white/[.06] px-3 text-xs font-bold text-white hover:bg-white/15"
            aria-label="Toggle temperature unit"
          >
            °{unit}
          </button>
          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[.06] text-slate-200 hover:bg-white/15"
            aria-label="Refresh weather data"
            title="Refresh live weather"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </>
      }
    >
      {/* Location Search & Saved Quick Switcher */}
      <div className="ww-glass-card mb-6 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <CitySearch
              onSelectCity={applySelectedCity}
              onSubmitQuery={(q) => void handleQuerySubmit(q)}
              onUseMyLocation={handleUseMyLocation}
              gpsLoading={gpsLoading}
              autoLocationEnabled={location.source === "gps"}
              placeholder="Search any city to inspect live Weather Studio telemetry..."
            />
          </div>
          {savedCities.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-400">Saved:</span>
              {savedCities.slice(0, 4).map((place) => (
                <button
                  key={place}
                  type="button"
                  onClick={() => void handleQuerySubmit(place)}
                  className="rounded-lg border border-white/10 bg-white/[.05] px-2.5 py-1.5 text-[11px] text-sky-200 hover:border-sky-400/40 hover:bg-sky-500/15"
                >
                  {place.split(",")[0]}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-100">
          {error}
        </div>
      )}

      {/* Live Weather Alerts Strip */}
      {alerts.length > 0 && (
        <div className="mb-6 space-y-2.5">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
                alert.severity === "critical"
                  ? "border-red-400/40 bg-red-500/15 text-red-100"
                  : alert.severity === "warning"
                  ? "border-amber-400/35 bg-amber-500/15 text-amber-100"
                  : "border-sky-400/35 bg-sky-500/15 text-sky-100"
              }`}
            >
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <div>
                <div className="font-bold">{alert.title}</div>
                <p className="mt-0.5 text-xs opacity-90">{alert.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {loading && !bundle ? (
        <div className="ww-glass-card flex min-h-[340px] flex-col items-center justify-center p-10 text-center">
          <LoaderCircle className="mb-3 animate-spin text-sky-400" size={34} />
          <p className="text-sm text-slate-300">
            Fetching live atmospheric telemetry for {location.fullLabel}...
          </p>
        </div>
      ) : bundle && current && condition ? (
        <>
          {/* Animated Atmospheric Hero Card */}
          <section className={`ww-atmo-banner ww-atmo-${condition.atmosphere} mb-6 p-6 sm:p-8`}>
            <div className="ww-atmo-sheen" aria-hidden="true" />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-sky-200">
                  <MapPin size={14} />
                  <span>{formatLocationLabels(location.city, location.region, location.country).fullLabel}</span>
                  <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[10px] uppercase tracking-wider">
                    {location.source === "gps" ? "Live GPS" : "Selected City"}
                  </span>
                </div>

                <div className="mt-5 flex items-center gap-5">
                  <span className="text-6xl sm:text-7xl" aria-hidden="true">
                    {condition.emoji}
                  </span>
                  <div>
                    <div className="text-6xl font-light tracking-tighter text-white sm:text-7xl">
                      {convertTemp(current.temperature_2m, unit)}°{unit}
                    </div>
                    <div className="mt-1 text-base font-semibold text-sky-100">
                      {condition.label}
                    </div>
                    <div className="mt-1 text-xs text-sky-200/85">
                      Feels like {convertTemp(current.apparent_temperature, unit)}°{unit} · H:{" "}
                      {convertTemp(bundle.daily.temperature_2m_max[0], unit)}° · L:{" "}
                      {convertTemp(bundle.daily.temperature_2m_min[0], unit)}°
                    </div>
                  </div>
                </div>
              </div>

              {/* Comfort Index & Quick Summary Pill */}
              <div className="grid w-full grid-cols-2 gap-3 sm:w-auto sm:min-w-[290px]">
                <div className="rounded-2xl border border-white/15 bg-black/25 p-4 backdrop-blur-md">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                    Outdoor Comfort
                  </div>
                  <div className="mt-1.5 text-2xl font-bold text-white">
                    {comfort?.score ?? "--"}
                    <span className="text-xs font-normal text-sky-200">/100</span>
                  </div>
                  <div className="mt-0.5 text-xs text-emerald-300">{comfort?.label}</div>
                </div>

                <div className="rounded-2xl border border-white/15 bg-black/25 p-4 backdrop-blur-md">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                    Air Quality (US)
                  </div>
                  <div className="mt-1.5 text-2xl font-bold text-white">
                    {bundle.airQuality?.us_aqi !== null && bundle.airQuality?.us_aqi !== undefined
                      ? Math.round(bundle.airQuality.us_aqi)
                      : "—"}
                  </div>
                  <div className={`mt-0.5 text-xs font-semibold ${aqiMeta.colorClass}`}>
                    {aqiMeta.label}
                  </div>
                </div>

                <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-black/25 px-4 py-3 text-xs text-sky-100 backdrop-blur-md">
                  <span className="flex items-center gap-1.5">
                    <Sunrise size={14} className="text-amber-300" />
                    {formatHHMM(bundle.daily.sunrise[0])}
                  </span>
                  <span className="text-sky-200/75">{bundle.timezone}</span>
                  <span className="flex items-center gap-1.5">
                    <Sunset size={14} className="text-orange-300" />
                    {formatHHMM(bundle.daily.sunset[0])}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Comprehensive Atmospheric Telemetry Grid */}
          <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            <article className="metric-card">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Wind &amp; Gusts</span>
                <Wind size={17} className="text-sky-400" />
              </div>
              <div className="mt-3 text-2xl font-bold text-white">
                {Math.round(current.wind_speed_10m)} km/h
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Gusts {Math.round(current.wind_gusts_10m)} km/h ·{" "}
                {compassDirection(current.wind_direction_10m)} ({Math.round(current.wind_direction_10m)}°)
              </p>
            </article>

            <article className="metric-card">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Humidity &amp; Dew Point</span>
                <Droplets size={17} className="text-blue-400" />
              </div>
              <div className="mt-3 text-2xl font-bold text-white">
                {Math.round(current.relative_humidity_2m)}%
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Dew point {convertTemp(current.dew_point_2m, unit)}°{unit}
              </p>
            </article>

            <article className="metric-card">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>UV Index (Peak)</span>
                <Sun size={17} className="text-amber-400" />
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-white">{uvToday.toFixed(1)}</span>
                <span className={`text-xs font-semibold ${uvMeta.colorClass}`}>{uvMeta.label}</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{uvMeta.advice}</p>
            </article>

            <article className="metric-card">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Rain &amp; Precipitation</span>
                <Umbrella size={17} className="text-cyan-400" />
              </div>
              <div className="mt-3 text-2xl font-bold text-white">
                {bundle.daily.precipitation_probability_max[0] ?? 0}%
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Current {current.precipitation.toFixed(1)} mm · Today{" "}
                {(bundle.daily.precipitation_sum[0] ?? 0).toFixed(1)} mm
              </p>
            </article>

            <article className="metric-card">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Pressure</span>
                <Gauge size={17} className="text-indigo-400" />
              </div>
              <div className="mt-3 text-2xl font-bold text-white">
                {Math.round(current.surface_pressure)} hPa
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {current.surface_pressure >= 1018
                  ? "High pressure · Stable air"
                  : current.surface_pressure <= 1005
                  ? "Low pressure · Active system"
                  : "Normal atmospheric pressure"}
              </p>
            </article>

            <article className="metric-card">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Visibility</span>
                <Eye size={17} className="text-emerald-400" />
              </div>
              <div className="mt-3 text-2xl font-bold text-white">
                {visibilityKm ? `${visibilityKm} km` : "Unavailable"}
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {visibilityKm && Number(visibilityKm) >= 10
                  ? "Clear long-range visibility"
                  : "Reduced atmospheric visibility"}
              </p>
            </article>

            <article className="metric-card">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Cloud Coverage</span>
                <Cloud size={17} className="text-slate-300" />
              </div>
              <div className="mt-3 text-2xl font-bold text-white">
                {Math.round(current.cloud_cover)}%
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {current.cloud_cover < 20
                  ? "Mostly clear sky"
                  : current.cloud_cover < 65
                  ? "Scattered cloud cover"
                  : "Dense cloud deck"}
              </p>
            </article>

            <article className="metric-card">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Fine Particulates</span>
                <Compass size={17} className="text-teal-400" />
              </div>
              <div className="mt-3 text-2xl font-bold text-white">
                {bundle.airQuality?.pm2_5 !== null && bundle.airQuality?.pm2_5 !== undefined
                  ? `${bundle.airQuality.pm2_5.toFixed(1)}`
                  : "—"}
                <span className="ml-1 text-xs font-normal text-slate-400">μg/m³</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                PM2.5 · PM10:{" "}
                {bundle.airQuality?.pm10 !== null && bundle.airQuality?.pm10 !== undefined
                  ? `${bundle.airQuality.pm10.toFixed(1)} μg/m³`
                  : "—"}
              </p>
            </article>
          </section>

          {/* 24-Hour Interactive Timeline & Dual Charts */}
          <section className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="ww-glass-card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-white">24-Hour Temperature Curve</h2>
                  <p className="text-xs text-slate-400">Actual vs Feels-Like (°{unit})</p>
                </div>
                <Thermometer size={18} className="text-amber-300" />
              </div>
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourly24}>
                    <defs>
                      <linearGradient id="studioTempGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.38} />
                        <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis dataKey="time" tick={{ fill: "#94a3b8", fontSize: 10 }} interval={3} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} width={34} />
                    <Tooltip
                      contentStyle={{
                        background: "#0b1629",
                        border: "1px solid rgba(148,197,255,0.25)",
                        borderRadius: 12,
                        color: "#fff",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="temp"
                      name={`Temp °${unit}`}
                      stroke="#38bdf8"
                      strokeWidth={2.5}
                      fill="url(#studioTempGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="feels"
                      name={`Feels Like °${unit}`}
                      stroke="#fbbf24"
                      strokeWidth={1.8}
                      fillOpacity={0}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="ww-glass-card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-white">Rain Probability &amp; Wind</h2>
                  <p className="text-xs text-slate-400">Next 24 hours · % chance &amp; km/h</p>
                </div>
                <Umbrella size={18} className="text-cyan-300" />
              </div>
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourly24}>
                    <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis dataKey="time" tick={{ fill: "#94a3b8", fontSize: 10 }} interval={3} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} width={34} />
                    <Tooltip
                      contentStyle={{
                        background: "#0b1629",
                        border: "1px solid rgba(148,197,255,0.25)",
                        borderRadius: 12,
                        color: "#fff",
                      }}
                    />
                    <Bar
                      dataKey="rainProb"
                      name="Rain chance (%)"
                      fill="#38bdf8"
                      radius={[5, 5, 0, 0]}
                    />
                    <Bar
                      dataKey="wind"
                      name="Wind (km/h)"
                      fill="#818cf8"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Horizontal Scrollable Hourly Strip */}
          <section className="ww-glass-card mb-6 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Hour-by-Hour Timeline</h2>
              <Link href="/forecast" className="text-xs font-semibold text-sky-300 hover:underline">
                Open 48h &amp; 16-Day Forecast Pro ↗
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              {hourly24.slice(0, 18).map((slot) => (
                <div
                  key={slot.time}
                  className="flex min-w-[84px] shrink-0 flex-col items-center rounded-2xl border border-white/10 bg-white/[.04] px-3 py-3 text-center"
                >
                  <span className="text-[11px] font-semibold text-slate-400">{slot.time}</span>
                  <span className="my-2 text-xl" aria-hidden="true">
                    {slot.emoji}
                  </span>
                  <span className="text-sm font-bold text-white">{slot.temp}°</span>
                  <span className="mt-1 text-[10px] text-sky-300">{slot.rainProb}% rain</span>
                </div>
              ))}
            </div>
          </section>

          {/* 7-Day Range Forecast */}
          <section className="ww-glass-card mb-6 p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white">7-Day Outlook</h2>
                <p className="text-xs text-slate-400">
                  Temperature bands, rain likelihood, gusts &amp; UV for {location.displayName}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/compare"
                  className="rounded-xl border border-white/15 bg-white/[.05] px-3 py-2 text-xs font-semibold text-slate-200 no-underline hover:bg-white/15"
                >
                  Compare Cities
                </Link>
                <Link
                  href="/assistant"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 no-underline hover:bg-emerald-500/25"
                >
                  <Sparkles size={13} /> Ask Assistant
                </Link>
              </div>
            </div>

            <div className="divide-y divide-white/[.08]">
              {bundle.daily.time.slice(0, 7).map((date, idx) => {
                const meta = describeWeatherCode(bundle.daily.weather_code[idx], 1);
                const minC = bundle.daily.temperature_2m_min[idx];
                const maxC = bundle.daily.temperature_2m_max[idx];
                const leftPct = Math.max(0, ((minC - weekTemps.min) / weekSpan) * 100);
                const widthPct = Math.max(8, ((maxC - minC) / weekSpan) * 100);

                return (
                  <div
                    key={date}
                    className="grid grid-cols-[110px_34px_1fr_auto] items-center gap-3 py-3 text-xs sm:grid-cols-[140px_40px_90px_1fr_95px_70px]"
                  >
                    <div className="font-semibold text-white">{dayLabel(date, idx)}</div>
                    <div className="text-center text-lg" title={meta.label}>
                      {meta.emoji}
                    </div>
                    <div className="hidden text-sky-300 sm:block">
                      {bundle.daily.precipitation_probability_max[idx]}% rain
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-8 text-right text-slate-400">
                        {convertTemp(minC, unit)}°
                      </span>
                      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                        <div
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          className="absolute inset-y-0 rounded-full bg-gradient-to-r from-sky-400 via-blue-400 to-amber-400"
                        />
                      </div>
                      <span className="w-8 font-bold text-white">{convertTemp(maxC, unit)}°</span>
                    </div>
                    <div className="hidden text-right text-slate-400 sm:block">
                      Wind {Math.round(bundle.daily.wind_speed_10m_max[idx])} km/h
                    </div>
                    <div className="hidden text-right text-amber-300 sm:block">
                      UV {bundle.daily.uv_index_max[idx].toFixed(1)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive Map & Radar Preview Toggle */}
          <section className="ww-glass-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <MapIcon size={18} className="text-sky-400" />
                  Interactive Weather Map &amp; Radar
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Explore live coordinates on OpenStreetMap (radar/weather tile overlays activate automatically when an OpenWeather API key is configured).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowRadarMap((prev) => !prev)}
                  className="primary-btn text-xs"
                >
                  {showRadarMap ? "Hide Inline Map" : "Open Interactive Map"}
                </button>
                <Link
                  href="/maps"
                  className="rounded-xl border border-white/15 bg-white/[.05] px-3 py-2.5 text-xs font-semibold text-slate-200 no-underline hover:bg-white/15"
                >
                  Full Map Page ↗
                </Link>
              </div>
            </div>

            {showRadarMap && (
              <div className="mt-5">
                <WeatherMap />
              </div>
            )}
          </section>
        </>
      ) : null}
    </AppShell>
  );
}
