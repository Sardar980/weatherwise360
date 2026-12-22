"use client";

import { useEffect, useState } from "react";
import {
  MapContainer, TileLayer, Marker, Popup, useMapEvents
} from "react-leaflet";
import L from "leaflet";
import { Search, MapPin, Thermometer, Wind, Droplets, LoaderCircle } from "lucide-react";

type PlaceWeather = {
  name: string;
  country: string;
  lat: number;
  lon: number;
  temperature: number;
  feelsLike: number;
  wind: number;
  humidity: number;
  code: number;
};

const markerIcon = L.divIcon({
  className: "",
  html: `<div style="width:22px;height:22px;border:3px solid white;border-radius:50%;background:#6384ff;box-shadow:0 0 0 7px #6384ff44"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11]
});

async function getWeather(lat: number, lon: number, name: string, country = ""): Promise<PlaceWeather> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code",
    timezone: "auto"
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) throw new Error("Weather data could not be loaded.");
  const result = await response.json();
  return {
    name, country, lat, lon,
    temperature: result.current.temperature_2m,
    feelsLike: result.current.apparent_temperature,
    wind: result.current.wind_speed_10m,
    humidity: result.current.relative_humidity_2m,
    code: result.current.weather_code
  };
}

function MapClickHandler({ onSelect }: { onSelect: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(event) {
      onSelect(event.latlng.lat, event.latlng.lng);
    }
  });
  return null;
}

export default function WeatherMap() {
  const [place, setPlace] = useState<PlaceWeather | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function selectCoordinates(lat: number, lon: number, name = "Selected location", country = "") {
    setLoading(true);
    setError("");
    try {
      const result = await getWeather(lat, lon, name, country);
      setPlace(result);
    } catch {
      setError("Weather data is temporarily unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    selectCoordinates(33.6844, 73.0479, "Islamabad", "Pakistan");
  }, []);

  async function searchPlace(event: React.FormEvent) {
    event.preventDefault();
    if (!search.trim()) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(search)}&count=1&language=en&format=json`
      );
      const result = await response.json();
      const location = result.results?.[0];
      if (!location) {
        setError("City not found. Try another city name.");
        setLoading(false);
        return;
      }
      await selectCoordinates(
        location.latitude, location.longitude,
        location.name, location.country || ""
      );
      setSearch("");
    } catch {
      setError("Could not search this location.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={searchPlace} className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"/>
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search any city or country..."
            className="search-box w-full rounded-xl py-3.5 pl-11 pr-4 text-sm"
          />
        </div>
        <button className="primary-btn" type="submit">Find location</button>
      </form>

      {error && <div className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}

      <div className="panel overflow-hidden p-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <MapPin size={17} className="text-blue-400"/> Interactive world map
          </div>
          <span className="text-xs text-slate-500">Click anywhere to explore weather</span>
        </div>
        <div className="h-[420px] overflow-hidden rounded-2xl sm:h-[550px]">
          <MapContainer
            center={[33.6844, 73.0479]}
            zoom={3}
            scrollWheelZoom
            worldCopyJump
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickHandler onSelect={(lat, lon) => selectCoordinates(lat, lon)}/>
            {place && (
              <Marker position={[place.lat, place.lon]} icon={markerIcon}>
                <Popup>
                  <strong>{place.name}{place.country ? `, ${place.country}` : ""}</strong>
                  <br/>
                  Temperature: {Math.round(place.temperature)}°C
                  <br/>
                  Humidity: {place.humidity}%
                  <br/>
                  Wind: {Math.round(place.wind)} km/h
                </Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-[11px] text-slate-500">
          <span>Map tiles © OpenStreetMap contributors</span>
          <span>Weather data © Open-Meteo</span>
        </div>
      </div>

      <div className="panel min-h-[150px] p-5">
        {loading ? (
          <div className="flex items-center gap-3 py-5 text-sm text-slate-400">
            <LoaderCircle className="animate-spin text-blue-400" size={20}/>
            Loading location weather...
          </div>
        ) : place ? (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500"><MapPin size={14}/> Selected location</div>
                <h3 className="mt-1 text-xl font-semibold text-white">{place.name}{place.country ? `, ${place.country}` : ""}</h3>
                <p className="mt-1 text-xs text-slate-500">{place.lat.toFixed(4)}°, {place.lon.toFixed(4)}°</p>
              </div>
              <div className="text-4xl font-light text-white">{Math.round(place.temperature)}°C</div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-white/[.035] p-3"><Thermometer size={17} className="mb-2 text-blue-300"/><div className="text-xs text-slate-500">Feels like</div><div className="mt-1 font-semibold">{Math.round(place.feelsLike)}°C</div></div>
              <div className="rounded-xl bg-white/[.035] p-3"><Droplets size={17} className="mb-2 text-blue-300"/><div className="text-xs text-slate-500">Humidity</div><div className="mt-1 font-semibold">{place.humidity}%</div></div>
              <div className="rounded-xl bg-white/[.035] p-3"><Wind size={17} className="mb-2 text-blue-300"/><div className="text-xs text-slate-500">Wind</div><div className="mt-1 font-semibold">{Math.round(place.wind)} km/h</div></div>
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-400">Search for a city or click the map to load its weather.</p>
        )}
      </div>
    </div>
  );
}
