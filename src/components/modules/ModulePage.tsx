"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CloudSun,
  Wind,
  Sun,
  Activity,
  Users,
  Settings,
  ShieldCheck,
  RefreshCw,
  Map,
  CalendarDays,
  Sparkles,
  LoaderCircle,
} from "lucide-react";
import {
  ActiveLocation,
  FALLBACK_LOCATION,
  LOCATION_CHANGE_EVENT,
  getInitialPageLocation,
} from "@/lib/location";

type ModuleWeatherResponse = {
  current?: Record<string, string | number>;
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    precipitation_sum?: number[];
  };
};

const modules: Record<
  string,
  {
    title: string;
    subtitle: string;
    icon: typeof CloudSun;
    features: string[];
    links: { label: string; href: string }[];
  }
> = {
  forecast: {
    title: "Weather Forecast",
    subtitle: "Explore upcoming weather conditions and daily predictions.",
    icon: CalendarDays,
    features: [
      "Live 7-day forecast",
      "Daily maximum and minimum temperatures",
      "Rain probability",
      "UV index and sunrise/sunset",
    ],
    links: [
      { label: "Weather Maps", href: "/maps" },
      { label: "Air Quality", href: "/air-quality" },
    ],
  },
  "air-quality": {
    title: "Air Quality Intelligence",
    subtitle: "Monitor atmospheric pollution and environmental conditions.",
    icon: Wind,
    features: [
      "Live Air Quality Index",
      "PM2.5 and PM10 monitoring",
      "Carbon monoxide and nitrogen dioxide",
      "Health and outdoor activity guidance",
    ],
    links: [
      { label: "Weather Overview", href: "/" },
      { label: "Forecast", href: "/forecast" },
    ],
  },
  astronomy: {
    title: "Astronomy & Sky",
    subtitle: "Explore daylight, solar information and astronomical conditions.",
    icon: Sun,
    features: [
      "Sunrise and sunset",
      "Daylight duration",
      "UV index",
      "Moon and sky information",
    ],
    links: [
      { label: "Weather Overview", href: "/" },
      { label: "Forecast", href: "/forecast" },
    ],
  },
  history: {
    title: "Climate History",
    subtitle: "Explore historical weather observations and climate patterns.",
    icon: Activity,
    features: [
      "Historical temperature records",
      "Rainfall observations",
      "Wind history",
      "Climate comparison",
    ],
    links: [
      { label: "Forecast", href: "/forecast" },
      { label: "Weather Maps", href: "/maps" },
    ],
  },
  community: {
    title: "Weather Community",
    subtitle: "A future home for weather reports, discussions and local observations.",
    icon: Users,
    features: [
      "Community weather reports",
      "Local weather discussions",
      "Photo sharing",
      "Challenges and achievements",
    ],
    links: [
      { label: "Weather Overview", href: "/" },
      { label: "Weather Maps", href: "/maps" },
    ],
  },
  settings: {
    title: "Personal Settings",
    subtitle: "Personalization and preferences for WeatherWise 360.",
    icon: Settings,
    features: [
      "Temperature unit preferences",
      "Location preferences",
      "Notification preferences",
      "Language and display settings",
    ],
    links: [
      { label: "Weather Overview", href: "/" },
      { label: "Forecast", href: "/forecast" },
    ],
  },
  admin: {
    title: "Administration Center",
    subtitle:
      "Administrative dashboard foundation. Secure authentication and role permissions are not yet connected.",
    icon: ShieldCheck,
    features: [
      "Platform overview",
      "User management foundation",
      "Weather API monitoring",
      "Community moderation foundation",
    ],
    links: [
      { label: "Weather Overview", href: "/" },
      { label: "Community", href: "/community" },
    ],
  },
};

