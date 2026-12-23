"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Globe from "react-globe.gl";
import { Search, MapPin, LoaderCircle, Thermometer, Droplets, Wind, Globe2 } from "lucide-react";

type City = { name: string; country: string; lat: number; lng: number };
type CountryFeature = { properties?: Record<string, any>; geometry?: { type: string; coordinates: any }; [key: string]: any };
type Weather = {
  temperature: number;
  feelsLike: number;
  humidity: number;
  wind: number;
  code: number;
};

const cities: City[] = [
  { name: "Islamabad", country: "Pakistan", lat: 33.6844, lng: 73.0479 },
  { name: "Karachi", country: "Pakistan", lat: 24.8607, lng: 67.0011 },
  { name: "Lahore", country: "Pakistan", lat: 31.5204, lng: 74.3587 },
  { name: "Dubai", country: "UAE", lat: 25.2048, lng: 55.2708 },
  { name: "Istanbul", country: "Turkey", lat: 41.0082, lng: 28.9784 },
  { name: "London", country: "UK", lat: 51.5072, lng: -0.1276 },
  { name: "Paris", country: "France", lat: 48.8566, lng: 2.3522 },
  { name: "New York", country: "USA", lat: 40.7128, lng: -74.006 },
  { name: "Tokyo", country: "Japan", lat: 35.6762, lng: 139.6503 },
  { name: "Singapore", country: "Singapore", lat: 1.3521, lng: 103.8198 },
  { name: "Sydney", country: "Australia", lat: -33.8688, lng: 151.2093 },
  { name: "Cairo", country: "Egypt", lat: 30.0444, lng: 31.2357 },
  { name: "Moscow", country: "Russia", lat: 55.7558, lng: 37.6173 },
  { name: "Toronto", country: "Canada", lat: 43.6532, lng: -79.3832 },
];

