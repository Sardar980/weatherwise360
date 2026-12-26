"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Cloud,
  Sun,
  CloudSun,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Wind,
  Droplets,
  Gauge,
  Eye,
  Sunrise,
  Sunset,
  MapPin,
  Navigation,
  Compass,
  Activity,
  CalendarDays,
  Sparkles,
  Menu,
  RefreshCw,
  CloudFog,
  Umbrella,
  Moon,
  LoaderCircle,
  Mic,
  X,
  AlertCircle,
  CheckCircle2,
  Film,
  SlidersHorizontal,
} from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import DailyWisdom from "@/components/DailyWisdom";
import PrayerTimesWidget from "@/components/PrayerTimesWidget";
import CitySearch from "@/components/CitySearch";
import NotificationOverlay, { WeatherNotificationItem } from "@/components/NotificationOverlay";
import HomeQuickIntelligenceStrip from "@/components/HomeQuickIntelligenceStrip";
import CinematicIntroModal from "@/components/CinematicIntroModal";
import InstallAppBanner from "@/components/InstallAppBanner";
import { recordGamificationEvent } from "@/lib/gamification";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  ActiveLocation,
  CitySuggestion,
  FALLBACK_LOCATION,
  LocationSource,
  SAVED_CITIES_KEY,
  buildActiveLocation,
  distanceKm,
  formatLocationLabels,
  getAutoLocationPreference,
  getLastSelectedCityName,
  getStoredActiveLocation,
  getStoredSelectedLocation,
  isValidPlaceName,
  reverseGeocodeCoordinates,
  saveActiveLocation,
  searchCities,
  setAutoLocationPreference,
} from "@/lib/location";

type WeatherData = {
  city: string;
  region: string;
  country: string;
  displayName: string;
  fullLabel: string;
  latitude: number;
  longitude: number;
  timezone: string;
  source: LocationSource;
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

type GpsPermissionState = "unknown" | "prompt" | "granted" | "denied" | "unsupported";

type SpeechRecognitionEventLike = {
  results?: ArrayLike<ArrayLike<{ transcript?: string }>>;
};

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
};

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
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
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en", {
    weekday: "long",
    timeZone: "UTC",
  });
}

function shortDateLabel(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function hourLabel(date: string) {
  return date.includes("T") ? date.slice(11, 16) : date;
}

function compass(deg: number) {
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(deg / 45) % 8];
}

