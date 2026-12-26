"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Cloud, Sun, CloudSun, CloudRain, CloudSnow, CloudLightning,
  Wind, Droplets, Gauge, Eye, Sunrise, Sunset, Search,
  MapPin, Navigation, Thermometer, Compass, Activity,
  CalendarDays, LayoutDashboard, Map, Globe2, Sparkles, Settings, Plane,
  Bell, Menu, RefreshCw, CloudFog, Umbrella, Moon,
  ArrowUpRight, LoaderCircle, Mic
} from "lucide-react";
import DailyWisdom from "@/components/DailyWisdom";
import PrayerTimesWidget from "@/components/PrayerTimesWidget";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";

type WeatherData = {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    surface_pressure: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    relative_humidity_2m: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
    precipitation_probability_max: number[];
  };
};

function weatherInfo(code: number, isDay = 1) {
  if (code === 0) return { label: "Clear sky", icon: isDay ? Sun : Moon };
  if (code <= 2) return { label: "Partly cloudy", icon: CloudSun };
  if (code === 3) return { label: "Overcast", icon: Cloud };
  if (code <= 48) return { label: "Foggy", icon: CloudFog };
  if (code <= 57) return { label: "Drizzle", icon: CloudRain };
  if (code <= 67) return { label: "Rain", icon: CloudRain };
  if (code <= 77) return { label: "Snow", icon: CloudSnow };
  if (code <= 82) return { label: "Rain showers", icon: CloudRain };
  if (code <= 86) return { label: "Snow showers", icon: CloudSnow };
  return { label: "Thunderstorm", icon: CloudLightning };
}

function dayName(date: string, index: number) {
  if (index === 0) return "Today";
  return new Date(date + "T12:00:00Z").toLocaleDateString("en", {
    weekday: "long", timeZone: "UTC"
  });
}
function hourLabel(date: string) {
  return date.includes("T") ? date.slice(11, 16) : date;
}
function compass(deg: number) {
  return ["N","NE","E","SE","S","SW","W","NW"][Math.round(deg / 45) % 8];
}

