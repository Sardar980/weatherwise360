"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Bookmark,
  CheckCircle2,
  LoaderCircle,
  MapPin,
  Plus,
  RefreshCw,
  Scale,
  Trash2,
  Wind,
  Droplets,
  Sun,
} from "lucide-react";
import {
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
  CitySuggestion,
  SAVED_CITIES_KEY,
  buildActiveLocation,
  getInitialPageLocation,
  saveActiveLocation,
  searchCities,
} from "@/lib/location";
import {
  DetailedWeatherBundle,
  computeComfortScore,
  convertTemp,
  describeUsAqi,
  describeWeatherCode,
  fetchDetailedWeather,
} from "@/lib/weather";
import { recordGamificationEvent } from "@/lib/gamification";

type ComparedCity = {
  id: string;
  city: string;
  region: string;
  country: string;
  fullLabel: string;
  latitude: number;
  longitude: number;
  bundle: DetailedWeatherBundle;
};

const COMPARE_COLORS = ["#38bdf8", "#f59e0b", "#34d399", "#a78bfa"];

const PRESET_CITIES: Array<{
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}> = [
  { city: "London", region: "England", country: "United Kingdom", latitude: 51.5072, longitude: -0.1276 },
  { city: "Dubai", region: "Dubai", country: "United Arab Emirates", latitude: 25.2048, longitude: 55.2708 },
  { city: "Tokyo", region: "Tokyo", country: "Japan", latitude: 35.6762, longitude: 139.6503 },
  { city: "New York", region: "New York", country: "United States", latitude: 40.7128, longitude: -74.006 },
  { city: "Istanbul", region: "Istanbul", country: "Turkey", latitude: 41.0082, longitude: 28.9784 },
];

