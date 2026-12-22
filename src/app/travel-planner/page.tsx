"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plane, Search, MapPin, Thermometer, Wind, Droplets, CalendarDays } from "lucide-react";

type WeatherDay = {
  time: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_probability_max: number[];
  wind_speed_10m_max: number[];
  weather_code: number[];
};

export default function TravelPlannerPage() {
  const [city, setCity] = useState("");
  const [destination, setDestination] = useState("");
  const [weather, setWeather] = useState<WeatherDay | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function searchWeather(e: React.FormEvent) {
    e.preventDefault();
    if (!city.trim()) return;

    setLoading(true);
    setError("");
    setWeather(null);

    try {
      const geo = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      );

      if (!geo.ok) throw new Error("Location service unavailable");

      const location = (await geo.json()).results?.[0];
      if (!location) throw new Error("Destination not found. Try another city.");

      setDestination(`${location.name}, ${location.country}`);

      const params = new URLSearchParams({
        latitude: String(location.latitude),
        longitude: String(location.longitude),
        daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,weather_code",
        forecast_days: "16",
        timezone: "auto",
      });

      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
      if (!response.ok) throw new Error("Weather forecast unavailable");

      const result = await response.json();
      if (!result.daily?.time) throw new Error("No forecast data available");

      setWeather(result.daily);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load destination weather");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="weather-shell min-h-screen p-5 sm:p-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
          <ArrowLeft size={17} /> Back to Dashboard
        </Link>

        <section className="panel mb-6 p-6 sm:p-8">
          <div className="mb-4 flex items-center gap-3 text-sky-300">
            <Plane size={30} />
            <span className="text-sm font-semibold tracking-wider">SMART TRAVEL WEATHER</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Travel Weather Planner</h1>
          <p className="mt-2 text-sm text-slate-400">
            Check weather conditions before travelling to your destination.
          </p>

          <form onSubmit={searchWeather} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter destination city, e.g. Istanbul"
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none focus:border-sky-400"
            />
            <button disabled={loading} className="primary-btn inline-flex items-center justify-center gap-2 disabled:opacity-50">
              <Search size={17} /> {loading ? "Searching..." : "Check destination"}
            </button>
          </form>
        </section>

        {error && <p className="py-6 text-center text-amber-300">{error}</p>}
        {loading && <p className="py-8 text-center text-slate-400">Loading destination forecast...</p>}

        {weather && (
          <>
            <section className="panel mb-6 p-6">
              <div className="flex items-center gap-3">
                <MapPin className="text-sky-300" />
                <div>
                  <p className="text-xs text-slate-400">Selected destination</p>
                  <h2 className="text-xl font-bold text-white">{destination}</h2>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-400">
                Daily forecast for the next 16 days. Forecasts are estimates and may change.
              </p>
            </section>

            <div className="weather-grid">
              {weather.time.map((date, index) => (
                <article key={date} className="metric-card">
                  <div className="mb-4 flex items-center gap-2 text-sky-300">
                    <CalendarDays size={17} />
                    <span className="text-sm font-semibold">
                      {new Date(date + "T12:00:00").toLocaleDateString("en-US", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Thermometer size={18} className="text-orange-300" />
                    <p className="text-xl font-bold text-white">
                      {Math.round(weather.temperature_2m_max[index])}° / {Math.round(weather.temperature_2m_min[index])}°
                    </p>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-sm text-slate-300">
                    <Droplets size={16} className="text-blue-300" />
                    Rain chance: {weather.precipitation_probability_max[index]}%
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-sm text-slate-300">
                    <Wind size={16} className="text-cyan-300" />
                    Wind: {Math.round(weather.wind_speed_10m_max[index])} km/h
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <p className="mt-6 text-xs leading-6 text-slate-500">
          Weather data by Open-Meteo. This planner provides forecast information, not guaranteed travel conditions.
        </p>
      </div>
    </main>
  );
}