export default function Home() {
  const [supabase] = useState(() => createClient());
  const [authUser, setAuthUser] = useState<{ email: string; name: string } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [data, setData] = useState<WeatherData | null>(null);

  // Share live weather with the global wallpaper manager.
  useEffect(() => {
    if (!data?.current || typeof window === "undefined") return;
    const snapshot = {
      weather_code: data.current.weather_code,
      is_day: data.current.is_day,
      precipitation: data.current.precipitation,
      wind_speed_10m: data.current.wind_speed_10m
    };
    try { localStorage.setItem("ww360-current-weather", JSON.stringify(snapshot)); } catch {}
    window.dispatchEvent(new CustomEvent("ww360-weather-update", { detail: snapshot }));
  }, [data]);

  const [city, setCity] = useState("Havelian");
  const [autoLocationEnabled, setAutoLocationEnabled] = useState(true);
  const [query, setQuery] = useState("");
  const [citySuggestions, setCitySuggestions] = useState<any[]>([]);
  const [searchingCities, setSearchingCities] = useState(false);
  const [savedCities, setSavedCities] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [updated, setUpdated] = useState("");
  const [todayLabel, setTodayLabel] = useState("");
  const [liveTime, setLiveTime] = useState("");
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const zone = data?.timezone || undefined;
      setLiveTime(new Intl.DateTimeFormat("en-US", {
        hour: "2-digit", minute: "2-digit", second: "2-digit",
        timeZone: zone
      }).format(now));
      setTodayLabel(new Intl.DateTimeFormat("en-US", {
        weekday: "long", year: "numeric", month: "long", day: "numeric",
        timeZone: zone
      }).format(now));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [data?.timezone]);


  const loadWeather = useCallback(async (place: string) => {
    setLoading(true);
    setError("");
    try {
      const geoResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1&language=en&format=json`
      );
      if (!geoResponse.ok) throw new Error("Location search failed.");
      const geo = await geoResponse.json();
      const location = geo.results?.[0];
      if (!location) throw new Error("City not found. Please try another city.");

      const params = new URLSearchParams({
        latitude: String(location.latitude),
        longitude: String(location.longitude),
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure",
        hourly: "temperature_2m,precipitation_probability,relative_humidity_2m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
        forecast_days: "16",
        timezone: "auto"
      });
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
      if (!response.ok) throw new Error("Weather service is temporarily unavailable.");
      const weather = await response.json();
      setData({
        city: location.name,
        country: location.country || "",
        latitude: location.latitude,
        longitude: location.longitude,
        timezone: weather.timezone,
        current: weather.current,
        hourly: weather.hourly,
        daily: weather.daily
      });
      const fullCityName = [location.name, location.admin1].filter(Boolean).join(", ");
      setCity(fullCityName);
      try { localStorage.setItem("ww360-last-city", fullCityName); } catch {}
      setUpdated(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load weather.");
    } finally {
      setLoading(false);
    }
  }, []);




  const loadWeatherByCoordinates = useCallback(async (
    latitude: number, longitude: number, cityName: string, countryName: string
  ) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure",
        hourly: "temperature_2m,precipitation_probability,relative_humidity_2m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
        forecast_days: "16",
        timezone: "auto"
      });
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
      if (!response.ok) throw new Error("Weather service is temporarily unavailable.");
      const weather = await response.json();

      setData({
        city: cityName || "Your location",
        country: countryName || "",
        latitude,
        longitude,
        timezone: weather.timezone,
        current: weather.current,
        hourly: weather.hourly,
        daily: weather.daily
      });
      setCity(cityName || "Havelian");
      if (cityName && cityName !== "Your location" && cityName !== "Nearby area") {
        try { localStorage.setItem("ww360-last-city", cityName); } catch {}
      }
      setUpdated(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load weather for your location.");
    } finally {
      setLoading(false);
    }
  }, []);


  useEffect(() => {
    try {
      const stored = localStorage.getItem("ww360-saved-cities");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setSavedCities(parsed);
      }
    } catch {
      setSavedCities([]);
    }
  }, []);

  useEffect(() => {
    const term = query.trim();
    if (!term) {
      setCitySuggestions([]);
      setSearchingCities(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearchingCities(true);
      try {
        const response = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(term)}&count=10&language=en&format=json`
        );
        if (!response.ok) throw new Error("City search unavailable");
        const result = await response.json();
        if (!cancelled) {
          const seen = new Set<string>();
          const clean = (result.results || []).filter((place: any) => {
            if (!place?.name || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) return false;
            const key = `${place.name}|${place.admin1 || ""}|${place.country || ""}`.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          }).sort((a: any, b: any) =>
            `${a.name}, ${a.admin1 || ""}, ${a.country || ""}`.localeCompare(
              `${b.name}, ${b.admin1 || ""}, ${b.country || ""}`
            )
          );
          setCitySuggestions(clean);
        }
      } catch {
        if (!cancelled) setCitySuggestions([]);
      } finally {
        if (!cancelled) setSearchingCities(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const saveCity = (name: string) => {
    setSavedCities(previous => {
      const next = [name, ...previous.filter(item => item.toLowerCase() !== name.toLowerCase())].slice(0, 12);
      try { localStorage.setItem("ww360-saved-cities", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const removeSavedCity = (name: string) => {
    setSavedCities(previous => {
      const next = previous.filter(item => item !== name);
      try { localStorage.setItem("ww360-saved-cities", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const selectCitySuggestion = (place: any) => {
    setAutoLocationEnabled(false);
    const name = [place.name, place.admin1].filter(Boolean).join(", ") || "Selected city";
    const country = place.country || "";
    setQuery("");
    setCitySuggestions([]);
    setShowSuggestions(false);
    saveCity([name, country].filter(Boolean).join(", "));
    try { localStorage.setItem("ww360-last-city", name); } catch {}
    loadWeatherByCoordinates(place.latitude, place.longitude, name, country);
  };

  useEffect(() => {
    if (!authChecked) return;
    let active = true;

    async function applyPreferences() {
      let defaultCity = "Havelian";
      let useGps = true;
      try {
        defaultCity = localStorage.getItem("ww360-last-city") || "Havelian";
        const gpsPreference = localStorage.getItem("ww360-auto-location");
        if (gpsPreference !== null) useGps = gpsPreference === "true";
      } catch {}
      setAutoLocationEnabled(useGps);

      if (authUser) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("temperature_unit, default_city, notifications_enabled")
          .eq("id", (await supabase.auth.getUser()).data.user?.id || "")
          .maybeSingle();
        if (!active) return;
        if (profile) {
          setUnit(profile.temperature_unit === "F" ? "F" : "C");
          setNotificationsEnabled(profile.notifications_enabled ?? true);
          defaultCity = profile.default_city || defaultCity;
        }
      }
      if (!active) return;

      const showSelectedCity = async (message: string) => {
        if (!active) return;
        setAutoLocationEnabled(false);
        try { localStorage.setItem("ww360-auto-location", "false"); } catch {}
        await loadWeather(defaultCity);
        if (active && message) setError(message);
      };

      if (useGps && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            let cityName = "Your location";
            let countryName = "";
            try {
              const response = await fetch(
                `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=en&format=json`
              );
              if (response.ok) {
                const result = await response.json();
                const detected = result.results?.[0];
                if (detected?.name) {
                  cityName = [detected.name, detected.admin1].filter(Boolean).join(", ");
                  countryName = detected.country || "";
                }
              }
            } catch {}
            if (!active) return;
            setAutoLocationEnabled(true);
            try { localStorage.setItem("ww360-auto-location", "true"); } catch {}
            await loadWeatherByCoordinates(latitude, longitude, cityName, countryName);
          },
          (geoError) => {
            const message = geoError.code === geoError.PERMISSION_DENIED
              ? "Location permission was denied. Showing your selected city instead. Use the location button to try again."
              : "Your current location could not be detected. Showing your selected city instead.";
            void showSelectedCity(message);
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
        );
      } else if (useGps) {
        void showSelectedCity("Live location is not supported by this browser. Please search for a city.");
      } else {
        await loadWeather(defaultCity);
      }
    }

    void applyPreferences();
    return () => { active = false; };
  }, [authChecked, authUser, supabase, loadWeather, loadWeatherByCoordinates]);


  // Continuous GPS tracking: update weather when the user moves to another area.
  useEffect(() => {
    if (!authChecked || !autoLocationEnabled) return;
    if (!navigator.geolocation) {
      setError("Live location is not supported by this browser.");
      return;
    }

    let cancelled = false;
    let watchId: number | null = null;
    let lastLatitude: number | null = null;
    let lastLongitude: number | null = null;
    let lastUpdate = 0;
    let lastDetectedCity = "";

    const distanceKm = (a: number, b: number, c: number, d: number) => {
      const rad = (v: number) => v * Math.PI / 180;
      const x = Math.sin(rad(c - a) / 2) ** 2 +
        Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
    };

    const detectPlace = async (latitude: number, longitude: number) => {
      let cityName = "";
      let countryName = "";

      // BigDataCloud often provides locality / town / village names.
      try {
        const response = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
        );
        if (response.ok) {
          const result = await response.json();
          cityName =
            result.city ||
            result.locality ||
            result.localityInfo?.administrative?.find((item: any) =>
              ["city", "town", "village", "municipality"].includes(String(item.adminLevelType || "").toLowerCase())
            )?.name ||
            result.localityInfo?.administrative?.[0]?.name ||
            result.principalSubdivision ||
            "";
          countryName = result.countryName || "";
        }
      } catch {}

      // Never replace a real selected city with a vague temporary label.
      return { cityName, countryName };
    };

    const onPosition = async (position: GeolocationPosition) => {
      if (cancelled) return;
      const { latitude, longitude } = position.coords;
      const now = Date.now();
      const moved = lastLatitude === null || lastLongitude === null
        ? Infinity
        : distanceKm(lastLatitude, lastLongitude, latitude, longitude);

      // Avoid excessive requests while still checking periodically.
      if (lastLatitude !== null && moved < 2 && now - lastUpdate < 120000) return;

      lastLatitude = latitude;
      lastLongitude = longitude;
      lastUpdate = now;

      const place = await detectPlace(latitude, longitude);
      if (cancelled || !place.cityName) return;

      const fullName = place.cityName;
      const cityChanged = fullName.toLowerCase() !== lastDetectedCity.toLowerCase();
      if (cityChanged || !lastDetectedCity || moved >= 2) {
        lastDetectedCity = fullName;
        loadWeatherByCoordinates(latitude, longitude, fullName, place.countryName);
      }
    };

    watchId = navigator.geolocation.watchPosition(
      onPosition,
      (geoError) => {
        if (cancelled) return;
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setAutoLocationEnabled(false);
          try { localStorage.setItem("ww360-auto-location", "false"); } catch {}
          setError("Location permission is off. Search for a city or allow location access in your browser.");
        } else {
          setError("Waiting for a GPS location fix. Your selected city remains available.");
        }
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 }
    );

    return () => {
      cancelled = true;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    };
  }, [authChecked, autoLocationEnabled, loadWeatherByCoordinates]);

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const user = data.user;
      setAuthUser(user ? {
        email: user.email || "",
        name: user.user_metadata?.full_name || user.user_metadata?.name || (user.email?.toLowerCase() === "sardarmobeen681@gmail.com" ? "Sardar Mobeen" : "")
      } : null);
      setAuthChecked(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const user = session?.user;
        setAuthUser(user ? {
          email: user.email || "",
          name: user.user_metadata?.full_name || user.user_metadata?.name || (user.email?.toLowerCase() === "sardarmobeen681@gmail.com" ? "Sardar Mobeen" : "")
        } : null);
        setAuthChecked(true);
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      setError(error.message);
      return;
    }
    window.location.href = "/login";
  }

  const temperature = (value: number) =>
    Math.round(unit === "C" ? value : value * 9 / 5 + 32);


  const startVoiceSearch = () => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setError("Voice search is not supported in this browser. Please use Chrome or Edge.");
      return;
    }
    const recognition = new SpeechRecognitionAPI();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setError("Listening… Please say a city or country.");
    recognition.onerror = () => setError("Voice search could not hear you. Please try again.");
    recognition.onend = () => {};
    recognition.onresult = (event: any) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        setAutoLocationEnabled(false);
        setQuery(spoken);
        setError("");
        loadWeather(spoken);
      }
    };
    recognition.start();
  };

  const searchCity = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setAutoLocationEnabled(false);
      loadWeather(query.trim());
      setQuery("");
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setAutoLocationEnabled(false);
      setError("Geolocation is not supported by this browser. Please search for a city.");
      return;
    }

    setError("");
    setLoading(true);
    setAutoLocationEnabled(true);
    try { localStorage.setItem("ww360-auto-location", "true"); } catch {}

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        let cityName = "Your location";
        let countryName = "";
        try {
          const response = await fetch(
            `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=en&format=json`
          );
          if (response.ok) {
            const result = await response.json();
            const detected = result.results?.[0];
            if (detected?.name) {
              cityName = [detected.name, detected.admin1].filter(Boolean).join(", ");
              countryName = detected.country || "";
            }
          }
        } catch {}
        await loadWeatherByCoordinates(latitude, longitude, cityName, countryName);
      },
      async (geoError) => {
        setAutoLocationEnabled(false);
        try { localStorage.setItem("ww360-auto-location", "false"); } catch {}
        const message = geoError.code === geoError.PERMISSION_DENIED
          ? "Location permission was denied. Please allow location access in your browser, or search for a city."
          : "Your current location could not be detected. Please try again or search for a city.";
        await loadWeather(city);
        setError(message);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const weatherAlerts = data && notificationsEnabled ? [
    ...(data.current.weather_code >= 95
      ? ["Thunderstorm conditions are currently reported."]
      : []),
    ...(data.current.wind_speed_10m >= 40
      ? ["Strong winds: secure loose outdoor objects."]
      : []),
    ...(data.hourly.precipitation_probability.slice(0, 6).some(v => v >= 70)
      ? ["High rain probability in the next few hours. Carry an umbrella."]
      : []),
    ...(data.current.weather_code >= 71 && data.current.weather_code <= 86
      ? ["Snow or wintry precipitation is currently reported."]
      : []),
    ...(data.daily.uv_index_max[0] >= 8
      ? ["Very high UV index today. Use sun protection."]
      : [])
  ] : [];

  const current = data?.current;
  const condition = current ? weatherInfo(current.weather_code, current.is_day) : null;
  const MainIcon = condition?.icon || CloudSun;
  const isOwner = authUser?.email?.toLowerCase() === "sardarmobeen681@gmail.com";
  const chartData = data?.hourly.time.slice(0, 24).map((time, i) => ({
    time: hourLabel(time),
    temp: temperature(data.hourly.temperature_2m[i]),
    rain: data.hourly.precipitation_probability[i]
  })) || [];

  return (
    <main className="weather-shell min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        {mobileMenu && (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenu(false)}
            className="fixed inset-0 z-[1999] bg-black/65 lg:hidden"
          />
        )}
        <aside
          id="ww-mobile-sidebar"
          className={`${mobileMenu ? "fixed inset-y-0 left-0 z-50 flex" : "hidden"} sidebar flex-col border-r border-white/[.07] bg-[#0b1220] p-5 lg:flex`}
        >
          <a href="/" className="mb-10 flex items-center gap-3 no-underline">
            <div className="ww-brand-icon">
              <img src="/weatherwise360-logo.svg" alt="WeatherWise 360 logo"/>
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight text-white">WeatherWise <span className="text-blue-400">360</span></div>
              <div className="text-[10px] tracking-[2px] text-slate-400">GLOBAL WEATHER INTELLIGENCE</div><div className="mt-1 text-[10px] font-semibold tracking-wide text-amber-300">Created by Sardar Mobeen</div>
            </div>
          </a>
          <div className="mb-3 px-3 text-[10px] font-bold tracking-[2px] text-slate-600">WORKSPACE</div>
          <nav className="flex flex-col gap-1">
            <a onClick={() => setMobileMenu(false)} className="nav-link active" href="/"><LayoutDashboard size={18}/> Overview</a>
            <a onClick={() => setMobileMenu(false)} className="nav-link" href="/forecast"><CalendarDays size={18}/> Forecast</a>
            <a onClick={() => setMobileMenu(false)} className="nav-link" href="/maps"><Map size={18}/> Weather Maps</a>
            <a onClick={() => setMobileMenu(false)} className="nav-link" href="/globe"><Globe2 size={18}/> 3D Globe</a>
            <a onClick={() => setMobileMenu(false)} className="nav-link" href="/air-quality"><Wind size={18}/> Air Quality</a>
            <a onClick={() => setMobileMenu(false)} className="nav-link" href="/astronomy"><Sunrise size={18}/> Astronomy</a>
            <a onClick={() => setMobileMenu(false)} className="nav-link text-amber-200" href="/prayer-calendar"><Moon size={18}/> Prayer & Hijri Calendar</a>
            <a onClick={() => setMobileMenu(false)} className="nav-link" href="/history"><Activity size={18}/> Climate History</a>
            <a onClick={() => setMobileMenu(false)} className="nav-link" href="/travel-planner"><Plane size={18}/> Travel Planner</a>
            <a onClick={() => setMobileMenu(false)} className="nav-link" href="/community"><Sparkles size={18}/> Community</a>
          </nav>
          <div className="mb-3 mt-9 px-3 text-[10px] font-bold tracking-[2px] text-slate-600">PREFERENCES</div>
          <a onClick={() => setMobileMenu(false)} className="nav-link" href="/settings"><Settings size={18}/> Settings</a>
          <div className="mt-auto rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/10 to-indigo-500/5 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-200"><Sparkles size={16}/> Weather insights</div>
            <p className="text-xs leading-5 text-slate-400">Smarter weather decisions start with reliable data.</p>
            <div className="mt-3 text-[10px] text-slate-500">POWERED BY OPEN-METEO</div>
          </div>
          <div className="mt-5 border-t border-white/[.07] pt-4">
            {isOwner && <a onClick={() => setMobileMenu(false)} className="nav-link text-amber-300" href="/admin"><Settings size={18}/> Owner Admin Control</a>}
          </div>
        </aside>

        <section className="content px-4 py-5 sm:px-7 lg:px-9">
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenu(!mobileMenu)}
                className="rounded-xl border border-white/10 p-2 text-slate-300 lg:hidden"
                aria-label={mobileMenu ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenu}
                aria-controls="ww-mobile-sidebar"
              ><Menu size={20}/></button>
              <div>
                <div className="ww-date-label">{todayLabel || "Detecting your local date…"}</div>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">{authUser ? `Welcome back, ${authUser.name || "there"}` : "Welcome to WeatherWise 360"}</h1>
              </div>
            </div>
            <div className="ww-live-info">
              <div className="ww-clock"><span>LOCAL TIME</span><strong>{liveTime || "--:--:--"}</strong><small>{todayLabel || "Your local date"}</small></div>
              <div className="ww-location ww-location-live">
                <span>📍 {autoLocationEnabled ? "LIVE LOCATION" : "SELECTED LOCATION"}</span>
                <strong>{data ? `${data.city}${data.country ? `, ${data.country}` : ""}` : city}</strong>
                <form onSubmit={searchCity} className="ww-location-search">
                  <div className="relative min-w-0 flex-1">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14}/>
                    <input
                      value={query}
                      onFocus={() => setShowSuggestions(true)}
                      onChange={e => { setQuery(e.target.value); setShowSuggestions(true); }}
                      placeholder="Search any city..."
                      autoComplete="off"
                      aria-label="Search worldwide cities"
                    />
                    {showSuggestions && query.trim().length > 0 && (
                      <div className="absolute left-0 right-0 top-full z-[100] mt-2 max-h-72 min-w-[230px] overflow-y-auto rounded-xl border border-white/10 bg-[#111a2b] p-2 text-left shadow-2xl">
                        {searchingCities && <div className="p-3 text-xs text-slate-400">Searching worldwide...</div>}
                        {!searchingCities && citySuggestions.length === 0 && <div className="p-3 text-xs text-slate-400">No matching city found.</div>}
                        {citySuggestions.map((place, index) => (
                          <button
                            key={`${place.id || place.name}-${place.latitude}-${place.longitude}-${index}`}
                            type="button"
                            onClick={() => selectCitySuggestion(place)}
                            className="block w-full rounded-lg px-3 py-2 text-left hover:bg-blue-500/15"
                          >
                            <span className="block text-sm font-bold leading-5 text-white">{place.name}</span>
                            <span className="mt-1 block text-xs leading-5 text-slate-300">
                              {[place.admin1, place.country].filter(Boolean).join(", ")}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button type="submit" aria-label="Search city"><Search size={14}/></button>
                  <button type="button" onClick={useMyLocation} aria-label="Enable live GPS" title="Enable live GPS"><Navigation size={14}/></button>
                </form>
              </div>
              <div className="ww-temperature"><span>LIVE WEATHER</span><strong>{current ? `${temperature(current.temperature_2m)}°${unit}` : "Loading…"}</strong><small>{condition?.label || "Current conditions"}</small></div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={async () => {
                const nextUnit = unit === "C" ? "F" : "C";
                setUnit(nextUnit);
                if (authUser) {
                  const { data: { user } } = await supabase.auth.getUser();
                  if (user) {
                    const { error } = await supabase.from("profiles")
                      .update({ temperature_unit: nextUnit }).eq("id", user.id);
                    if (error) setError("Unit preference could not be saved.");
                  }
                }
              }} className="rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10">°{unit}</button>
              <button onClick={() => data && loadWeather(data.city)} className="rounded-xl border border-white/10 bg-white/[.04] p-2.5 text-slate-300 hover:bg-white/10" aria-label="Refresh weather"><RefreshCw size={17}/></button>
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="relative rounded-xl border border-white/10 bg-white/[.04] p-2.5 text-slate-300 hover:bg-white/10"
                  aria-label="Weather notifications"
                  aria-expanded={notificationsOpen}
                >
                  <Bell size={17}/>
                  {weatherAlerts.length > 0 && (
                    <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] text-white">
                      {weatherAlerts.length}
                    </span>
                  )}
                </button>
                {notificationsOpen && (
                  <div className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-[#111a2b] p-4 shadow-2xl">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-semibold text-white">Weather Alerts</h3>
                      <button
                        onClick={() => setNotificationsOpen(false)}
                        className="text-xs text-slate-400 hover:text-white"
                      >
                        Close
                      </button>
                    </div>
                    {weatherAlerts.length > 0 ? (
                      <ul className="space-y-3">
                        {weatherAlerts.map((alert, index) => (
                          <li key={index} className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-100">
                            {alert}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="rounded-xl bg-emerald-400/5 p-3 text-xs leading-5 text-emerald-200">
                        No significant weather alerts detected for {data?.city || city}.
                      </p>
                    )}
                    <p className="mt-3 text-[10px] leading-4 text-slate-500">
                      Informational alerts based on forecast data, not official emergency warnings.
                    </p>
                  </div>
                )}
              </div>
              {authChecked && (
                authUser ? (
                  <div className="ww-account-card flex items-center gap-2 rounded-xl px-3 py-2">
                    <div className="hidden text-right sm:block">
                      <div className="max-w-[150px] truncate text-xs font-semibold text-white">
                        {authUser.name || authUser.email}
                      </div>
                      <div className="max-w-[190px] truncate text-[10px] text-cyan-200/90">
                        ✉ {authUser.email}
                      </div>
                      <div className="mt-1 text-[9px] font-bold tracking-widest text-emerald-300">● ACCOUNT CONNECTED</div>
                    </div>
                    <button onClick={handleLogout} className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20">
                      Logout
                    </button>
                  </div>
                ) : (
                  <a href="/login" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
                    Login
                  </a>
                )
              )}
            </div>
          </header>


          <section className="ww-premium-hero">
            <div className="ww-hero-globe" aria-hidden="true"></div>
            <div className="ww-hero-content">
              <div className="ww-hero-eyebrow"><span className="ww-live-dot"></span> GLOBAL WEATHER INTELLIGENCE</div>
              <div className="ww-hero-logo"><img className="ww-hero-logo-image" src="/weatherwise360-logo.svg" alt="WeatherWise 360"/><span>WEATHERWISE <b>360</b></span></div>
              <h2>Welcome{authUser?.name ? `, ${authUser.name}` : " to Your World"}.</h2>
              <h3>Explore the world. Understand the weather.</h3>
              <p>Your planet, live weather, forecasts and atmospheric insights — beautifully connected in one place.</p>
              <div className="ww-hero-actions">
                <a href="/globe">Explore 3D Earth <span>↗</span></a>
                <a href="/forecast">View Forecast <span>↗</span></a>
              </div>
              <div className="ww-hero-credit"><span>✦ DESIGNED & CREATED BY</span><strong>SARDAR Mobeen</strong><i>WEATHERWISE 360</i></div>
            </div>
            <div className="ww-hero-side-note"><span>01 / 360</span><span>ONE PLANET · ONE DASHBOARD</span></div>
          </section>

          <section className="ww-launch-section">
            <div className="ww-section-heading">
              <div><span>YOUR WEATHER UNIVERSE</span><h2>Explore WeatherWise 360</h2></div>
              <span className="ww-section-caption">ALL TOOLS IN ONE PLACE</span>
            </div>
            <div className="ww-launch-grid">
              <a href="/globe" className="ww-launch-card"><span className="ww-launch-icon">🌍</span><b>3D Earth Globe</b><small>Explore our living planet</small><i>↗</i></a>
              <a href="/forecast" className="ww-launch-card"><span className="ww-launch-icon">🌤️</span><b>World Forecast</b><small>Hourly and daily outlook</small><i>↗</i></a>
              <a href="/maps" className="ww-launch-card"><span className="ww-launch-icon">🗺️</span><b>Weather Maps</b><small>Explore global conditions</small><i>↗</i></a>
              <a href="/air-quality" className="ww-launch-card"><span className="ww-launch-icon">🍃</span><b>Air Quality</b><small>Air and pollution insights</small><i>↗</i></a>
              <a href="/prayer-calendar" className="ww-launch-card ww-launch-gold"><span className="ww-launch-icon">🌙</span><b>Prayer & Hijri Calendar</b><small>Prayer times and Islamic dates</small><i>↗</i></a>
              <a href="/astronomy" className="ww-launch-card"><span className="ww-launch-icon">✨</span><b>Astronomy</b><small>Sun, moon and sky</small><i>↗</i></a>
              <a href="/world-clock" className="ww-launch-card"><span className="ww-launch-icon">🕒</span><b>World Clock</b><small>Live time across the world</small><i>↗</i></a>
              <a href="/islamic" className="ww-launch-card ww-launch-gold"><span className="ww-launch-icon">🌙</span><b>Islamic Daily Corner</b><small>Quran, duas and reminders</small><i>↗</i></a>
              <a href="/forecast" className="ww-launch-card"><span className="ww-launch-icon">🔔</span><b>Weather Alerts</b><small>Forecast and weather warnings</small><i>↗</i></a>
              <a href="/history" className="ww-launch-card"><span className="ww-launch-icon">📈</span><b>Climate History</b><small>Historical weather insights</small><i>↗</i></a>
              <a href="/travel-planner" className="ww-launch-card"><span className="ww-launch-icon">✈️</span><b>Travel Planner</b><small>Plan around the weather</small><i>↗</i></a>
              <a href="/community" className="ww-launch-card"><span className="ww-launch-icon">👥</span><b>Team & Community</b><small>Connect with the community</small><i>↗</i></a>
              <a href="/settings" className="ww-launch-card"><span className="ww-launch-icon">⚙️</span><b>Personal Settings</b><small>Manage your preferences</small><i>↗</i></a>
              <a href="/login" className="ww-launch-card"><span className="ww-launch-icon">👤</span><b>Account & Profile</b><small>Sign in or create account</small><i>↗</i></a>
              {isOwner && <a href="/admin" className="ww-launch-card ww-launch-admin"><span className="ww-launch-icon">🛡️</span><b>Owner Admin Control</b><small>Users, roles and activity</small><i>↗</i></a>}
            </div>
          </section>


          {savedCities.length > 0 && (
            <section className="mb-6 rounded-2xl border border-white/[.07] bg-white/[.025] p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">My Places</h3>
                  <p className="mt-1 text-[10px] text-slate-500">Your saved cities · stored on this browser</p>
                </div>
                <span className="text-xs text-blue-300">{savedCities.length} saved</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {savedCities.map(place => (
                  <div key={place} className="flex items-center gap-1 rounded-xl border border-blue-400/15 bg-blue-400/[.06]">
                    <button type="button" onClick={() => { setAutoLocationEnabled(false); loadWeather(place); }} className="px-3 py-2 text-xs text-blue-100 hover:text-white">📍 {place}</button>
                    <button type="button" onClick={() => removeSavedCity(place)} className="px-2 py-2 text-slate-500 hover:text-red-300" aria-label={`Remove ${place}`}>×</button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <DailyWisdom />
          {data && <PrayerTimesWidget latitude={data.latitude} longitude={data.longitude} city={`${data.city}, ${data.country}`} timezone={data.timezone} />}

          {error && <div className="mb-5 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">{error}</div>}

          {loading && !data ? (
            <div className="panel flex min-h-[380px] items-center justify-center">
              <div className="text-center"><LoaderCircle className="mx-auto mb-3 animate-spin text-blue-400" size={34}/><p className="text-sm text-slate-400">Loading live weather data...</p></div>
            </div>
          ) : data && current ? (
            <>
              <div className="panel relative mb-5 overflow-hidden p-5 sm:p-8">
                <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl"/>
                <div className="relative flex flex-wrap items-start justify-between gap-5">
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-sm text-slate-400"><MapPin size={15} className="text-blue-400"/>{data.city}, {data.country}</div>
                    <div className="flex items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-400"/>{data.timezone} · Live weather</div>
                    <div className="mt-7 flex items-center gap-4">
                      <MainIcon size={76} strokeWidth={1.3} className="text-amber-300"/>
                      <div>
                        <div className="text-6xl font-light tracking-tighter text-white sm:text-7xl">{temperature(current.temperature_2m)}°</div>
                        <div className="mt-1 text-sm text-slate-300">{condition?.label}</div>
                      </div>
                    </div>
                    <p className="mt-5 text-sm text-slate-400">Feels like <span className="font-semibold text-white">{temperature(current.apparent_temperature)}°</span> · Updated {updated || "just now"}</p>
                  </div>
                  <div className="min-w-[190px] rounded-2xl border border-white/[.07] bg-white/[.035] p-4">
                    <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Location details</div>
                    <div className="mb-2 flex justify-between text-xs"><span className="text-slate-400">Latitude</span><span>{data.latitude.toFixed(2)}°</span></div>
                    <div className="mb-2 flex justify-between text-xs"><span className="text-slate-400">Longitude</span><span>{data.longitude.toFixed(2)}°</span></div>
                    <div className="flex justify-between text-xs"><span className="text-slate-400">Timezone</span><span className="max-w-[110px] truncate">{data.timezone}</span></div>
                    <div className="mt-4 flex items-center gap-2 text-xs text-emerald-300"><Activity size={14}/> Live data connected</div>
                  </div>
                </div>
              </div>

              <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {label:"Humidity",value:`${current.relative_humidity_2m}%`,sub:"Relative humidity",icon:Droplets},
                  {label:"Wind speed",value:`${Math.round(current.wind_speed_10m)} km/h`,sub:`Direction ${compass(current.wind_direction_10m)}`,icon:Wind},
                  {label:"Pressure",value:`${Math.round(current.surface_pressure)} hPa`,sub:"Surface pressure",icon:Gauge},
                  {label:"Precipitation",value:`${current.precipitation} mm`,sub:"Current amount",icon:Umbrella}
                ].map(item => <div className="metric-card" key={item.label}><div className="mb-4 flex items-center justify-between"><span className="text-xs text-slate-400">{item.label}</span><div className="metric-icon"><item.icon size={18}/></div></div><div className="text-2xl font-semibold text-white">{item.value}</div><div className="mt-1 text-[11px] text-slate-500">{item.sub}</div></div>)}
              </div>

              <div className="mb-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.55fr_1fr]">
                <div className="panel p-5 sm:p-6">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <div><h2 className="font-semibold text-white">Temperature forecast</h2><p className="mt-1 text-xs text-slate-500">Next 24 hours · °{unit}</p></div>
                    <span className="rounded-lg bg-blue-400/10 px-3 py-1.5 text-xs text-blue-300">Hourly outlook</span>
                  </div>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs><linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#718bff" stopOpacity={.35}/><stop offset="95%" stopColor="#718bff" stopOpacity={0}/></linearGradient></defs>
                        <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false}/>
                        <XAxis dataKey="time" tick={{fill:"#7f8ca4",fontSize:10}} axisLine={false} tickLine={false} interval={3}/>
                        <YAxis tick={{fill:"#7f8ca4",fontSize:10}} axisLine={false} tickLine={false} width={35}/>
                        <Tooltip contentStyle={{background:"#111a2b",border:"1px solid #29364d",borderRadius:12,color:"#fff"}}/>
                        <Area type="monotone" dataKey="temp" stroke="#8ba1ff" strokeWidth={2.5} fill="url(#tempFill)" name={`Temperature °${unit}`}/>
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2 border-t border-white/[.07] pt-4 sm:grid-cols-6">
                    {data.hourly.time.slice(0,6).map((time,i) => <div className="text-center" key={time}><div className="text-[10px] text-slate-500">{hourLabel(time)}</div><div className="my-2 flex justify-center text-blue-300"><CloudSun size={18}/></div><div className="text-sm font-semibold">{temperature(data.hourly.temperature_2m[i])}°</div><div className="mt-1 text-[10px] text-slate-500">{data.hourly.precipitation_probability[i]}% rain</div></div>)}
                  </div>
                </div>

                <div className="panel p-5 sm:p-6">
                  <div className="mb-5"><h2 className="font-semibold text-white">Weather conditions</h2><p className="mt-1 text-xs text-slate-500">Environmental indicators</p></div>
                  <div className="space-y-5">
                    <div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="metric-icon"><Eye size={18}/></div><div><div className="text-sm">Daylight status</div><div className="text-xs text-slate-500">{current.is_day ? "Sun is above horizon" : "Night time"}</div></div></div><span className="text-sm text-slate-300">{current.is_day ? "Day" : "Night"}</span></div>
                    <div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="metric-icon"><Compass size={18}/></div><div><div className="text-sm">Wind direction</div><div className="text-xs text-slate-500">Compass heading</div></div></div><span className="text-sm text-slate-300">{compass(current.wind_direction_10m)} · {Math.round(current.wind_direction_10m)}°</span></div>
                    <div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="metric-icon"><Sun size={18}/></div><div><div className="text-sm">UV index</div><div className="text-xs text-slate-500">Daily maximum</div></div></div><span className="text-sm text-slate-300">{data.daily.uv_index_max[0].toFixed(1)}</span></div>
                    <div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="metric-icon"><Sunrise size={18}/></div><div><div className="text-sm">Sunrise</div><div className="text-xs text-slate-500">Local time</div></div></div><span className="text-sm text-slate-300">{data.daily.sunrise[0].slice(11, 16)}</span></div>
                    <div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="metric-icon"><Sunset size={18}/></div><div><div className="text-sm">Sunset</div><div className="text-xs text-slate-500">Local time</div></div></div><span className="text-sm text-slate-300">{data.daily.sunset[0].slice(11, 16)}</span></div>
                  </div>
                  <div className="mt-6 rounded-xl border border-blue-400/10 bg-blue-400/[.06] p-3"><div className="flex items-center gap-2 text-xs font-semibold text-blue-200"><Sparkles size={15}/> Weather insight</div><p className="mt-2 text-xs leading-5 text-slate-400">{current.relative_humidity_2m > 75 ? "Humidity is elevated. Consider breathable clothing and stay hydrated." : current.wind_speed_10m > 25 ? "Wind conditions are breezy. Secure loose outdoor objects." : "Conditions are available for your planning. Check the hourly outlook before outdoor activities."}</p></div>
                </div>
              </div>

              <div className="panel mb-5 p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold text-white">7-day forecast</h2><p className="mt-1 text-xs text-slate-500">Daily weather outlook</p></div><CalendarDays className="text-slate-500" size={19}/></div>
                {data.daily.time.slice(0,7).map((date,i) => {
                  const Info = weatherInfo(data.daily.weather_code[i]).icon;
                  return <div className="forecast-item" key={date}>
                    <div><div className="text-sm font-medium text-slate-200">{dayName(date,i)}</div><div className="mt-1 text-[10px] text-slate-500">{new Date(date+"T12:00:00").toLocaleDateString("en",{month:"short",day:"numeric"})}</div></div>
                    <Info size={22} className="text-blue-300"/>
                    <div className="text-xs text-slate-400">{data.daily.precipitation_probability_max[i]}% rain</div>
                    <div className="text-right text-sm"><span className="font-semibold text-white">{temperature(data.daily.temperature_2m_max[i])}°</span><span className="ml-2 text-slate-500">{temperature(data.daily.temperature_2m_min[i])}°</span></div>
                  </div>;
                })}
              </div>
            </>
          ) : null}

          <footer className="ww-creator-footer">
            <div className="ww-creator-divider"><span></span><i>✦</i><span></span></div>
            <div className="ww-creator-signature">
              <div className="ww-creator-emblem">
                <div className="ww-emblem-orbit"></div>
                <div className="ww-emblem-core">SM</div>
                <span className="ww-emblem-star">✦</span>
              </div>
              <div className="ww-creator-name">SARDAR <b>MOBEEN</b></div>
              <div className="ww-creator-role">FOUNDER <span>✧</span> CREATOR</div>
              <div className="ww-creator-credit">DESIGNED &amp; CREATED BY <strong>SARDAR MOBEEN</strong></div>
              <div className="ww-creator-tagline">IMAGINATION · INNOVATION · EXCELLENCE</div>
            </div>
            <div className="ww-creator-bottom">
              <span>© 2026 WeatherWise 360</span>
              <span>GLOBAL WEATHER INTELLIGENCE</span>
              <span>Weather data by Open-Meteo</span>
            </div>
          </footer>
        </section>
      </div>
    </main>
  );
}