export default function CompareAndAnalyticsPage() {
  const [cities, setCities] = useState<ComparedCity[]>([]);
  const [savedCities, setSavedCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [statusMsg, setStatusMsg] = useState("");

  const loadComparedCity = useCallback(
    async (input: {
      city: string;
      region?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }): Promise<ComparedCity> => {
      const bundle = await fetchDetailedWeather(input.latitude, input.longitude, 7);
      const fullLabel = [input.city, input.region, input.country].filter(Boolean).join(", ");
      return {
        id: `${input.city}-${input.latitude.toFixed(2)}-${input.longitude.toFixed(2)}`,
        city: input.city,
        region: input.region || "",
        country: input.country || "",
        fullLabel,
        latitude: input.latitude,
        longitude: input.longitude,
        bundle,
      };
    },
    []
  );

  // Initialize with user's active city + 1 contrasting preset city so comparison is immediately meaningful.
  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      setError("");
      try {
        try {
          const stored = localStorage.getItem(SAVED_CITIES_KEY);
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) setSavedCities(parsed);
          }
        } catch {
          // Ignore storage errors
        }

        const primary = getInitialPageLocation();
        const partner =
          PRESET_CITIES.find((p) => p.city.toLowerCase() !== primary.city.toLowerCase()) ||
          PRESET_CITIES[0];

        const [first, second] = await Promise.all([
          loadComparedCity({
            city: primary.city,
            region: primary.region,
            country: primary.country,
            latitude: primary.latitude,
            longitude: primary.longitude,
          }),
          loadComparedCity(partner),
        ]);

        if (!active) return;
        setCities([first, second]);
        recordGamificationEvent("compare_cities", {
          label: `Compared ${first.city} vs ${second.city}`,
        });
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load city comparison data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [loadComparedCity]);

  const addCityToComparison = async (place: CitySuggestion) => {
    if (cities.length >= 4) {
      setError("You can compare up to 4 cities at once. Remove one to add another.");
      return;
    }
    if (cities.some((c) => c.city.toLowerCase() === place.name.toLowerCase())) {
      setStatusMsg(`${place.name} is already in your comparison.`);
      return;
    }
    setAdding(true);
    setError("");
    setStatusMsg("");
    try {
      const entry = await loadComparedCity({
        city: place.name,
        region: place.region,
        country: place.country,
        latitude: place.latitude,
        longitude: place.longitude,
      });
      setCities((prev) => [...prev, entry]);
      recordGamificationEvent("compare_cities", { label: `Added ${entry.city} to comparison` });
      recordGamificationEvent("search_city", { city: entry.city });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch weather for that city.");
    } finally {
      setAdding(false);
    }
  };

  const addCityByName = async (query: string) => {
    setAdding(true);
    setError("");
    try {
      const results = await searchCities(query, 1);
      if (!results[0]) {
        setError(`City "${query}" not found.`);
        return;
      }
      await addCityToComparison(results[0]);
    } catch {
      setError("City search unavailable right now.");
    } finally {
      setAdding(false);
    }
  };

  const removeCity = (id: string) => {
    setCities((prev) => prev.filter((c) => c.id !== id));
  };

  const saveToPlaces = (label: string) => {
    setSavedCities((prev) => {
      if (prev.some((p) => p.toLowerCase() === label.toLowerCase())) return prev;
      const next = [label, ...prev].slice(0, 12);
      try {
        localStorage.setItem(SAVED_CITIES_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    setStatusMsg(`Saved "${label}" to My Places.`);
  };

  const removeSavedPlace = (label: string) => {
    setSavedCities((prev) => {
      const next = prev.filter((p) => p !== label);
      try {
        localStorage.setItem(SAVED_CITIES_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const makeActiveLocation = (entry: ComparedCity) => {
    saveActiveLocation(
      buildActiveLocation({
        city: entry.city,
        region: entry.region,
        country: entry.country,
        latitude: entry.latitude,
        longitude: entry.longitude,
        timezone: entry.bundle.timezone,
        source: "selected",
      })
    );
    setStatusMsg(`Active WeatherWise location updated to ${entry.fullLabel}.`);
  };

  const refreshAll = async () => {
    if (cities.length === 0) return;
    setLoading(true);
    setError("");
    try {
      const refreshed = await Promise.all(
        cities.map((c) =>
          loadComparedCity({
            city: c.city,
            region: c.region,
            country: c.country,
            latitude: c.latitude,
            longitude: c.longitude,
          })
        )
      );
      setCities(refreshed);
    } catch {
      setError("Failed to refresh one or more cities.");
    } finally {
      setLoading(false);
    }
  };

  // Multi-city 24-hour temperature comparison chart dataset
  const hourlyComparisonData = Array.from({ length: 12 }, (_, idx) => {
    const hourIdx = idx * 2;
    const row: Record<string, string | number> = {
      slot: `+${hourIdx}h`,
    };
    for (const c of cities) {
      const val = c.bundle.hourly.temperature_2m[hourIdx];
      if (typeof val === "number") {
        row[c.city] = convertTemp(val, unit);
      }
    }
    return row;
  });

  // 7-day analytics summary per city
  const analyticsRows = cities.map((c) => {
    const highs = c.bundle.daily.temperature_2m_max.slice(0, 7);
    const lows = c.bundle.daily.temperature_2m_min.slice(0, 7);
    const rains = c.bundle.daily.precipitation_sum.slice(0, 7);
    const winds = c.bundle.daily.wind_speed_10m_max.slice(0, 7);
    const avgHigh = highs.reduce((s, v) => s + v, 0) / Math.max(1, highs.length);
    const avgLow = lows.reduce((s, v) => s + v, 0) / Math.max(1, lows.length);
    const totalRain = rains.reduce((s, v) => s + v, 0);
    const peakWind = Math.max(...winds, 0);
    const comfort = computeComfortScore({
      tempC: c.bundle.current.temperature_2m,
      humidity: c.bundle.current.relative_humidity_2m,
      windKmh: c.bundle.current.wind_speed_10m,
      uv: c.bundle.daily.uv_index_max[0] ?? 0,
      aqi: c.bundle.airQuality?.us_aqi,
      rainProb: c.bundle.daily.precipitation_probability_max[0] ?? 0,
    });
    return {
      city: c.city,
      avgHigh: convertTemp(avgHigh, unit),
      avgLow: convertTemp(avgLow, unit),
      totalRain: Number(totalRain.toFixed(1)),
      peakWind: Math.round(peakWind),
      comfortScore: comfort.score,
      comfortLabel: comfort.label,
    };
  });

  const warmest = [...cities].sort(
    (a, b) => b.bundle.current.temperature_2m - a.bundle.current.temperature_2m
  )[0];
  const cleanestAir = [...cities]
    .filter((c) => typeof c.bundle.airQuality?.us_aqi === "number")
    .sort((a, b) => (a.bundle.airQuality?.us_aqi ?? 999) - (b.bundle.airQuality?.us_aqi ?? 999))[0];
  const driest = [...cities].sort(
    (a, b) =>
      (a.bundle.daily.precipitation_probability_max[0] ?? 0) -
      (b.bundle.daily.precipitation_probability_max[0] ?? 0)
  )[0];

  return (
    <AppShell
      eyebrow="CITY COMPARE & ANALYTICS"
      title="Compare Cities & Weather Analytics"
      subtitle="Side-by-side live weather comparison (up to 4 cities), comfort analytics, and Saved Locations manager."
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
            onClick={() => void refreshAll()}
            disabled={loading}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.06] px-3 text-xs font-semibold text-slate-200 hover:bg-white/15"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh All</span>
          </button>
        </>
      }
    >
      {/* Add City to Comparison Bar */}
      <section className="ww-glass-card mb-6 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <CitySearch
              onSelectCity={(place) => void addCityToComparison(place)}
              onSubmitQuery={(q) => void addCityByName(q)}
              placeholder={`Add a city to compare (${cities.length}/4 active)...`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400">Quick add:</span>
            {PRESET_CITIES.map((preset) => (
              <button
                key={preset.city}
                type="button"
                disabled={adding || cities.length >= 4}
                onClick={() =>
                  void addCityToComparison({
                    id: preset.city,
                    name: preset.city,
                    region: preset.region,
                    country: preset.country,
                    countryCode: "",
                    latitude: preset.latitude,
                    longitude: preset.longitude,
                    timezone: "auto",
                    population: 0,
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[.05] px-2.5 py-1.5 text-[11px] text-sky-200 hover:bg-sky-500/20 disabled:opacity-40"
              >
                <Plus size={11} /> {preset.city}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="mb-5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-100">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="mb-5 flex items-center justify-between rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-100">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-emerald-300" />
            {statusMsg}
          </span>
          <button type="button" onClick={() => setStatusMsg("")} className="hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {loading && cities.length === 0 ? (
        <div className="ww-glass-card flex min-h-[300px] items-center justify-center">
          <LoaderCircle className="mr-2 animate-spin text-sky-400" size={24} />
          <span className="text-sm text-slate-300">Loading live comparison telemetry...</span>
        </div>
      ) : (
        <>
          {/* Winner Highlights */}
          {cities.length >= 2 && (
            <section className="mb-6 grid gap-3 sm:grid-cols-3">
              {warmest && (
                <div className="metric-card">
                  <div className="flex items-center gap-2 text-xs text-amber-300">
                    <Sun size={15} /> Warmest Right Now
                  </div>
                  <div className="mt-2 text-lg font-bold text-white">{warmest.city}</div>
                  <div className="text-xs text-slate-400">
                    {convertTemp(warmest.bundle.current.temperature_2m, unit)}°{unit} ·{" "}
                    {describeWeatherCode(warmest.bundle.current.weather_code, warmest.bundle.current.is_day).label}
                  </div>
                </div>
              )}
              {cleanestAir && (
                <div className="metric-card">
                  <div className="flex items-center gap-2 text-xs text-emerald-300">
                    <Wind size={15} /> Cleanest Air (Lowest AQI)
                  </div>
                  <div className="mt-2 text-lg font-bold text-white">{cleanestAir.city}</div>
                  <div className="text-xs text-slate-400">
                    US AQI {Math.round(cleanestAir.bundle.airQuality?.us_aqi ?? 0)} (
                    {describeUsAqi(cleanestAir.bundle.airQuality?.us_aqi).label})
                  </div>
                </div>
              )}
              {driest && (
                <div className="metric-card">
                  <div className="flex items-center gap-2 text-xs text-sky-300">
                    <Droplets size={15} /> Lowest Rain Risk Today
                  </div>
                  <div className="mt-2 text-lg font-bold text-white">{driest.city}</div>
                  <div className="text-xs text-slate-400">
                    {driest.bundle.daily.precipitation_probability_max[0] ?? 0}% rain probability
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Side-by-Side City Cards */}
          <section className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {cities.map((c, idx) => {
              const cond = describeWeatherCode(
                c.bundle.current.weather_code,
                c.bundle.current.is_day
              );
              const aqi = describeUsAqi(c.bundle.airQuality?.us_aqi);
              const comfort = computeComfortScore({
                tempC: c.bundle.current.temperature_2m,
                humidity: c.bundle.current.relative_humidity_2m,
                windKmh: c.bundle.current.wind_speed_10m,
                uv: c.bundle.daily.uv_index_max[0] ?? 0,
                aqi: c.bundle.airQuality?.us_aqi,
                rainProb: c.bundle.daily.precipitation_probability_max[0] ?? 0,
              });

              return (
                <article key={c.id} className="ww-glass-card flex flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className="inline-block h-2 w-2 rounded-full mr-1.5"
                        style={{ backgroundColor: COMPARE_COLORS[idx % COMPARE_COLORS.length] }}
                      />
                      <span className="text-sm font-bold text-white">{c.city}</span>
                      <p className="truncate text-[11px] text-slate-400">
                        {[c.region, c.country].filter(Boolean).join(", ")}
                      </p>
                    </div>
                    {cities.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeCity(c.id)}
                        aria-label={`Remove ${c.city}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-300"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  <div className="my-4 flex items-center justify-between">
                    <div>
                      <div className="text-4xl font-bold text-white">
                        {convertTemp(c.bundle.current.temperature_2m, unit)}°{unit}
                      </div>
                      <div className="text-xs text-sky-300">{cond.label}</div>
                    </div>
                    <span className="text-4xl">{cond.emoji}</span>
                  </div>

                  <div className="space-y-2 border-t border-white/10 pt-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Feels Like</span>
                      <b className="text-white">
                        {convertTemp(c.bundle.current.apparent_temperature, unit)}°{unit}
                      </b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Humidity</span>
                      <b className="text-white">{Math.round(c.bundle.current.relative_humidity_2m)}%</b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Wind / Gusts</span>
                      <b className="text-white">
                        {Math.round(c.bundle.current.wind_speed_10m)} /{" "}
                        {Math.round(c.bundle.current.wind_gusts_10m)} km/h
                      </b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Rain Chance</span>
                      <b className="text-sky-300">
                        {c.bundle.daily.precipitation_probability_max[0] ?? 0}%
                      </b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Peak UV</span>
                      <b className="text-amber-300">
                        {(c.bundle.daily.uv_index_max[0] ?? 0).toFixed(1)}
                      </b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">US AQI</span>
                      <b className={aqi.colorClass}>
                        {c.bundle.airQuality?.us_aqi !== null &&
                        c.bundle.airQuality?.us_aqi !== undefined
                          ? `${Math.round(c.bundle.airQuality.us_aqi)} (${aqi.label})`
                          : "—"}
                      </b>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Comfort Score</span>
                      <b className="text-emerald-300">{comfort.score}/100</b>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => makeActiveLocation(c)}
                      className="flex-1 rounded-xl border border-sky-400/30 bg-sky-500/15 py-2 text-[11px] font-semibold text-sky-100 hover:bg-sky-500/25"
                    >
                      Set Active
                    </button>
                    <button
                      type="button"
                      onClick={() => saveToPlaces(c.fullLabel)}
                      className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[.05] px-3 py-2 text-[11px] text-slate-200 hover:bg-white/15"
                      title="Save to My Places"
                      aria-label={`Save ${c.city}`}
                    >
                      <Bookmark size={13} />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Multi-City Charts */}
          {cities.length > 0 && (
            <section className="mb-6 grid gap-5 xl:grid-cols-2">
              <div className="ww-glass-card p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <Scale size={17} className="text-sky-400" />
                  24-Hour Temperature Overlay (°{unit})
                </h2>
                <p className="mt-1 mb-4 text-xs text-slate-400">
                  Next 24 hours across compared cities
                </p>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={hourlyComparisonData}>
                      <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                      <XAxis dataKey="slot" tick={{ fill: "#94a3b8", fontSize: 10 }} />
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
                      {cities.map((c, idx) => (
                        <Line
                          key={c.id}
                          type="monotone"
                          dataKey={c.city}
                          stroke={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                          strokeWidth={2.5}
                          dot={false}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="ww-glass-card p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <BarChart3 size={17} className="text-amber-300" />
                  7-Day Climate Statistics &amp; Analytics
                </h2>
                <p className="mt-1 mb-4 text-xs text-slate-400">
                  Average 7-day high/low (°{unit}), predicted rainfall (mm), and comfort index
                </p>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticsRows}>
                      <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                      <XAxis dataKey="city" tick={{ fill: "#94a3b8", fontSize: 11 }} />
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
                      <Bar dataKey="avgHigh" name={`7d Avg High (°${unit})`} fill="#fb923c" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="avgLow" name={`7d Avg Low (°${unit})`} fill="#38bdf8" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="comfortScore" name="Comfort (/100)" fill="#34d399" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>
          )}

          {/* Saved Locations Manager */}
          <section className="ww-glass-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <MapPin size={17} className="text-sky-400" />
                  Saved Locations Manager
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Click any saved place to add it directly into your live comparison matrix.
                </p>
              </div>
              <span className="text-xs font-semibold text-sky-300">{savedCities.length} saved</span>
            </div>

            {savedCities.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">
                No saved locations yet. Click the bookmark button on any compared city or search a city on the Home Dashboard to save it here.
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                {savedCities.map((place) => (
                  <div
                    key={place}
                    className="flex items-center gap-1 rounded-xl border border-sky-400/20 bg-sky-500/10"
                  >
                    <button
                      type="button"
                      onClick={() => void addCityByName(place)}
                      className="px-3 py-2 text-xs text-sky-100 hover:text-white"
                    >
                      + {place}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSavedPlace(place)}
                      aria-label={`Remove saved city ${place}`}
                      className="px-2 py-2 text-slate-400 hover:text-red-300"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </AppShell>
  );
}