export default function ModulePage({ name }: { name: string }) {
  const moduleInfo = modules[name];
  const [location, setLocation] = useState<ActiveLocation>(FALLBACK_LOCATION);
  const [ready, setReady] = useState(false);
  const [weather, setWeather] = useState<ModuleWeatherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setLocation(getInitialPageLocation());
      setReady(true);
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

    async function loadWeather() {
      setLoading(true);
      setError("");
      try {
        let url = "";
        if (name === "air-quality") {
          url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.latitude}&longitude=${location.longitude}&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone&timezone=auto`;
        } else if (name === "history") {
          const end = new Date();
          end.setDate(end.getDate() - 5);
          const start = new Date(end);
          start.setDate(start.getDate() - 6);
          const fmt = (d: Date) => d.toISOString().slice(0, 10);
          url = `https://archive-api.open-meteo.com/v1/archive?latitude=${location.latitude}&longitude=${location.longitude}&start_date=${fmt(
            start
          )}&end_date=${fmt(end)}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
        } else {
          url = `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max&forecast_days=7&timezone=auto`;
        }

        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error("Weather service unavailable");
        const parsed = (await response.json()) as ModuleWeatherResponse;
        if (active) setWeather(parsed);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        if (active) setError(e instanceof Error ? e.message : "Unable to load data");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadWeather();
    return () => {
      active = false;
      controller.abort();
    };
  }, [name, location.latitude, location.longitude, ready, reloadToken]);

  if (!moduleInfo) {
    return <main className="weather-shell min-h-screen p-10 text-white">Module not found.</main>;
  }

  const Icon = moduleInfo.icon;
  const current = weather?.current;
  const daily = weather?.daily;

  return (
    <main className="weather-shell min-h-screen p-5 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft size={17} /> Back to WeatherWise 360
        </Link>

        <div className="panel mb-6 p-6 sm:p-8">
          <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-blue-500/15 text-blue-300">
            <Icon size={29} />
          </div>
          <h1 className="text-3xl font-bold text-white">{moduleInfo.title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{moduleInfo.subtitle}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setReloadToken((prev) => prev + 1)}
              className="primary-btn inline-flex items-center gap-2"
            >
              <RefreshCw size={16} /> Refresh live data
            </button>
            <span className="rounded-xl border border-white/10 px-4 py-3 text-xs text-slate-300">
              Location: {location.fullLabel}
            </span>
          </div>
        </div>

        <div className="panel mb-6 p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Live data preview</h2>
            {loading && <LoaderCircle className="animate-spin text-blue-400" />}
          </div>
          {error && <p className="text-sm text-amber-300">{error}</p>}
          {!loading && current && (
            <div className="weather-grid">
              {Object.entries(current).map(([key, value]) => (
                <div className="metric-card" key={key}>
                  <p className="text-xs capitalize text-slate-400">{key.replaceAll("_", " ")}</p>
                  <p className="mt-2 text-2xl font-bold text-white">{String(value)}</p>
                </div>
              ))}
              {daily?.time?.slice(0, 7).map((date: string, i: number) => (
                <div className="metric-card" key={date}>
                  <p className="text-xs text-slate-400">{date}</p>
                  <p className="mt-2 text-lg font-bold text-white">
                    {daily.temperature_2m_max?.[i]}° / {daily.temperature_2m_min?.[i]}°
                  </p>
                  {daily.precipitation_probability_max && (
                    <p className="mt-1 text-xs text-blue-300">
                      Rain: {daily.precipitation_probability_max[i]}%
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
          {!loading && !current && !error && daily && (
            <div className="weather-grid">
              {daily.time?.map((date: string, i: number) => (
                <div className="metric-card" key={date}>
                  <p className="text-xs text-slate-400">{date}</p>
                  <p className="mt-2 text-lg font-bold text-white">
                    {daily.temperature_2m_max?.[i]}° / {daily.temperature_2m_min?.[i]}°
                  </p>
                  <p className="text-xs text-slate-400">
                    Rainfall: {daily.precipitation_sum?.[i] ?? 0} mm
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel mb-6 p-6">
          <h2 className="mb-5 text-lg font-semibold text-white">Module capabilities</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {moduleInfo.features.map((feature) => (
              <div
                key={feature}
                className="flex items-center gap-3 rounded-xl border border-white/[.07] bg-white/[.02] p-4 text-sm text-slate-300"
              >
                <Sparkles size={17} className="shrink-0 text-blue-400" /> {feature}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {moduleInfo.links.map((link) => (
            <Link key={link.href} href={link.href} className="primary-btn">
              {link.label}
            </Link>
          ))}
          <Link href="/maps" className="primary-btn inline-flex items-center gap-2">
            <Map size={16} /> Open Weather Map
          </Link>
        </div>
        <p className="mt-8 text-center text-xs text-slate-600">
          WeatherWise 360 · Developed by Mobeen Ul Islam
        </p>
      </div>
    </main>
  );
}