export default function GlobeWeather() {
  const [selected, setSelected] = useState<City>(cities[0]);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [size, setSize] = useState({ width: 850, height: 560 });
  const [countries, setCountries] = useState<CountryFeature[]>([]);
  const [countriesLoading, setCountriesLoading] = useState(true);
  const [countryQuery, setCountryQuery] = useState("");

  const countryName = (feature: CountryFeature) =>
    String(feature.properties?.ADMIN || feature.properties?.name || feature.properties?.NAME || "Unknown country");

  const countryCenter = (feature: CountryFeature) => {
    const geometry = feature.geometry;
    if (!geometry) return { lat: 0, lng: 0 };
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] :
      geometry.type === "MultiPolygon" ? geometry.coordinates : [];
    const ring = polygons.map((polygon: any[]) => polygon[0] || [])
      .sort((a: any[], b: any[]) => b.length - a.length)[0] || [];
    if (!ring.length) return { lat: 0, lng: 0 };
    const sum = ring.reduce((acc: {lat:number;lng:number}, point: number[]) => ({
      lat: acc.lat + point[1], lng: acc.lng + point[0]
    }), {lat:0,lng:0});
    return { lat: sum.lat / ring.length, lng: sum.lng / ring.length };
  };

  const countryLabels = useMemo(
    () => countries.map(feature => ({ ...countryCenter(feature), name: countryName(feature) })),
    [countries]
  );

  useEffect(() => {
    let active = true;
    fetch("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson")
      .then(response => {
        if (!response.ok) throw new Error("Country map unavailable");
        return response.json();
      })
      .then(data => { if (active) setCountries(data.features || []); })
      .catch(() => { if (active) setError("Country borders could not load. Refresh the page."); })
      .finally(() => { if (active) setCountriesLoading(false); });
    return () => { active = false; };
  }, []);


  useEffect(() => {
    const resize = () => setSize({
      width: Math.max(300, Math.min(window.innerWidth - 48, 1050)),
      height: window.innerWidth < 640 ? 390 : 560,
    });
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const loadWeather = useCallback(async (city: City) => {
    setSelected(city);
    setLoading(true);
    setError("");
    setWeather(null);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("Weather service unavailable.");
      const data = await response.json();
      setWeather({
        temperature: data.current.temperature_2m,
        feelsLike: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        wind: data.current.wind_speed_10m,
        code: data.current.weather_code,
      });
    } catch {
      setError("Could not load weather. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadWeather(cities[0]); }, [loadWeather]);

  async function searchCity(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setError("");
    try {
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
      const data = await response.json();
      if (!data.results?.length) {
        setError("City not found. Try another name.");
        return;
      }
      const result = data.results[0];
      const city = {
        name: result.name,
        country: result.country || "",
        lat: result.latitude,
        lng: result.longitude,
      };
      await loadWeather(city);
      setQuery("");
    } catch {
      setError("Search failed. Please try again.");
    } finally {
      setSearching(false);
    }
  }

  async function selectGlobeLocation(point: { lat: number; lng: number }) {
    const lat = point.lat;
    const lng = point.lng;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lng}&language=en&format=json`);
      const data = await response.json();
      const place = data.results?.[0];
      const city = {
        name: place?.name || `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
        country: place?.country || "Selected location",
        lat,
        lng,
      };
      await loadWeather(city);
    } catch {
      await loadWeather({
        name: `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
        country: "Selected location",
        lat,
        lng,
      });
    }
  }

  const filteredCountries = countryLabels
    .filter(item => item.name.toLowerCase().includes(countryQuery.toLowerCase()))
    .slice(0, 15);

  const chooseCountry = (item: {name: string; lat: number; lng: number}) => {
    loadWeather({
      name: item.name,
      country: item.name,
      lat: item.lat,
      lng: item.lng
    });
  };

  const markers = cities.map(city => ({
    ...city,
    size: city.name === selected.name ? 0.65 : 0.35,
  }));

  return (
    <div className="min-h-screen bg-[#070d19] px-3 py-5 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.22em] text-cyan-300">
              <Globe2 size={16}/> WeatherWise 360
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">3D Weather Globe</h1>
            <p className="mt-2 text-sm text-slate-400">Explore the planet and discover weather around the world.</p>
          </div>
          <div className="flex gap-2">
            <a href="/" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/10">Overview</a>
            <a href="/maps" className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/10">2D Weather Map</a>
          </div>
        </div>

        <form onSubmit={searchCity} className="mb-5 flex max-w-xl gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[.06] px-3">
            <Search size={18} className="text-slate-400"/>
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search any city in the world..." className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-slate-500"/>
          </div>
          <button disabled={searching} className="rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50">
            {searching ? "Searching..." : "Search"}
          </button>
        </form>

        <div className="grid gap-5 xl:grid-cols-[1fr_310px]">
          <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#0b1424]">
            <div className="flex items-center justify-between border-b border-white/[.07] px-4 py-3">
              <span className="text-sm font-medium text-slate-300">Interactive Earth · {countries.length || "—"} countries</span>
              <span className="text-xs text-cyan-300">Drag to rotate · Scroll to zoom · Click any country</span>
            </div>
            <div className="relative flex justify-center overflow-hidden">
              {countriesLoading && <div className="absolute z-10 mt-4 rounded-lg bg-slate-950/80 px-3 py-2 text-xs text-cyan-200">Loading country borders and names…</div>}
              <Globe
                width={size.width}
                height={size.height}
                backgroundColor="rgba(0,0,0,0)"
                globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
                bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
                backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
                showAtmosphere
                atmosphereColor="#55b9ff"
                atmosphereAltitude={0.18}

                polygonsData={countries}
                polygonCapColor={(feature: object) =>
                  countryName(feature as CountryFeature) === selected.country
                    ? "rgba(34,211,238,0.30)" : "rgba(34,211,238,0.09)"}
                polygonSideColor={() => "rgba(20,184,166,0.08)"}
                polygonStrokeColor={() => "rgba(148,220,255,0.8)"}
                polygonAltitude={(feature: object) =>
                  countryName(feature as CountryFeature) === selected.country ? 0.012 : 0.004}
                polygonLabel={(feature: object) =>
                  `<div style="padding:7px 10px;border-radius:8px;background:#071426;color:white;border:1px solid #22d3ee;font-weight:600">${countryName(feature as CountryFeature)}</div>`}
                onPolygonClick={(feature: object) => {
                  const country = countryName(feature as CountryFeature);
                  const center = countryCenter(feature as CountryFeature);
                  loadWeather({ name: country, country, lat: center.lat, lng: center.lng });
                }}
                labelsData={countryLabels}
                labelLat="lat"
                labelLng="lng"
                labelText="name"
                labelSize={(label: object) =>
                  (label as {name:string}).name === selected.country ? 1.15 : 0.62}
                labelDotRadius={0.12}
                labelColor={() => "rgba(255,255,255,0.95)"}
                labelResolution={2}
                labelAltitude={0.012}
                onLabelClick={(label: object) => {
                  const item = label as {name:string;lat:number;lng:number};
                  loadWeather({name:item.name,country:item.name,lat:item.lat,lng:item.lng});
                }}
                pointsData={markers}
                pointLat="lat"
                pointLng="lng"
                pointColor={(point: object) => (point as City).name === selected.name ? "#facc15" : "#22d3ee"}
                pointAltitude={0.025}
                pointRadius={0.42}
                pointLabel={(point: object) => {
                  const city = point as City;
                  return `${city.name}, ${city.country}`;
                }}
                onPointClick={(point: object) => loadWeather(point as City)}
                onGlobeClick={(point: { lat: number; lng: number }) => selectGlobeLocation(point)}
                enablePointerInteraction
                animateIn
              />
            </div>
          </section>

          <aside className="rounded-3xl border border-white/10 bg-gradient-to-b from-[#14243a] to-[#0b1424] p-5">
            <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-cyan-300">
              <MapPin size={17}/> Selected location
            </div>
            <h2 className="text-2xl font-bold">{selected.name}</h2>
            <p className="mt-1 text-sm text-slate-400">{selected.country}</p>
            <p className="mt-2 text-xs text-slate-500">{selected.lat.toFixed(2)}°, {selected.lng.toFixed(2)}°</p>
            <div className="my-5 h-px bg-white/10"/>
            {loading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-400"><LoaderCircle className="animate-spin" size={18}/> Loading live weather...</div>
            ) : weather ? (
              <>
                <div className="mb-5">
                  <div className="text-5xl font-bold tracking-tight">{Math.round(weather.temperature)}°C</div>
                  <div className="mt-2 text-sm text-slate-400">Feels like {Math.round(weather.feelsLike)}°C</div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl bg-white/[.05] p-3">
                    <span className="flex items-center gap-2 text-sm text-slate-400"><Droplets size={17}/> Humidity</span>
                    <strong>{weather.humidity}%</strong>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/[.05] p-3">
                    <span className="flex items-center gap-2 text-sm text-slate-400"><Wind size={17}/> Wind</span>
                    <strong>{weather.wind} km/h</strong>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/[.05] p-3">
                    <span className="flex items-center gap-2 text-sm text-slate-400"><Thermometer size={17}/> Weather code</span>
                    <strong>{weather.code}</strong>
                  </div>
                </div>
              </>
            ) : <p className="py-6 text-sm text-slate-400">Select a city or click anywhere on the globe to load its weather.</p>}
            {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}
            <div className="my-5 h-px bg-white/10"/>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Popular cities</p>
            <div className="flex flex-wrap gap-2">
              {cities.slice(0, 8).map(city => (
                <button key={city.name} onClick={() => loadWeather(city)} className={`rounded-lg border px-2.5 py-2 text-xs ${selected.name === city.name ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-200" : "border-white/10 text-slate-400 hover:bg-white/10"}`}>
                  {city.name}
                </button>
              ))}
            </div>
            <div className="my-5 h-px bg-white/10"/>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Select Any Country
            </p>
            <input
              value={countryQuery}
              onChange={e => setCountryQuery(e.target.value)}
              placeholder="Search Pakistan, India, Turkey..."
              className="mb-3 w-full rounded-xl border border-white/10 bg-white/[.06] px-3 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
            />
            <div className="grid grid-cols-2 gap-2">
              {filteredCountries.map(item => (
                <button
                  key={item.name}
                  onClick={() => chooseCountry(item)}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                    selected.country === item.name
                      ? "border-cyan-400 bg-cyan-400/20 text-cyan-200"
                      : "border-white/10 bg-white/[.04] text-slate-300 hover:border-cyan-400/60 hover:bg-cyan-400/10"
                  }`}
                >
                  <span className="mr-1 text-cyan-400">●</span>
                  {item.name}
                </button>
              ))}
            </div>
          </aside>
        </div>
        <p className="mt-4 text-center text-xs text-slate-600">Tap a country or its name to explore · Weather data: Open-Meteo · Country boundaries: Natural Earth</p>
      </div>
    </div>
  );
}
