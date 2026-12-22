"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  LayersControl,
  useMapEvents,
  useMap,
  CircleMarker,
  Popup,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { RefreshCw, MapPin, Search, LocateFixed } from "lucide-react";

type WeatherInfo = {
  temperature: number;
  wind: number;
  humidity: number;
  code: number;
  name: string;
};

const API_KEY = process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY || "";

function MapClick({ onSelect }: { onSelect: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function MapController({ position }: { position: [number, number] }) {
  const map = useMap();

  useEffect(() => {
    map.flyTo(position, Math.max(map.getZoom(), 6), { duration: 1 });
    const timer = setTimeout(() => map.invalidateSize(), 300);
    return () => clearTimeout(timer);
  }, [map, position]);

  return null;
}

export default function WeatherMap() {
  const [position, setPosition] = useState<[number, number]>([33.6844, 73.0479]);
  const [city, setCity] = useState("Islamabad, Pakistan");
  const [search, setSearch] = useState("");
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);

  async function loadWeather(lat: number, lon: number, name = "Selected location") {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lon),
        current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
        timezone: "auto",
      });

      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
      if (!response.ok) throw new Error("Weather service unavailable");

      const result = await response.json();
      const current = result.current;
      if (!current) throw new Error("Weather data unavailable");

      setWeather({
        temperature: current.temperature_2m,
        humidity: current.relative_humidity_2m,
        wind: current.wind_speed_10m,
        code: current.weather_code,
        name,
      });

      setPosition([lat, lon]);
      setCity(name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load weather");
    } finally {
      setLoading(false);
    }
  }

  async function searchCity() {
    if (!search.trim()) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(search)}&count=1&language=en&format=json`
      );

      if (!response.ok) throw new Error("Location search unavailable");

      const result = await response.json();
      const location = result.results?.[0];

      if (!location) throw new Error("City not found");

      await loadWeather(
        location.latitude,
        location.longitude,
        `${location.name}${location.country ? ", " + location.country : ""}`
      );
      setSearch("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
      setLoading(false);
    }
  }

  function locateMe() {
    if (!navigator.geolocation) {
      setError("GPS is not supported by this browser.");
      return;
    }

    setGpsLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      async (result) => {
        await loadWeather(
          result.coords.latitude,
          result.coords.longitude,
          "My current location"
        );
        setGpsLoading(false);
      },
      () => {
        setError("Location permission denied or GPS unavailable.");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  useEffect(() => {
    loadWeather(33.6844, 73.0479, "Islamabad, Pakistan");
  }, []);

  return (
    <div className="space-y-4">
      <section className="panel p-4">
        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && searchCity()}
            placeholder="Search any city worldwide..."
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none"
          />

          <button onClick={searchCity} disabled={loading} className="primary-btn inline-flex items-center gap-2">
            <Search size={16} /> Search
          </button>

          <button
            onClick={locateMe}
            disabled={gpsLoading}
            className="rounded-xl border border-white/10 px-4 py-3 text-slate-300 hover:bg-white/10"
            title="Use my current location"
          >
            <LocateFixed size={18} />
          </button>

          <button
            onClick={() => loadWeather(position[0], position[1], city)}
            disabled={loading}
            className="rounded-xl border border-white/10 px-4 py-3 text-slate-300 hover:bg-white/10"
            title="Refresh weather"
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </section>

      {weather && (
        <section className="panel flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="flex items-center gap-2 text-sm text-slate-400">
              <MapPin size={15} /> {weather.name}
            </p>
            <p className="mt-2 text-3xl font-bold text-white">
              {weather.temperature.toFixed(1)}°C
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-slate-300">
            <span>Humidity: {weather.humidity}%</span>
            <span>Wind: {weather.wind} km/h</span>
          </div>
        </section>
      )}

      {loading && <p className="text-center text-sm text-slate-400">Loading weather...</p>}
      {gpsLoading && <p className="text-center text-sm text-slate-400">Finding your location...</p>}
      {error && <p className="text-sm text-amber-300">{error}</p>}

      <section className="panel overflow-hidden p-2">
        <div className="h-[560px] w-full overflow-hidden rounded-xl">
          <MapContainer
            center={position}
            zoom={5}
            scrollWheelZoom
            style={{ height: "100%", width: "100%" }}
          >
            <MapController position={position} />
            <MapClick onSelect={(lat, lon) => loadWeather(lat, lon)} />

            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <CircleMarker
              center={position}
              radius={9}
              pathOptions={{ color: "#38bdf8", fillColor: "#0ea5e9", fillOpacity: 0.8 }}
            >
              <Popup>{weather?.name || city}</Popup>
            </CircleMarker>

            {API_KEY && (
              <LayersControl position="topright">
                <LayersControl.Overlay checked name="Temperature">
                  <TileLayer
                    attribution="Weather layers © OpenWeather"
                    url={`https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=${API_KEY}`}
                  />
                </LayersControl.Overlay>
                <LayersControl.Overlay name="Clouds">
                  <TileLayer
                    attribution="Weather layers © OpenWeather"
                    url={`https://tile.openweathermap.org/map/clouds_new/{z}/{x}/{y}.png?appid=${API_KEY}`}
                  />
                </LayersControl.Overlay>
                <LayersControl.Overlay name="Wind">
                  <TileLayer
                    attribution="Weather layers © OpenWeather"
                    url={`https://tile.openweathermap.org/map/wind_new/{z}/{x}/{y}.png?appid=${API_KEY}`}
                  />
                </LayersControl.Overlay>
                <LayersControl.Overlay name="Rain">
                  <TileLayer
                    attribution="Weather layers © OpenWeather"
                    url={`https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${API_KEY}`}
                  />
                </LayersControl.Overlay>
              </LayersControl>
            )}
          </MapContainer>
        </div>
      </section>

      <p className="text-xs leading-5 text-slate-500">
        OpenStreetMap base map. Search cities, select any map location, use GPS,
        and view live local weather. Weather overlay layers require an OpenWeather API key.
      </p>
    </div>
  );
}
