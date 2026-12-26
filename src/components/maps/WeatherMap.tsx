"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
import {
  FALLBACK_LOCATION,
  LocationSource,
  buildActiveLocation,
  getInitialPageLocation,
  reverseGeocodeCoordinates,
  saveActiveLocation,
  searchCities,
} from "@/lib/location";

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
    const timer = window.setTimeout(() => map.invalidateSize(), 300);
    return () => window.clearTimeout(timer);
  }, [map, position]);

  return null;
}

export default function WeatherMap() {
  const [position, setPosition] = useState<[number, number]>([
    FALLBACK_LOCATION.latitude,
    FALLBACK_LOCATION.longitude,
  ]);
  const [city, setCity] = useState(FALLBACK_LOCATION.fullLabel);
  const [search, setSearch] = useState("");
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const loadWeather = useCallback(
    async (
      lat: number,
      lon: number,
      placeMeta?: {
        city: string;
        region?: string;
        country?: string;
        source: LocationSource;
        persist?: boolean;
      }
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError("");

      try {
        let resolvedCity = placeMeta?.city || "";
        let resolvedRegion = placeMeta?.region || "";
        let resolvedCountry = placeMeta?.country || "";

        if (!resolvedCity) {
          try {
            const geo = await reverseGeocodeCoordinates(lat, lon, controller.signal);
            resolvedCity = geo.city;
            resolvedRegion = geo.region;
            resolvedCountry = geo.country;
          } catch {
            resolvedCity = `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
          }
        }

        const params = new URLSearchParams({
          latitude: String(lat),
          longitude: String(lon),
          current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
          timezone: "auto",
        });

        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Weather service unavailable");

        const result = await response.json();
        const current = result.current;
        if (!current) throw new Error("Weather data unavailable");
        if (controller.signal.aborted) return;

        const fullName = [resolvedCity, resolvedRegion, resolvedCountry]
          .filter(Boolean)
          .join(", ");

        setWeather({
          temperature: current.temperature_2m,
          humidity: current.relative_humidity_2m,
          wind: current.wind_speed_10m,
          code: current.weather_code,
          name: fullName,
        });

        setPosition([lat, lon]);
        setCity(fullName);

        if (placeMeta?.persist && resolvedCity && !resolvedCity.includes("°")) {
          saveActiveLocation(
            buildActiveLocation({
              city: resolvedCity,
              region: resolvedRegion,
              country: resolvedCountry,
              latitude: lat,
              longitude: lon,
              timezone: result.timezone || "UTC",
              source: placeMeta.source,
            })
          );
        }
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Unable to load weather");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    []
  );

  async function searchCity() {
    if (!search.trim()) return;

    setLoading(true);
    setError("");

    try {
      const results = await searchCities(search, 1);
      const location = results[0];
      if (!location) throw new Error("City not found");

      await loadWeather(location.latitude, location.longitude, {
        city: location.name,
        region: location.region,
        country: location.country,
        source: "selected",
        persist: true,
      });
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
        try {
          const { latitude, longitude } = result.coords;
          const place = await reverseGeocodeCoordinates(latitude, longitude);
          await loadWeather(latitude, longitude, {
            city: place.city,
            region: place.region,
            country: place.country,
            source: "gps",
            persist: true,
          });
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not resolve city name for your GPS location."
          );
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setError("Location permission denied or GPS unavailable.");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const initial = getInitialPageLocation();
      void loadWeather(initial.latitude, initial.longitude, {
        city: initial.city,
        region: initial.region,
        country: initial.country,
        source: initial.source,
        persist: false,
      });
    });
    return () => {
      window.cancelAnimationFrame(raf);
      abortRef.current?.abort();
    };
  }, [loadWeather]);

  return (
    <div className="space-y-4">
      <section className="panel p-4">
        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void searchCity()}
            placeholder="Search any city worldwide..."
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none"
          />

          <button
            type="button"
            onClick={() => void searchCity()}
            disabled={loading}
            className="primary-btn inline-flex items-center gap-2"
          >
            <Search size={16} /> Search
          </button>

          <button
            type="button"
            onClick={locateMe}
            disabled={gpsLoading}
            className="rounded-xl border border-white/10 px-4 py-3 text-slate-300 hover:bg-white/10"
            title="Use my current location"
            aria-label="Use my current GPS location"
          >
            <LocateFixed size={18} />
          </button>

          <button
            type="button"
            onClick={() =>
              void loadWeather(position[0], position[1], {
                city,
                source: "selected",
                persist: false,
              })
            }
            disabled={loading}
            className="rounded-xl border border-white/10 px-4 py-3 text-slate-300 hover:bg-white/10"
            title="Refresh weather"
            aria-label="Refresh weather"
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
            <MapClick onSelect={(lat, lon) => void loadWeather(lat, lon)} />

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
        OpenStreetMap base map. Search cities, select any map location, use GPS, and view live local
        weather. Weather overlay layers require an OpenWeather API key.
      </p>
    </div>
  );
}