export default function Home() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [authUser, setAuthUser] = useState<{ email: string; name: string } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [data, setData] = useState<WeatherData | null>(null);
  const [autoLocationEnabled, setAutoLocationEnabled] = useState(true);
  const [gpsPermission, setGpsPermission] = useState<GpsPermissionState>("unknown");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsBannerMessage, setGpsBannerMessage] = useState("");
  const [savedCities, setSavedCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [timeFormat, setTimeFormat] = useState<"12" | "24">("12");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [widgetPrefs, setWidgetPrefs] = useState({
    quickStrip: true,
    dailyWisdom: true,
    prayerTimes: true,
    forecast7Day: true,
  });
  const [updated, setUpdated] = useState("");
  const [todayLabel, setTodayLabel] = useState("");
  const [liveTime, setLiveTime] = useState("");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem("ww360-home-widgets-v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          setWidgetPrefs((prev) => ({ ...prev, ...parsed }));
        }
      } catch {
        // ignore storage errors
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const toggleWidgetPref = (key: keyof typeof widgetPrefs) => {
    setWidgetPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem("ww360-home-widgets-v1", JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Monotonic request sequencing and AbortController eliminate duplicate fetches and race conditions.
  const requestSeqRef = useRef(0);
  const weatherAbortRef = useRef<AbortController | null>(null);
  const watcherLastFixRef = useRef<{
    latitude: number;
    longitude: number;
    city: string;
    timestamp: number;
  } | null>(null);

  // Share live weather snapshot with WallpaperManager.
  useEffect(() => {
    if (!data?.current || typeof window === "undefined") return;
    const snapshot = {
      weather_code: data.current.weather_code,
      is_day: data.current.is_day,
      precipitation: data.current.precipitation,
      wind_speed_10m: data.current.wind_speed_10m,
    };
    try {
      localStorage.setItem("ww360-current-weather", JSON.stringify(snapshot));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent("ww360-weather-update", { detail: snapshot }));
  }, [data]);

  // Lock background scroll & close mobile drawer on Escape.
  useEffect(() => {
    if (!mobileMenu) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenu(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenu]);

  // Live local clock in the active location's timezone.
  useEffect(() => {
    const zone = data?.timezone && data.timezone !== "auto" ? data.timezone : undefined;
    const tick = () => {
      const now = new Date();
      try {
        setLiveTime(
          new Intl.DateTimeFormat("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: timeFormat === "12",
            timeZone: zone,
          }).format(now)
        );
        setTodayLabel(
          new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            timeZone: zone,
          }).format(now)
        );
      } catch {
        setLiveTime(now.toLocaleTimeString());
        setTodayLabel(now.toLocaleDateString());
      }
    };
    const raf = window.requestAnimationFrame(tick);
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, [data?.timezone, timeFormat]);

  // Hydrate saved cities, time format, and browser geolocation permission state on mount.
  useEffect(() => {
    let active = true;
    const raf = window.requestAnimationFrame(() => {
      if (!active) return;
      try {
        const stored = localStorage.getItem(SAVED_CITIES_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setSavedCities(parsed.filter((item): item is string => typeof item === "string" && isValidPlaceName(item)));
          }
        }
        const storedFmt = localStorage.getItem("ww360-time-format");
        if (storedFmt === "24" || storedFmt === "12") setTimeFormat(storedFmt);
      } catch {
        // Ignore storage errors
      }

      if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
        setGpsPermission("unsupported");
      } else if (navigator.permissions?.query) {
        navigator.permissions
          .query({ name: "geolocation" })
          .then((status) => {
            if (!active) return;
            setGpsPermission(status.state as GpsPermissionState);
            status.onchange = () => {
              if (active) setGpsPermission(status.state as GpsPermissionState);
            };
          })
          .catch(() => {
            if (active) setGpsPermission("prompt");
          });
      } else {
        setGpsPermission("prompt");
      }
    });

    return () => {
      active = false;
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const saveCity = useCallback((label: string) => {
    if (!isValidPlaceName(label)) return;
    setSavedCities((previous) => {
      const next = [
        label,
        ...previous.filter((item) => item.toLowerCase() !== label.toLowerCase()),
      ].slice(0, 12);
      try {
        localStorage.setItem(SAVED_CITIES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const removeSavedCity = useCallback((label: string) => {
    setSavedCities((previous) => {
      const next = previous.filter((item) => item !== label);
      try {
        localStorage.setItem(SAVED_CITIES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  /**
   * Core weather loader by verified coordinates + real place name (never "Your location").
   */
  const fetchWeatherForLocation = useCallback(
    async (loc: {
      latitude: number;
      longitude: number;
      city: string;
      region?: string;
      country?: string;
      source: LocationSource;
    }): Promise<ActiveLocation | null> => {
      const seq = ++requestSeqRef.current;
      weatherAbortRef.current?.abort();
      const controller = new AbortController();
      weatherAbortRef.current = controller;

      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          latitude: String(loc.latitude),
          longitude: String(loc.longitude),
          current:
            "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure",
          hourly: "temperature_2m,precipitation_probability,relative_humidity_2m",
          daily:
            "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
          forecast_days: "16",
          timezone: "auto",
        });

        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Weather service is temporarily unavailable.");
        const weather = await response.json();

        // Ignore stale responses if a newer request already started.
        if (seq !== requestSeqRef.current || controller.signal.aborted) return null;

        const labels = formatLocationLabels(loc.city, loc.region, loc.country);
        const timezone = weather.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

        const activeLocation = buildActiveLocation({
          city: labels.city,
          region: labels.region,
          country: labels.country,
          latitude: loc.latitude,
          longitude: loc.longitude,
          timezone,
          source: loc.source,
        });

        setData({
          city: activeLocation.city,
          region: activeLocation.region,
          country: activeLocation.country,
          displayName: activeLocation.displayName,
          fullLabel: activeLocation.fullLabel,
          latitude: activeLocation.latitude,
          longitude: activeLocation.longitude,
          timezone: activeLocation.timezone,
          source: activeLocation.source,
          current: weather.current,
          hourly: weather.hourly,
          daily: weather.daily,
        });

        saveActiveLocation(activeLocation);
        try {
          setUpdated(
            new Intl.DateTimeFormat("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: timezone,
            }).format(new Date())
          );
        } catch {
          setUpdated(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
        }

        return activeLocation;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return null;
        if (seq === requestSeqRef.current) {
          setError(err instanceof Error ? err.message : "Unable to load weather.");
        }
        return null;
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    []
  );

  /**
   * Resolve a city name query (e.g., saved city, voice query, or typed Enter) to real coordinates and load weather.
   */
  const loadWeatherByCityName = useCallback(
    async (placeQuery: string, source: LocationSource = "selected") => {
      const cleanQuery = placeQuery.trim();
      if (!cleanQuery) return;

      const seq = ++requestSeqRef.current;
      weatherAbortRef.current?.abort();
      const controller = new AbortController();
      weatherAbortRef.current = controller;

      setLoading(true);
      setError("");

      try {
        const matches = await searchCities(cleanQuery, 1, controller.signal);
        if (seq !== requestSeqRef.current || controller.signal.aborted) return;

        const match = matches[0];
        if (!match) {
          throw new Error(`City "${cleanQuery}" was not found. Please try another city.`);
        }

        await fetchWeatherForLocation({
          latitude: match.latitude,
          longitude: match.longitude,
          city: match.name,
          region: match.region,
          country: match.country,
          source,
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (seq === requestSeqRef.current) {
          setError(err instanceof Error ? err.message : "Unable to load weather for that city.");
          setLoading(false);
        }
      }
    },
    [fetchWeatherForLocation]
  );

  /**
   * Load the best persisted manually selected location (or profile default / neutral fallback).
   */
  const loadSelectedOrFallbackLocation = useCallback(
    async (profileDefaultCity?: string) => {
      const storedSelected = getStoredSelectedLocation();
      if (storedSelected) {
        await fetchWeatherForLocation({
          latitude: storedSelected.latitude,
          longitude: storedSelected.longitude,
          city: storedSelected.city,
          region: storedSelected.region,
          country: storedSelected.country,
          source: "selected",
        });
        return;
      }

      const lastName = getLastSelectedCityName() || profileDefaultCity;
      if (isValidPlaceName(lastName)) {
        await loadWeatherByCityName(lastName, "selected");
        return;
      }

      const storedActive = getStoredActiveLocation();
      if (storedActive) {
        await fetchWeatherForLocation({
          latitude: storedActive.latitude,
          longitude: storedActive.longitude,
          city: storedActive.city,
          region: storedActive.region,
          country: storedActive.country,
          source: "selected",
        });
        return;
      }

      await fetchWeatherForLocation({
        latitude: FALLBACK_LOCATION.latitude,
        longitude: FALLBACK_LOCATION.longitude,
        city: FALLBACK_LOCATION.city,
        region: FALLBACK_LOCATION.region,
        country: FALLBACK_LOCATION.country,
        source: "default",
      });
    },
    [fetchWeatherForLocation, loadWeatherByCityName]
  );

  /**
   * Resolve a GPS GeolocationPosition via reliable multi-provider reverse geocoding
   * and update weather, timezone, clock, and prayer times.
   */
  const applyGpsCoordinates = useCallback(
    async (latitude: number, longitude: number, signal?: AbortSignal) => {
      const place = await reverseGeocodeCoordinates(latitude, longitude, signal);
      if (signal?.aborted) return null;

      watcherLastFixRef.current = {
        latitude,
        longitude,
        city: place.city,
        timestamp: Date.now(),
      };

      setGpsBannerMessage("");
      return await fetchWeatherForLocation({
        latitude,
        longitude,
        city: place.city,
        region: place.region,
        country: place.country,
        source: "gps",
      });
    },
    [fetchWeatherForLocation]
  );

  /**
   * Explicit user action: Use My Location / Retry GPS.
   */
  const handleUseMyLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGpsPermission("unsupported");
      setAutoLocationEnabled(false);
      setAutoLocationPreference(false);
      setGpsBannerMessage("Live GPS is not supported by this browser. Search for a city instead.");
      return;
    }

    setError("");
    setGpsLoading(true);
    setGpsBannerMessage("Requesting your current GPS location...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setGpsPermission("granted");
        setAutoLocationEnabled(true);
        setAutoLocationPreference(true);
        try {
          await applyGpsCoordinates(position.coords.latitude, position.coords.longitude);
        } catch (err) {
          setGpsBannerMessage(
            err instanceof Error
              ? err.message
              : "Could not resolve city name for your GPS coordinates. Please retry or search for a city."
          );
          await loadSelectedOrFallbackLocation();
        } finally {
          setGpsLoading(false);
        }
      },
      async (geoError) => {
        setGpsLoading(false);
        setAutoLocationEnabled(false);
        setAutoLocationPreference(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setGpsPermission("denied");
          setGpsBannerMessage(
            "Location permission was denied. Using your selected city instead — allow location access in browser settings and click Retry GPS anytime."
          );
        } else if (geoError.code === geoError.TIMEOUT) {
          setGpsBannerMessage(
            "GPS timed out while acquiring a signal. Showing your selected city — you can retry GPS anytime."
          );
        } else {
          setGpsBannerMessage(
            "Unable to detect your GPS location right now. Showing your selected city."
          );
        }
        if (!data) {
          await loadSelectedOrFallbackLocation();
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [applyGpsCoordinates, data, loadSelectedOrFallbackLocation]);

  // Auth subscription.
  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data: authData }) => {
      if (!active) return;
      const user = authData.user;
      setAuthUser(
        user
          ? {
              email: user.email || "",
              name:
                user.user_metadata?.full_name ||
                user.user_metadata?.name ||
                (user.email?.toLowerCase() === "sardarmobeen681@gmail.com"
                  ? "Sardar Mobeen"
                  : ""),
            }
          : null
      );
      setAuthChecked(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      setAuthUser(
        user
          ? {
              email: user.email || "",
              name:
                user.user_metadata?.full_name ||
                user.user_metadata?.name ||
                (user.email?.toLowerCase() === "sardarmobeen681@gmail.com"
                  ? "Sardar Mobeen"
                  : ""),
            }
          : null
      );
      setAuthChecked(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  // Initial startup flow: load user preferences, then either request GPS on first visit or restore selected city.
  useEffect(() => {
    if (!authChecked) return;
    let active = true;
    const initController = new AbortController();

    async function initialize() {
      let profileDefaultCity: string | undefined;
      if (authUser) {
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user && active) {
            const { data: profile } = await supabase
              .from("profiles")
              .select("temperature_unit, default_city, notifications_enabled")
              .eq("id", user.id)
              .maybeSingle();
            if (!active) return;
            if (profile) {
              setUnit(profile.temperature_unit === "F" ? "F" : "C");
              setNotificationsEnabled(profile.notifications_enabled ?? true);
              if (isValidPlaceName(profile.default_city)) {
                profileDefaultCity = profile.default_city;
              }
            }
          }
        } catch {
          // Ignore Supabase profile lookup failures and continue loading weather
        }
      }

      if (!active) return;

      const wantAutoGps = getAutoLocationPreference();
      setAutoLocationEnabled(wantAutoGps);

      // Immediately hydrate from persisted location while GPS resolves so the page never stalls on a blank screen.
      const cached = getStoredActiveLocation() || getStoredSelectedLocation();
      if (cached && !wantAutoGps) {
        await fetchWeatherForLocation({
          latitude: cached.latitude,
          longitude: cached.longitude,
          city: cached.city,
          region: cached.region,
          country: cached.country,
          source: "selected",
        });
        return;
      }

      if (wantAutoGps && typeof navigator !== "undefined" && "geolocation" in navigator) {
        setGpsLoading(true);
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            if (!active) return;
            setGpsPermission("granted");
            setAutoLocationEnabled(true);
            setAutoLocationPreference(true);
            try {
              await applyGpsCoordinates(
                position.coords.latitude,
                position.coords.longitude,
                initController.signal
              );
            } catch (err) {
              if (!active) return;
              setGpsBannerMessage(
                err instanceof Error
                  ? err.message
                  : "Reverse geocoding failed for GPS coordinates. Showing your selected city."
              );
              await loadSelectedOrFallbackLocation(profileDefaultCity);
            } finally {
              if (active) setGpsLoading(false);
            }
          },
          async (geoError) => {
            if (!active) return;
            setGpsLoading(false);
            setAutoLocationEnabled(false);
            setAutoLocationPreference(false);
            if (geoError.code === geoError.PERMISSION_DENIED) {
              setGpsPermission("denied");
              setGpsBannerMessage(
                "Location permission is off. Showing your selected city — click Use My Location anytime to enable live GPS."
              );
            } else {
              setGpsBannerMessage(
                "Current GPS location could not be detected. Showing your selected city."
              );
            }
            await loadSelectedOrFallbackLocation(profileDefaultCity);
          },
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
        );
      } else {
        if (wantAutoGps) {
          setGpsPermission("unsupported");
          setAutoLocationEnabled(false);
          setAutoLocationPreference(false);
          setGpsBannerMessage("Live GPS is not supported in this browser. Using selected city.");
        }
        await loadSelectedOrFallbackLocation(profileDefaultCity);
      }
    }

    void initialize();
    return () => {
      active = false;
      initController.abort();
    };
  }, [
    authChecked,
    authUser,
    supabase,
    applyGpsCoordinates,
    fetchWeatherForLocation,
    loadSelectedOrFallbackLocation,
  ]);

  // Single managed geolocation watcher — ONLY runs when live GPS mode is active & permission is granted.
  useEffect(() => {
    if (!authChecked || !autoLocationEnabled || gpsPermission !== "granted") return;
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) return;

    let cancelled = false;
    let inFlightController: AbortController | null = null;

    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        if (cancelled) return;
        const { latitude, longitude } = position.coords;
        const now = Date.now();
        const prev = watcherLastFixRef.current;

        if (prev) {
          const movedKm = distanceKm(prev.latitude, prev.longitude, latitude, longitude);
          const elapsedMs = now - prev.timestamp;
          // Update only on meaningful location change (>= 1.5 km) or periodic refresh (>= 5 min).
          if (movedKm < 1.5 && elapsedMs < 300000) return;
        }

        inFlightController?.abort();
        inFlightController = new AbortController();

        try {
          await applyGpsCoordinates(latitude, longitude, inFlightController.signal);
        } catch {
          // Keep current valid location if a transient reverse-geocode hiccup occurs during watch
        }
      },
      (geoError) => {
        if (cancelled) return;
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setGpsPermission("denied");
          setAutoLocationEnabled(false);
          setAutoLocationPreference(false);
          setGpsBannerMessage(
            "Location permission was revoked. Continuing with your selected city."
          );
        }
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 }
    );

    return () => {
      cancelled = true;
      inFlightController?.abort();
      navigator.geolocation.clearWatch(watchId);
    };
  }, [authChecked, autoLocationEnabled, gpsPermission, applyGpsCoordinates]);

  // Clean up any in-flight weather request on unmount.
  useEffect(() => {
    return () => {
      weatherAbortRef.current?.abort();
    };
  }, []);

  const handleSelectCitySuggestion = useCallback(
    (place: CitySuggestion) => {
      setAutoLocationEnabled(false);
      setAutoLocationPreference(false);
      setGpsBannerMessage("");
      const labels = formatLocationLabels(place.name, place.region, place.country);
      saveCity(labels.fullLabel);
      recordGamificationEvent("search_city", { city: place.name });
      void fetchWeatherForLocation({
        latitude: place.latitude,
        longitude: place.longitude,
        city: place.name,
        region: place.region,
        country: place.country,
        source: "selected",
      });
    },
    [fetchWeatherForLocation, saveCity]
  );

  const handleSubmitCityQuery = useCallback(
    (term: string) => {
      setAutoLocationEnabled(false);
      setAutoLocationPreference(false);
      setGpsBannerMessage("");
      void loadWeatherByCityName(term, "selected");
    },
    [loadWeatherByCityName]
  );

  async function handleLogout() {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    router.push("/login");
  }

  const temperature = useCallback(
    (value: number) => Math.round(unit === "C" ? value : (value * 9) / 5 + 32),
    [unit]
  );

  const startVoiceSearch = () => {
    const win = window as SpeechRecognitionWindow;
    const SpeechRecognitionAPI = win.SpeechRecognition || win.webkitSpeechRecognition;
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
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        setAutoLocationEnabled(false);
        setAutoLocationPreference(false);
        setError("");
        void loadWeatherByCityName(spoken, "selected");
      }
    };
    recognition.start();
  };

  // Preserve all existing weather alert logic with structured titles, descriptions, severities, and timestamps.
  const weatherAlerts: WeatherNotificationItem[] = (() => {
    if (!data || !notificationsEnabled) return [];
    const stamp = updated || liveTime || "Just now";
    const list: WeatherNotificationItem[] = [];

    if (data.current.weather_code >= 95) {
      list.push({
        id: "thunderstorm",
        title: "Thunderstorm Warning",
        description: "Thunderstorm conditions are currently reported in this area. Seek shelter indoors.",
        severity: "critical",
        timestamp: stamp,
      });
    }
    if (data.current.wind_speed_10m >= 40) {
      list.push({
        id: "wind",
        title: "Strong Wind Advisory",
        description: `Sustained winds around ${Math.round(
          data.current.wind_speed_10m
        )} km/h. Secure loose outdoor objects.`,
        severity: "warning",
        timestamp: stamp,
      });
    }
    if (data.current.weather_code >= 71 && data.current.weather_code <= 86) {
      list.push({
        id: "snow",
        title: "Wintry Precipitation",
        description: "Snow or wintry precipitation is currently reported. Expect reduced visibility.",
        severity: "warning",
        timestamp: stamp,
      });
    }
    if (data.hourly.precipitation_probability.slice(0, 6).some((v) => v >= 70)) {
      const peakRain = Math.max(...data.hourly.precipitation_probability.slice(0, 6));
      list.push({
        id: "rain",
        title: "High Rain Probability",
        description: `Up to ${peakRain}% chance of rain in the next 6 hours. Carry an umbrella.`,
        severity: "advisory",
        timestamp: stamp,
      });
    }
    if ((data.daily.uv_index_max[0] ?? 0) >= 8) {
      list.push({
        id: "uv",
        title: "Very High UV Index",
        description: `Daily UV index reaches ${data.daily.uv_index_max[0].toFixed(
          1
        )}. Use sunscreen and limit midday sun exposure.`,
        severity: "advisory",
        timestamp: stamp,
      });
    }
    return list;
  })();

  const current = data?.current;
  const condition = current ? weatherInfo(current.weather_code, current.is_day) : null;
  const MainIcon = condition?.icon || CloudSun;
  const isOwner = authUser?.email?.toLowerCase() === "sardarmobeen681@gmail.com";
  const isLiveLocation = Boolean(data?.source === "gps" && autoLocationEnabled);
  const activeCityHeading = data ? data.fullLabel : "Detecting location...";

  const chartData = useMemo(
    () =>
      data?.hourly.time.slice(0, 24).map((time, i) => ({
        time: hourLabel(time),
        temp: temperature(data.hourly.temperature_2m[i]),
        rain: data.hourly.precipitation_probability[i],
      })) || [],
    [data, temperature]
  );

  const showLocationPromptBanner =
    Boolean(gpsBannerMessage) ||
    (!isLiveLocation && (gpsPermission === "prompt" || gpsPermission === "denied"));

  return (
    <main className="weather-shell min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <AppSidebar
          mobileOpen={mobileMenu}
          onCloseMobile={() => setMobileMenu(false)}
          isOwner={isOwner}
        />

        {/* Main dashboard content */}
        <section className="content px-3.5 py-4 sm:px-6 lg:px-9">
          {/* Responsive Header */}
          <header className="ww-dashboard-header mb-6 flex flex-col gap-4">
            {/* Top Row: Hamburger + Centered Mobile Welcome Heading + Action Controls */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid grid-cols-[40px_1fr_40px] items-center gap-2 lg:flex lg:items-center lg:gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenu((prev) => !prev)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[.06] text-slate-200 hover:bg-white/15 lg:hidden"
                  aria-label={mobileMenu ? "Close navigation menu" : "Open navigation menu"}
                  aria-expanded={mobileMenu}
                  aria-controls="ww-mobile-sidebar"
                >
                  <Menu size={20} />
                </button>

                <div className="min-w-0 text-center lg:text-left">
                  <div className="ww-date-label">
                    {todayLabel || "Detecting your local date…"}
                  </div>
                  <h1 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">
                    {authUser
                      ? `Welcome back, ${authUser.name || "there"}`
                      : "Welcome to WeatherWise 360"}
                  </h1>
                </div>

                {/* Spacer on mobile so Welcome heading stays optically centered */}
                <div className="h-10 w-10 lg:hidden" aria-hidden="true" />
              </div>

              {/* Action controls + Account panel */}
              <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    const nextUnit = unit === "C" ? "F" : "C";
                    setUnit(nextUnit);
                    if (authUser) {
                      const {
                        data: { user },
                      } = await supabase.auth.getUser();
                      if (user) {
                        const { error: updateErr } = await supabase
                          .from("profiles")
                          .update({ temperature_unit: nextUnit })
                          .eq("id", user.id);
                        if (updateErr) setError("Unit preference could not be saved.");
                      }
                    }
                  }}
                  aria-label={`Switch temperature unit to ${unit === "C" ? "Fahrenheit" : "Celsius"}`}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 bg-white/[.05] px-3 text-sm font-semibold text-slate-200 hover:bg-white/10"
                >
                  °{unit}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (data) {
                      void fetchWeatherForLocation({
                        latitude: data.latitude,
                        longitude: data.longitude,
                        city: data.city,
                        region: data.region,
                        country: data.country,
                        source: data.source,
                      });
                    }
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[.05] text-slate-200 hover:bg-white/10"
                  aria-label="Refresh weather"
                  title="Refresh weather"
                >
                  <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
                </button>

                <button
                  type="button"
                  onClick={startVoiceSearch}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[.05] text-slate-200 hover:bg-white/10"
                  aria-label="Voice city search"
                  title="Voice city search"
                >
                  <Mic size={17} />
                </button>

                <NotificationOverlay
                  alerts={weatherAlerts}
                  cityLabel={activeCityHeading}
                  notificationsEnabled={notificationsEnabled}
                />

                {authChecked &&
                  (authUser ? (
                    <div className="ww-account-card flex max-w-full items-center gap-2.5 rounded-xl px-3 py-1.5">
                      <div className="min-w-0 text-left sm:text-right">
                        <div className="max-w-[140px] truncate text-xs font-semibold text-white">
                          {authUser.name || authUser.email}
                        </div>
                        <div className="hidden max-w-[180px] truncate text-[10px] text-cyan-200/90 sm:block">
                          ✉ {authUser.email}
                        </div>
                        <div className="text-[9px] font-bold tracking-widest text-emerald-300">
                          ● CONNECTED
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="shrink-0 rounded-lg bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25"
                      >
                        Logout
                      </button>
                    </div>
                  ) : (
                    <a
                      href="/login"
                      className="inline-flex h-10 items-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white no-underline hover:bg-blue-500"
                    >
                      Login
                    </a>
                  ))}
              </div>
            </div>

            {/* Second Row: Live Clock, Location + City Search, Live Weather */}
            <div className="ww-live-info">
              <div className="ww-clock">
                <span>LOCAL TIME</span>
                <strong>{liveTime || "--:--:--"}</strong>
                <small>{data?.timezone || "Detecting timezone…"}</small>
              </div>

              <div className="ww-location ww-location-live">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`inline-block h-2 w-2 rounded-full ${
                        isLiveLocation
                          ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                          : "bg-sky-400"
                      }`}
                    />
                    {isLiveLocation ? "LIVE LOCATION (GPS)" : "SELECTED LOCATION"}
                  </span>
                  {gpsLoading && (
                    <span className="text-[10px] font-semibold text-sky-300">
                      Detecting GPS…
                    </span>
                  )}
                </div>
                <strong>{activeCityHeading}</strong>
                <div className="mt-1.5 w-full">
                  <CitySearch
                    onSelectCity={handleSelectCitySuggestion}
                    onSubmitQuery={handleSubmitCityQuery}
                    onUseMyLocation={handleUseMyLocation}
                    gpsLoading={gpsLoading}
                    autoLocationEnabled={isLiveLocation}
                    placeholder="Search any city worldwide..."
                    compact
                  />
                </div>
              </div>

              <div className="ww-temperature">
                <span>LIVE WEATHER</span>
                <strong>
                  {current ? `${temperature(current.temperature_2m)}°${unit}` : "Loading…"}
                </strong>
                <small>{condition?.label || "Current conditions"}</small>
              </div>
            </div>

            {/* Clear Location Permission Prompt / Status Bar */}
            {showLocationPromptBanner && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/25 bg-[#0b1b33]/90 px-4 py-3 text-xs text-slate-200 shadow-lg">
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  {gpsPermission === "denied" ? (
                    <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-300" />
                  ) : (
                    <Navigation size={16} className="mt-0.5 shrink-0 text-sky-300" />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-white">
                      {gpsPermission === "denied"
                        ? "GPS Location Permission Denied"
                        : "Enable Live GPS Location"}
                    </p>
                    <p className="mt-0.5 leading-5 text-slate-300">
                      {gpsBannerMessage ||
                        "Allow browser location access to automatically detect your real city, local clock, weather, and prayer times."}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={gpsLoading}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/40 bg-sky-500/20 px-3.5 py-2 text-xs font-bold text-sky-100 hover:bg-sky-500/30 disabled:opacity-60"
                  >
                    {gpsLoading ? (
                      <LoaderCircle size={14} className="animate-spin" />
                    ) : (
                      <Navigation size={14} />
                    )}
                    <span>{gpsPermission === "denied" ? "Retry GPS" : "Use My Location"}</span>
                  </button>
                  {gpsBannerMessage && (
                    <button
                      type="button"
                      onClick={() => setGpsBannerMessage("")}
                      aria-label="Dismiss location notice"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
            )}

            {isLiveLocation && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500/10 px-3.5 py-2 text-[11px] text-emerald-100">
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0 text-emerald-300" />
                  Live GPS active for <strong>{data?.fullLabel}</strong> — updates automatically when your location changes.
                </span>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={gpsLoading}
                  className="font-semibold text-emerald-200 underline hover:text-white"
                >
                  Refresh GPS
                </button>
              </div>
            )}
          </header>

          {/* Hero Section */}
          <section className="ww-premium-hero">
            <div className="ww-hero-globe" aria-hidden="true"></div>
            <div className="ww-hero-content">
              <div className="ww-hero-eyebrow">
                <span className="ww-live-dot"></span> GLOBAL WEATHER INTELLIGENCE
              </div>
              <div className="ww-hero-logo">
                <img
                  className="ww-hero-logo-image"
                  src="/weatherwise360-logo.svg"
                  alt="WeatherWise 360"
                />
                <span>
                  WEATHERWISE <b>360</b>
                </span>
              </div>
              <h2>Welcome{authUser?.name ? `, ${authUser.name}` : " to Your World"}.</h2>
              <h3>Explore the world. Understand the weather.</h3>
              <p>
                Your planet, live weather, forecasts and atmospheric insights — beautifully
                connected in one place.
              </p>
              <div className="ww-hero-actions">
                <a href="/globe">
                  Explore 3D Earth <span>↗</span>
                </a>
                <a href="/forecast">
                  View Forecast <span>↗</span>
                </a>
                <a href="/assistant">
                  Weather Assistant <span>↗</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIntroOpen(true)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-amber-300/35 bg-amber-400/10 px-4 py-2.5 text-xs font-bold tracking-wider text-amber-100 transition hover:bg-amber-400/20"
                >
                  <Film size={14} /> Watch 3.0 Intro
                </button>
              </div>
              <div className="ww-hero-credit">
                <span>✦ DESIGNED &amp; CREATED BY</span>
                <strong>SARDAR Mobeen</strong>
                <i>WEATHERWISE 360</i>
              </div>
            </div>
            <div className="ww-hero-side-note">
              <span>01 / 360</span>
              <span>ONE PLANET · ONE DASHBOARD</span>
            </div>
          </section>

          {/* Prominent Upper Quick-Access Strip: Live Qibla Compass & Weather Assistant */}
          {data && widgetPrefs.quickStrip && (
            <HomeQuickIntelligenceStrip
              latitude={data.latitude}
              longitude={data.longitude}
              cityLabel={data.fullLabel}
              temperatureText={current ? `${temperature(current.temperature_2m)}°${unit}` : undefined}
              conditionLabel={condition?.label}
            />
          )}

          {/* Launch Cards */}
          <section className="ww-launch-section">
            <div className="ww-section-heading">
              <div>
                <span>YOUR WEATHER UNIVERSE</span>
                <h2>Explore WeatherWise 360</h2>
              </div>
              <span className="ww-section-caption">ALL TOOLS IN ONE PLACE</span>
            </div>
            <div className="ww-launch-grid">
              <a href="/globe" className="ww-launch-card">
                <span className="ww-launch-icon">🌍</span>
                <b>3D Earth Explorer</b>
                <small>Mountains, lakes, dams &amp; islands</small>
                <i>↗</i>
              </a>
              <a href="/assistant" className="ww-launch-card">
                <span className="ww-launch-icon">🤖</span>
                <b>Weather Assistant</b>
                <small>AI &amp; live telemetry briefings</small>
                <i>↗</i>
              </a>
              <a href="/forecast" className="ww-launch-card">
                <span className="ww-launch-icon">🌤️</span>
                <b>World Forecast</b>
                <small>Hourly and daily outlook</small>
                <i>↗</i>
              </a>
              <a href="/maps" className="ww-launch-card">
                <span className="ww-launch-icon">🗺️</span>
                <b>Weather Maps</b>
                <small>Explore global conditions</small>
                <i>↗</i>
              </a>
              <a href="/air-quality" className="ww-launch-card">
                <span className="ww-launch-icon">🍃</span>
                <b>Air Quality</b>
                <small>Air and pollution insights</small>
                <i>↗</i>
              </a>
              <a href="/prayer-calendar" className="ww-launch-card ww-launch-gold">
                <span className="ww-launch-icon">🌙</span>
                <b>Prayer &amp; Hijri Calendar</b>
                <small>Prayer times and Islamic dates</small>
                <i>↗</i>
              </a>
              <a href="/astronomy" className="ww-launch-card">
                <span className="ww-launch-icon">✨</span>
                <b>Astronomy</b>
                <small>Sun, moon and sky</small>
                <i>↗</i>
              </a>
              <a href="/world-clock" className="ww-launch-card">
                <span className="ww-launch-icon">🕒</span>
                <b>World Clock</b>
                <small>Live time across the world</small>
                <i>↗</i>
              </a>
              <a href="/islamic" className="ww-launch-card ww-launch-gold">
                <span className="ww-launch-icon">🕌</span>
                <b>Islamic Center</b>
                <small>Quran, Adhan, Qibla &amp; Mosques</small>
                <i>↗</i>
              </a>
              <a href="/wallpapers" className="ww-launch-card">
                <span className="ww-launch-icon">🖼️</span>
                <b>Wallpapers Library</b>
                <small>High-res nature &amp; Pakistan scenes</small>
                <i>↗</i>
              </a>
              <a href="/games" className="ww-launch-card">
                <span className="ww-launch-icon">🎮</span>
                <b>Weather Games</b>
                <small>Play arcade &amp; earn Quest XP</small>
                <i>↗</i>
              </a>
              <a href="/history" className="ww-launch-card">
                <span className="ww-launch-icon">📈</span>
                <b>Climate History</b>
                <small>Historical weather insights</small>
                <i>↗</i>
              </a>
              <a href="/travel-planner" className="ww-launch-card">
                <span className="ww-launch-icon">✈️</span>
                <b>Travel Planner</b>
                <small>Plan around the weather</small>
                <i>↗</i>
              </a>
              <a href="/community" className="ww-launch-card">
                <span className="ww-launch-icon">👥</span>
                <b>Team &amp; Community</b>
                <small>Connect with the community</small>
                <i>↗</i>
              </a>
              <a href="/settings" className="ww-launch-card">
                <span className="ww-launch-icon">⚙️</span>
                <b>Personal Settings</b>
                <small>Manage your preferences</small>
                <i>↗</i>
              </a>
              <a href="/login" className="ww-launch-card">
                <span className="ww-launch-icon">👤</span>
                <b>Account &amp; Profile</b>
                <small>Sign in or create account</small>
                <i>↗</i>
              </a>
              {isOwner && (
                <a href="/admin" className="ww-launch-card ww-launch-admin">
                  <span className="ww-launch-icon">🛡️</span>
                  <b>Owner Admin Control</b>
                  <small>Users, roles and activity</small>
                  <i>↗</i>
                </a>
              )}
            </div>
          </section>

          {/* Saved Places */}
          {savedCities.length > 0 && (
            <section className="mb-6 rounded-2xl border border-white/[.07] bg-white/[.025] p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">My Places</h3>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Your saved cities · stored on this browser
                  </p>
                </div>
                <span className="text-xs text-blue-300">{savedCities.length} saved</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {savedCities.map((place) => (
                  <div
                    key={place}
                    className="flex items-center gap-1 rounded-xl border border-blue-400/15 bg-blue-400/[.06]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setAutoLocationEnabled(false);
                        setAutoLocationPreference(false);
                        setGpsBannerMessage("");
                        void loadWeatherByCityName(place, "selected");
                      }}
                      className="px-3 py-2 text-xs text-blue-100 hover:text-white"
                    >
                      📍 {place}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSavedCity(place)}
                      className="px-2 py-2 text-slate-400 hover:text-red-300"
                      aria-label={`Remove ${place}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Subtle Dashboard Widget Customizer */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Live Intelligence &amp; Lifestyle Widgets
            </span>
            <button
              type="button"
              onClick={() => setCustomizeOpen((v) => !v)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-white/12 bg-white/[.04] px-3 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-sky-400/40 hover:bg-white/[.08]"
            >
              <SlidersHorizontal size={13} /> Customize Widgets
            </button>
          </div>

          {customizeOpen && (
            <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-sky-400/20 bg-slate-950/75 p-3 text-xs backdrop-blur-md">
              {[
                { key: "quickStrip" as const, label: "Qibla & Assistant" },
                { key: "dailyWisdom" as const, label: "Daily Wisdom" },
                { key: "prayerTimes" as const, label: "Prayer Times & Adhan" },
                { key: "forecast7Day" as const, label: "7-Day Forecast" },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleWidgetPref(item.key)}
                  className={`min-h-[34px] rounded-xl border px-3 py-1.5 font-semibold transition ${
                    widgetPrefs[item.key]
                      ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-100"
                      : "border-white/10 bg-white/[.03] text-slate-400"
                  }`}
                >
                  {widgetPrefs[item.key] ? "✓ " : "+ "}
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {widgetPrefs.dailyWisdom && <DailyWisdom />}

          {data && widgetPrefs.prayerTimes && (
            <PrayerTimesWidget
              latitude={data.latitude}
              longitude={data.longitude}
              city={data.fullLabel}
              timezone={data.timezone}
            />
          )}

          {error && (
            <div className="mb-5 rounded-xl border border-red-400/25 bg-red-500/10 p-4 text-sm text-red-200">
              {error}
            </div>
          )}

          {loading && !data ? (
            <div className="panel flex min-h-[380px] items-center justify-center">
              <div className="text-center">
                <LoaderCircle className="mx-auto mb-3 animate-spin text-blue-400" size={34} />
                <p className="text-sm text-slate-400">Loading live weather data...</p>
              </div>
            </div>
          ) : data && current ? (
            <>
              <div className="panel relative mb-5 overflow-hidden p-5 sm:p-8">
                <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
                <div className="relative flex flex-wrap items-start justify-between gap-5">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-slate-300">
                      <MapPin size={15} className="text-blue-400" />
                      <span>{data.fullLabel}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          isLiveLocation
                            ? "border border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                            : "border border-sky-400/30 bg-sky-500/15 text-sky-200"
                        }`}
                      >
                        {isLiveLocation ? "Live Location" : "Selected Location"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      {data.timezone} · Live weather
                    </div>
                    <div className="mt-7 flex items-center gap-4">
                      <MainIcon size={76} strokeWidth={1.3} className="text-amber-300" />
                      <div>
                        <div className="text-6xl font-light tracking-tighter text-white sm:text-7xl">
                          {temperature(current.temperature_2m)}°
                        </div>
                        <div className="mt-1 text-sm text-slate-300">{condition?.label}</div>
                      </div>
                    </div>
                    <p className="mt-5 text-sm text-slate-400">
                      Feels like{" "}
                      <span className="font-semibold text-white">
                        {temperature(current.apparent_temperature)}°
                      </span>{" "}
                      · Updated {updated || "just now"}
                    </p>
                  </div>
                  <div className="w-full min-w-[190px] rounded-2xl border border-white/[.07] bg-white/[.035] p-4 sm:w-auto">
                    <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Location details
                    </div>
                    <div className="mb-2 flex justify-between gap-4 text-xs">
                      <span className="text-slate-400">Latitude</span>
                      <span>{data.latitude.toFixed(4)}°</span>
                    </div>
                    <div className="mb-2 flex justify-between gap-4 text-xs">
                      <span className="text-slate-400">Longitude</span>
                      <span>{data.longitude.toFixed(4)}°</span>
                    </div>
                    <div className="flex justify-between gap-4 text-xs">
                      <span className="text-slate-400">Timezone</span>
                      <span className="max-w-[140px] truncate">{data.timezone}</span>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs text-emerald-300">
                      <Activity size={14} /> Live data connected
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {
                    label: "Humidity",
                    value: `${current.relative_humidity_2m}%`,
                    sub: "Relative humidity",
                    icon: Droplets,
                  },
                  {
                    label: "Wind speed",
                    value: `${Math.round(current.wind_speed_10m)} km/h`,
                    sub: `Direction ${compass(current.wind_direction_10m)}`,
                    icon: Wind,
                  },
                  {
                    label: "Pressure",
                    value: `${Math.round(current.surface_pressure)} hPa`,
                    sub: "Surface pressure",
                    icon: Gauge,
                  },
                  {
                    label: "Precipitation",
                    value: `${current.precipitation} mm`,
                    sub: "Current amount",
                    icon: Umbrella,
                  },
                ].map((item) => (
                  <div className="metric-card" key={item.label}>
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-xs text-slate-400">{item.label}</span>
                      <div className="metric-icon">
                        <item.icon size={18} />
                      </div>
                    </div>
                    <div className="text-2xl font-semibold text-white">{item.value}</div>
                    <div className="mt-1 text-[11px] text-slate-500">{item.sub}</div>
                  </div>
                ))}
              </div>

              <div className="mb-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.55fr_1fr]">
                <div className="panel p-5 sm:p-6">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-semibold text-white">Temperature forecast</h2>
                      <p className="mt-1 text-xs text-slate-500">Next 24 hours · °{unit}</p>
                    </div>
                    <span className="rounded-lg bg-blue-400/10 px-3 py-1.5 text-xs text-blue-300">
                      Hourly outlook
                    </span>
                  </div>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#718bff" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#718bff" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
                        <XAxis
                          dataKey="time"
                          tick={{ fill: "#7f8ca4", fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          interval={3}
                        />
                        <YAxis
                          tick={{ fill: "#7f8ca4", fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          width={35}
                        />
                        <Tooltip
                          contentStyle={{
                            background: "#111a2b",
                            border: "1px solid #29364d",
                            borderRadius: 12,
                            color: "#fff",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="temp"
                          stroke="#8ba1ff"
                          strokeWidth={2.5}
                          fill="url(#tempFill)"
                          name={`Temperature °${unit}`}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[.07] pt-4 sm:grid-cols-6">
                    {data.hourly.time.slice(0, 6).map((time, i) => (
                      <div className="text-center" key={time}>
                        <div className="text-[10px] text-slate-500">{hourLabel(time)}</div>
                        <div className="my-2 flex justify-center text-blue-300">
                          <CloudSun size={18} />
                        </div>
                        <div className="text-sm font-semibold">
                          {temperature(data.hourly.temperature_2m[i])}°
                        </div>
                        <div className="mt-1 text-[10px] text-slate-500">
                          {data.hourly.precipitation_probability[i]}% rain
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="panel p-5 sm:p-6">
                  <div className="mb-5">
                    <h2 className="font-semibold text-white">Weather conditions</h2>
                    <p className="mt-1 text-xs text-slate-500">Environmental indicators</p>
                  </div>
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="metric-icon">
                          <Eye size={18} />
                        </div>
                        <div>
                          <div className="text-sm">Daylight status</div>
                          <div className="text-xs text-slate-500">
                            {current.is_day ? "Sun is above horizon" : "Night time"}
                          </div>
                        </div>
                      </div>
                      <span className="text-sm text-slate-300">
                        {current.is_day ? "Day" : "Night"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="metric-icon">
                          <Compass size={18} />
                        </div>
                        <div>
                          <div className="text-sm">Wind direction</div>
                          <div className="text-xs text-slate-500">Compass heading</div>
                        </div>
                      </div>
                      <span className="text-sm text-slate-300">
                        {compass(current.wind_direction_10m)} ·{" "}
                        {Math.round(current.wind_direction_10m)}°
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="metric-icon">
                          <Sun size={18} />
                        </div>
                        <div>
                          <div className="text-sm">UV index</div>
                          <div className="text-xs text-slate-500">Daily maximum</div>
                        </div>
                      </div>
                      <span className="text-sm text-slate-300">
                        {data.daily.uv_index_max[0].toFixed(1)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="metric-icon">
                          <Sunrise size={18} />
                        </div>
                        <div>
                          <div className="text-sm">Sunrise</div>
                          <div className="text-xs text-slate-500">Local time</div>
                        </div>
                      </div>
                      <span className="text-sm text-slate-300">
                        {data.daily.sunrise[0].slice(11, 16)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="metric-icon">
                          <Sunset size={18} />
                        </div>
                        <div>
                          <div className="text-sm">Sunset</div>
                          <div className="text-xs text-slate-500">Local time</div>
                        </div>
                      </div>
                      <span className="text-sm text-slate-300">
                        {data.daily.sunset[0].slice(11, 16)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-6 rounded-xl border border-blue-400/10 bg-blue-400/[.06] p-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-blue-200">
                      <Sparkles size={15} /> Weather insight
                    </div>
                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      {current.relative_humidity_2m > 75
                        ? "Humidity is elevated. Consider breathable clothing and stay hydrated."
                        : current.wind_speed_10m > 25
                        ? "Wind conditions are breezy. Secure loose outdoor objects."
                        : "Conditions are available for your planning. Check the hourly outlook before outdoor activities."}
                    </p>
                  </div>
                </div>
              </div>

              {widgetPrefs.forecast7Day && (
                <div className="panel mb-5 p-5 sm:p-6">
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h2 className="font-semibold text-white">7-day forecast</h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Daily weather outlook for {data.displayName}
                      </p>
                    </div>
                    <CalendarDays className="text-slate-500" size={19} />
                  </div>
                  {data.daily.time.slice(0, 7).map((date, i) => {
                    const Info = weatherInfo(data.daily.weather_code[i]).icon;
                    return (
                      <div className="forecast-item" key={date}>
                        <div>
                          <div className="text-sm font-medium text-slate-200">
                            {dayName(date, i)}
                          </div>
                          <div className="mt-1 text-[10px] text-slate-500">
                            {shortDateLabel(date)}
                          </div>
                        </div>
                        <Info size={22} className="text-blue-300" />
                        <div className="text-xs text-slate-400">
                          {data.daily.precipitation_probability_max[i]}% rain
                        </div>
                        <div className="text-right text-sm">
                          <span className="font-semibold text-white">
                            {temperature(data.daily.temperature_2m_max[i])}°
                          </span>
                          <span className="ml-2 text-slate-500">
                            {temperature(data.daily.temperature_2m_min[i])}°
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : null}

          <InstallAppBanner variant="banner" />

          <footer className="ww-creator-footer">
            <div className="ww-creator-divider">
              <span></span>
              <i>✦</i>
              <span></span>
            </div>
            <div className="ww-creator-signature">
              <div className="ww-creator-emblem">
                <div className="ww-emblem-orbit"></div>
                <div className="ww-emblem-core">SM</div>
                <span className="ww-emblem-star">✦</span>
              </div>
              <div className="ww-creator-name">
                SARDAR <b>MOBEEN</b>
              </div>
              <div className="ww-creator-role">
                FOUNDER <span>✧</span> CREATOR
              </div>
              <div className="ww-creator-credit">
                DESIGNED &amp; CREATED BY <strong>SARDAR MOBEEN</strong> · MOBEEN DIGITAL SOLUTIONS
              </div>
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
      <CinematicIntroModal open={introOpen} onClose={() => setIntroOpen(false)} />
    </main>
  );
}
