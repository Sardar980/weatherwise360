"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  LoaderCircle,
  MapPin,
  MoonStar,
  Navigation,
  Sun,
  Sunrise,
} from "lucide-react";
import PrayerTimesWidget from "@/components/PrayerTimesWidget";
import {
  ActiveLocation,
  FALLBACK_LOCATION,
  LOCATION_CHANGE_EVENT,
  buildActiveLocation,
  getInitialPageLocation,
  reverseGeocodeCoordinates,
  saveActiveLocation,
} from "@/lib/location";
import {
  CALCULATION_METHODS,
  DEFAULT_PRAYER_PREFS,
  getDatePartsInTimezone,
  loadPrayerPreferences,
  normalizePrayerTime,
  savePrayerPreferences,
} from "@/lib/prayer";

const MONTHS = [
  "Muharram",
  "Safar",
  "Rabi al-Awwal",
  "Rabi al-Thani",
  "Jumada al-Awwal",
  "Jumada al-Thani",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhul Qa'dah",
  "Dhul Hijjah",
];

type HijriDayEntry = {
  date: {
    hijri: { day: string; month: { number: number; en: string }; year: string };
    gregorian: { day: string; date: string; month: { en: string } };
  };
};

export default function PrayerCalendarPage() {
  const [location, setLocation] = useState<ActiveLocation>(FALLBACK_LOCATION);
  const [ready, setReady] = useState(false);
  const [method, setMethod] = useState<number>(DEFAULT_PRAYER_PREFS.method);
  const [school, setSchool] = useState<0 | 1>(DEFAULT_PRAYER_PREFS.school);
  const [sunrise, setSunrise] = useState("--:--");
  const [sunset, setSunset] = useState("--:--");
  const [hijri, setHijri] = useState<{
    year: string;
    month: { number: number; en: string };
    day: string;
  } | null>(null);
  const [year, setYear] = useState("");
  const [month, setMonth] = useState(1);
  const [days, setDays] = useState<HijriDayEntry[]>([]);
  const [busy, setBusy] = useState(true);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const initial = getInitialPageLocation();
      const prefs = loadPrayerPreferences();
      setLocation(initial);
      setMethod(prefs.method);
      setSchool(prefs.school);
      setReady(true);
    });

    const onLocationChange = (event: Event) => {
      const detail = (event as CustomEvent<ActiveLocation>).detail;
      if (detail) setLocation(detail);
    };
    window.addEventListener(LOCATION_CHANGE_EVENT, onLocationChange);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(LOCATION_CHANGE_EVENT, onLocationChange);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    let live = true;

    async function loadToday() {
      setBusy(true);
      setError("");
      try {
        const parts = getDatePartsInTimezone(new Date(), location.timezone);
        const params = new URLSearchParams({
          latitude: String(location.latitude),
          longitude: String(location.longitude),
          method: String(method),
          school: String(school),
        });
        if (location.timezone && location.timezone !== "auto") {
          params.set("timezonestring", location.timezone);
        }

        const r = await fetch(
          `https://api.aladhan.com/v1/timings/${parts.aladhanDate}?${params.toString()}`,
          { signal: controller.signal }
        );
        const j = await r.json();
        if (!r.ok || j.code !== 200) throw new Error("Prayer times are temporarily unavailable.");
        if (!live) return;

        setSunrise(normalizePrayerTime(j.data.timings?.Sunrise));
        setSunset(normalizePrayerTime(j.data.timings?.Sunset));
        const h = j.data.date.hijri;
        setHijri(h);
        setYear(h.year);
        setMonth(Number(h.month.number));
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        if (live) setError(e instanceof Error ? e.message : "Could not load prayer times.");
      } finally {
        if (live) setBusy(false);
      }
    }

    void loadToday();
    return () => {
      live = false;
      controller.abort();
    };
  }, [location.latitude, location.longitude, location.timezone, method, school, ready]);

  useEffect(() => {
    if (!year || !ready) return;
    const controller = new AbortController();
    let live = true;

    async function loadMonth() {
      try {
        const params = new URLSearchParams({
          latitude: String(location.latitude),
          longitude: String(location.longitude),
          method: String(method),
          school: String(school),
        });
        const r = await fetch(
          `https://api.aladhan.com/v1/hijriCalendar/${year}/${month}?${params.toString()}`,
          { signal: controller.signal }
        );
        const j = await r.json();
        if (live && j.code === 200) setDays((j.data || []) as HijriDayEntry[]);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        if (live) setDays([]);
      }
    }

    void loadMonth();
    return () => {
      live = false;
      controller.abort();
    };
  }, [year, month, location.latitude, location.longitude, method, school, ready]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      return;
    }
    setGpsBusy(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const place = await reverseGeocodeCoordinates(latitude, longitude);
          const next = buildActiveLocation({
            city: place.city,
            region: place.region,
            country: place.country,
            latitude,
            longitude,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || location.timezone,
            source: "gps",
          });
          setLocation(next);
          saveActiveLocation(next);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not resolve city name for your GPS coordinates."
          );
        } finally {
          setGpsBusy(false);
        }
      },
      (geoError) => {
        setGpsBusy(false);
        setError(
          geoError.code === geoError.PERMISSION_DENIED
            ? "Location permission was denied. Showing your saved location instead."
            : "Current GPS location could not be detected."
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  return (
    <main className="weather-shell min-h-screen p-4 sm:p-7">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-blue-200 no-underline hover:text-white"
        >
          <ArrowLeft size={16} /> Back to WeatherWise 360
        </Link>

        <section className="panel relative mb-6 overflow-hidden p-6 sm:p-9">
          <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[2px] text-amber-200">
                <MoonStar size={17} /> ISLAMIC LIFE &amp; CALENDAR
              </div>
              <h1 className="text-3xl font-bold text-white sm:text-5xl">
                Prayer Times &amp; Hijri Calendar
              </h1>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-300">
                <MapPin size={15} className="text-amber-300" />
                <span>{location.fullLabel}</span>
                <span className="rounded-full border border-white/15 bg-white/[.05] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-200">
                  {location.source === "gps" ? "Live Location" : "Selected Location"}
                </span>
              </p>
              {hijri && (
                <p className="mt-4 text-lg font-semibold text-amber-200">
                  {hijri.day} {hijri.month.en} {hijri.year} AH
                </p>
              )}
              <p className="mt-2 text-xs text-slate-400">
                Created by Sardar Mobeen · WeatherWise 360
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={gpsBusy}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-300/35 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 disabled:opacity-60"
              >
                {gpsBusy ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <Navigation size={14} />
                )}
                <span>{gpsBusy ? "Locating..." : "Use My Location"}</span>
              </button>
              <select
                aria-label="Prayer calculation method"
                value={method}
                onChange={(e) => {
                  const nextMethod = Number(e.target.value);
                  setMethod(nextMethod);
                  const current = loadPrayerPreferences();
                  savePrayerPreferences({ ...current, method: nextMethod });
                }}
                className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-xs text-white"
              >
                {CALCULATION_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-5 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {/* Full interactive Prayer Times, Countdown, Adhan Audio & Reminders widget */}
        <PrayerTimesWidget
          latitude={location.latitude}
          longitude={location.longitude}
          city={location.fullLabel}
          timezone={location.timezone}
        />

        <div className="mb-6 grid grid-cols-2 gap-3">
          <div className="panel flex items-center gap-3 p-4">
            <Sunrise className="text-amber-300" />
            <div>
              <div className="text-xs text-slate-400">Sunrise</div>
              <b className="text-white">{sunrise}</b>
            </div>
          </div>
          <div className="panel flex items-center gap-3 p-4">
            <Sun className="text-orange-300" />
            <div>
              <div className="text-xs text-slate-400">Sunset</div>
              <b className="text-white">{sunset}</b>
            </div>
          </div>
        </div>

        {busy && (
          <p className="mb-4 text-xs text-blue-200">
            <Clock3 size={13} className="mr-1 inline animate-pulse" /> Loading live Hijri calendar…
          </p>
        )}

        <section className="panel p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-amber-200">
                <CalendarDays size={18} />
                <h2 className="text-xl font-bold text-white">Hijri Calendar</h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">Browse all twelve Hijri months</p>
            </div>
            <select
              aria-label="Hijri month"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
            >
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="mb-3 text-sm font-semibold text-amber-100">
            {MONTHS[month - 1]} {year} AH
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 sm:gap-2">
            {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {days.map((d, i) => {
              const offset =
                (new Date(
                  d.date.gregorian.date.split("-").reverse().join("-") + "T12:00:00"
                ).getDay() +
                  6) %
                7;
              return (
                <div
                  key={`${d.date.gregorian.date}-${i}`}
                  style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
                  className="min-h-[64px] rounded-xl border border-white/[.07] bg-white/[.025] p-1 text-center sm:p-2"
                >
                  <div className="text-sm font-bold text-white">{d.date.hijri.day}</div>
                  <div className="mt-1 text-[9px] text-slate-500">
                    {d.date.gregorian.day} {d.date.gregorian.month.en.slice(0, 3)}
                  </div>
                </div>
              );
            })}
          </div>
          {!days.length && (
            <p className="py-8 text-center text-sm text-slate-400">Loading Hijri calendar dates…</p>
          )}
          <p className="mt-5 text-[10px] leading-5 text-slate-500">
            Prayer calculations and Hijri calendar data are provided by AlAdhan. Local moon-sighting announcements may differ by one day.
          </p>
        </section>

        <footer className="py-6 text-center text-xs text-slate-500">
          WeatherWise 360 · Created by Sardar Mobeen
        </footer>
      </div>
    </main>
  );
}
