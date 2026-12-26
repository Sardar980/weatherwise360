"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  LoaderCircle,
  MapPin,
  Maximize2,
  MoonStar,
  Navigation,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  ExternalLink,
  CheckCircle2,
  Info,
  SkipBack,
  SkipForward,
  CalendarDays,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import PrayerTimesWidget from "@/components/PrayerTimesWidget";
import {
  ActiveLocation,
  FALLBACK_LOCATION,
  LOCATION_CHANGE_EVENT,
  buildActiveLocation,
  distanceKm,
  getInitialPageLocation,
  reverseGeocodeCoordinates,
  saveActiveLocation,
} from "@/lib/location";
import {
  ADHAN_LIBRARY,
  AUTHENTIC_DUAS,
  DEFAULT_ADHAN_PREFS,
  QURAN_RECITERS,
  TASBEEH_PRESETS,
  AdhanSelectionPrefs,
  computeQibla,
  getAdhanTrackById,
  loadAdhanPrefs,
  saveAdhanPrefs,
} from "@/lib/islamic";
import { getDatePartsInTimezone, normalizePrayerTime } from "@/lib/prayer";

type IslamicTab = "quran" | "adhan" | "qibla" | "tasbeeh" | "duas" | "mosques";

type SurahSummary = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
};

type AyahView = {
  number: number;
  numberInSurah: number;
  surahName?: string;
  arabic: string;
  english: string;
  urdu: string;
  audio: string;
};

type MosqueResult = {
  id: number;
  name: string;
  lat: number;
  lon: number;
  distanceKm: number;
  address: string;
};

const TASBEEH_STORAGE_KEY = "ww360-tasbeeh-v1";
const QURAN_BOOKMARK_KEY = "ww360-quran-bookmark-v1";
const PRAYER_TRACKER_KEY = "ww360-prayer-tracker-v1";

type DeviceOrientationWithWebkit = DeviceOrientationEvent & {
  webkitCompassHeading?: number;
};

type DeviceOrientationConstructor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

export default function IslamicCenterPage() {
  const [tab, setTab] = useState<IslamicTab>("quran");
  const [location, setLocation] = useState<ActiveLocation>(FALLBACK_LOCATION);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState("");

  // Quran Reader state (114 Surahs & 30 Juz)
  const [quranMode, setQuranMode] = useState<"surah" | "juz">("surah");
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [surahSearch, setSurahSearch] = useState("");
  const [ayahSearch, setAyahSearch] = useState("");
  const [selectedSurah, setSelectedSurah] = useState(1);
  const [selectedJuz, setSelectedJuz] = useState(1);
  const [lastBookmark, setLastBookmark] = useState<{ surah: number; ayah?: number } | null>(null);
  const [reciter, setReciter] = useState(QURAN_RECITERS[0].id);
  const [showEnglish, setShowEnglish] = useState(true);
  const [showUrdu, setShowUrdu] = useState(true);
  const [ayahs, setAyahs] = useState<AyahView[]>([]);
  const [quranLoading, setQuranLoading] = useState(true);
  const [quranError, setQuranError] = useState("");
  const [playingAyahIdx, setPlayingAyahIdx] = useState<number | null>(null);
  const [quranMuted, setQuranMuted] = useState(false);
  const [quranVolume, setQuranVolume] = useState(0.85);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [repeatAyah, setRepeatAyah] = useState(false);
  const quranAudioRef = useRef<HTMLAudioElement | null>(null);

  // Adhan Library state (12 verified Public Domain / CC0 tracks + Fajr/Regular saved preferences)
  const [selectedAdhanId, setSelectedAdhanId] = useState(ADHAN_LIBRARY[0].id);
  const [adhanPrefs, setAdhanPrefs] = useState<AdhanSelectionPrefs>(DEFAULT_ADHAN_PREFS);
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [adhanVolume, setAdhanVolume] = useState(0.85);
  const [adhanMuted, setAdhanMuted] = useState(false);
  const [adhanNotice, setAdhanNotice] = useState("");
  const adhanAudioRef = useRef<HTMLAudioElement | null>(null);

  // Daily 5-Prayer Tracker (persisted by date)
  const [todayDateKey, setTodayDateKey] = useState("");
  const [completedPrayers, setCompletedPrayers] = useState<Record<string, boolean>>({});

  // Qibla Compass state (inline + full-screen)
  const [qiblaFullscreen, setQiblaFullscreen] = useState(false);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [compassStatus, setCompassStatus] = useState(
    "On mobile phones, tap Enable Live Compass to rotate with your device's magnetometer."
  );
  const [compassActive, setCompassActive] = useState(false);

  // Digital Tasbeeh state
  const [presetId, setPresetId] = useState(TASBEEH_PRESETS[0].id);
  const [tasbeehCount, setTasbeehCount] = useState(0);
  const [tasbeehTarget, setTasbeehTarget] = useState(33);
  const [tasbeehLifetime, setTasbeehLifetime] = useState(0);

  // Duas filter & Ramadan Sehri/Iftar
  const [duaCategory, setDuaCategory] = useState<string>("all");
  const [ramadanTimings, setRamadanTimings] = useState<{
    fajr: string;
    maghrib: string;
    hijriText: string;
    isRamadan: boolean;
  } | null>(null);

  // Nearby Mosques Finder (Overpass API)
  const [mosqueRadiusKm, setMosqueRadiusKm] = useState(5);
  const [mosques, setMosques] = useState<MosqueResult[]>([]);
  const [mosquesLoading, setMosquesLoading] = useState(false);
  const [mosquesError, setMosquesError] = useState("");
  const [mosquesQueried, setMosquesQueried] = useState(false);

  // Hydrate location, URL tab/fullscreen params, Adhan prefs, Prayer tracker, Tasbeeh, and Quran bookmark
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setLocation(getInitialPageLocation());
      const loadedAdhan = loadAdhanPrefs();
      setAdhanPrefs(loadedAdhan);
      setSelectedAdhanId(loadedAdhan.regularTrackId);

      // Handle deep-link ?tab=qibla&fullscreen=1 from Home Qibla widget
      const params = new URLSearchParams(window.location.search);
      const qTab = params.get("tab") as IslamicTab | null;
      if (qTab && ["quran", "adhan", "qibla", "tasbeeh", "duas", "mosques"].includes(qTab)) {
        setTab(qTab);
      }
      if (params.get("fullscreen") === "1" && qTab === "qibla") {
        setQiblaFullscreen(true);
      }

      const isoToday = new Date().toISOString().slice(0, 10);
      setTodayDateKey(isoToday);

      try {
        const savedTasbeeh = JSON.parse(localStorage.getItem(TASBEEH_STORAGE_KEY) || "{}");
        if (typeof savedTasbeeh.count === "number") setTasbeehCount(savedTasbeeh.count);
        if (typeof savedTasbeeh.target === "number") setTasbeehTarget(savedTasbeeh.target);
        if (typeof savedTasbeeh.lifetime === "number") setTasbeehLifetime(savedTasbeeh.lifetime);
        if (typeof savedTasbeeh.presetId === "string") setPresetId(savedTasbeeh.presetId);

        const savedBookmark = JSON.parse(localStorage.getItem(QURAN_BOOKMARK_KEY) || "{}");
        if (typeof savedBookmark.surah === "number" && savedBookmark.surah >= 1 && savedBookmark.surah <= 114) {
          setSelectedSurah(savedBookmark.surah);
          setLastBookmark({ surah: savedBookmark.surah, ayah: savedBookmark.ayah });
        }

        const savedTracker = JSON.parse(localStorage.getItem(PRAYER_TRACKER_KEY) || "{}");
        if (savedTracker.date === isoToday && savedTracker.prayers) {
          setCompletedPrayers(savedTracker.prayers);
        }
      } catch {
        // Ignore storage errors
      }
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
    if (quranAudioRef.current) {
      quranAudioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed, playingAyahIdx]);

  const togglePrayerLogged = (prayerName: string) => {
    setCompletedPrayers((prev) => {
      const next = { ...prev, [prayerName]: !prev[prayerName] };
      try {
        localStorage.setItem(
          PRAYER_TRACKER_KEY,
          JSON.stringify({ date: todayDateKey || "today", prayers: next })
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const stepAdhan = (delta: number) => {
    const idx = ADHAN_LIBRARY.findIndex((t) => t.id === selectedAdhanId);
    const nextIdx = (idx + delta + ADHAN_LIBRARY.length) % ADHAN_LIBRARY.length;
    setSelectedAdhanId(ADHAN_LIBRARY[nextIdx].id);
    setAdhanPlaying(false);
    setAdhanNotice("");
    if (adhanAudioRef.current) {
      adhanAudioRef.current.pause();
      adhanAudioRef.current.currentTime = 0;
    }
  };

  const updateSavedAdhan = (slot: "regularTrackId" | "fajrTrackId", trackId: string) => {
    const next: AdhanSelectionPrefs = { ...adhanPrefs, [slot]: trackId };
    setAdhanPrefs(next);
    saveAdhanPrefs(next);
    const track = getAdhanTrackById(trackId);
    setAdhanNotice(
      slot === "fajrTrackId"
        ? `Saved "${track.title}" as your Fajr Adhan.`
        : `Saved "${track.title}" as your Regular Prayers Adhan.`
    );
  };

  // Load full list of 114 Surahs once from AlQuran.cloud
  useEffect(() => {
    const controller = new AbortController();
    fetch("https://api.alquran.cloud/v1/surah", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load Surah index");
        return r.json();
      })
      .then((json) => {
        if (json.code === 200 && Array.isArray(json.data)) {
          setSurahs(json.data as SurahSummary[]);
        }
      })
      .catch(() => {
        // Handled when loading individual surah
      });
    return () => controller.abort();
  }, []);

  // Load selected Surah (with Arabic + Sahih English + Jalandhry Urdu + Reciter Audio) OR Juz
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadQuranContent() {
      setQuranLoading(true);
      setQuranError("");
      setPlayingAyahIdx(null);
      if (quranAudioRef.current) {
        quranAudioRef.current.pause();
      }

      try {
        if (quranMode === "surah") {
          const url = `https://api.alquran.cloud/v1/surah/${selectedSurah}/editions/quran-uthmani,en.sahih,ur.jalandhry,${encodeURIComponent(
            reciter
          )}`;
          const res = await fetch(url, { signal: controller.signal });
          if (!res.ok) throw new Error("Quran API is temporarily unavailable.");
          const json = await res.json();
          if (!active) return;
          if (json.code !== 200 || !Array.isArray(json.data) || json.data.length < 4) {
            throw new Error("Could not load Surah editions.");
          }

          const arabicList = json.data[0].ayahs as Array<{ number: number; numberInSurah: number; text: string }>;
          const enList = json.data[1].ayahs as Array<{ text: string }>;
          const urList = json.data[2].ayahs as Array<{ text: string }>;
          const audioList = json.data[3].ayahs as Array<{ audio?: string }>;

          const merged: AyahView[] = arabicList.map((a, idx) => ({
            number: a.number,
            numberInSurah: a.numberInSurah,
            arabic: a.text,
            english: enList[idx]?.text || "",
            urdu: urList[idx]?.text || "",
            audio: audioList[idx]?.audio || "",
          }));

          setAyahs(merged);
          try {
            localStorage.setItem(QURAN_BOOKMARK_KEY, JSON.stringify({ surah: selectedSurah }));
          } catch {
            // Ignore
          }
        } else {
          const [arRes, enRes, urRes] = await Promise.all([
            fetch(`https://api.alquran.cloud/v1/juz/${selectedJuz}/quran-uthmani`, {
              signal: controller.signal,
            }),
            fetch(`https://api.alquran.cloud/v1/juz/${selectedJuz}/en.sahih`, {
              signal: controller.signal,
            }),
            fetch(`https://api.alquran.cloud/v1/juz/${selectedJuz}/ur.jalandhry`, {
              signal: controller.signal,
            }),
          ]);
          if (!arRes.ok) throw new Error("Could not load Juz text.");
          const [arJson, enJson, urJson] = await Promise.all([
            arRes.json(),
            enRes.ok ? enRes.json() : Promise.resolve(null),
            urRes.ok ? urRes.json() : Promise.resolve(null),
          ]);
          if (!active) return;

          const arAyahs = (arJson?.data?.ayahs || []) as Array<{
            number: number;
            numberInSurah: number;
            text: string;
            surah?: { englishName?: string };
          }>;
          const enAyahs = (enJson?.data?.ayahs || []) as Array<{ text: string }>;
          const urAyahs = (urJson?.data?.ayahs || []) as Array<{ text: string }>;

          setAyahs(
            arAyahs.map((a, idx) => ({
              number: a.number,
              numberInSurah: a.numberInSurah,
              surahName: a.surah?.englishName,
              arabic: a.text,
              english: enAyahs[idx]?.text || "",
              urdu: urAyahs[idx]?.text || "",
              audio: `https://cdn.islamic.network/quran/audio/128/${reciter}/${a.number}.mp3`,
            }))
          );
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (active) {
          setQuranError(err instanceof Error ? err.message : "Could not load Quran content.");
        }
      } finally {
        if (active) setQuranLoading(false);
      }
    }

    void loadQuranContent();
    return () => {
      active = false;
      controller.abort();
    };
  }, [quranMode, selectedSurah, selectedJuz, reciter]);

  // Load Hijri & Ramadan Sehri/Iftar timings for current active location
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    async function loadRamadanInfo() {
      try {
        const parts = getDatePartsInTimezone(new Date(), location.timezone);
        const res = await fetch(
          `https://api.aladhan.com/v1/timings/${parts.aladhanDate}?latitude=${location.latitude}&longitude=${location.longitude}&method=1`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const json = await res.json();
        if (!active || json.code !== 200) return;
        const h = json.data?.date?.hijri;
        const t = json.data?.timings;
        setRamadanTimings({
          fajr: normalizePrayerTime(t?.Fajr),
          maghrib: normalizePrayerTime(t?.Maghrib),
          hijriText: h ? `${h.day} ${h.month?.en} ${h.year} AH` : "",
          isRamadan: Number(h?.month?.number) === 9,
        });
      } catch {
        // Optional enrichment
      }
    }
    void loadRamadanInfo();
    return () => {
      active = false;
      controller.abort();
    };
  }, [location.latitude, location.longitude, location.timezone]);

  // Sync Quran audio volume/mute
  useEffect(() => {
    const audio = quranAudioRef.current;
    if (!audio) return;
    audio.volume = quranMuted ? 0 : quranVolume;
    audio.muted = quranMuted;
  }, [quranMuted, quranVolume]);

  // Sync Adhan audio volume/mute
  useEffect(() => {
    const audio = adhanAudioRef.current;
    if (!audio) return;
    audio.volume = adhanMuted ? 0 : adhanVolume;
    audio.muted = adhanMuted;
  }, [adhanMuted, adhanVolume]);

  // Reload Adhan audio element whenever selected track changes so playback uses the exact new file
  const selectedTrackSrc = getAdhanTrackById(selectedAdhanId).src;
  useEffect(() => {
    const audio = adhanAudioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.load();
  }, [selectedTrackSrc]);

  const playAyahAtIndex = useCallback(
    async (index: number) => {
      const target = ayahs[index];
      const audio = quranAudioRef.current;
      if (!target?.audio || !audio) return;
      setPlayingAyahIdx(index);
      audio.src = target.audio;
      audio.volume = quranMuted ? 0 : quranVolume;
      audio.muted = quranMuted;
      try {
        await audio.play();
      } catch {
        setPlayingAyahIdx(null);
      }
    },
    [ayahs, quranMuted, quranVolume]
  );

  const toggleQuranPlay = () => {
    const audio = quranAudioRef.current;
    if (!audio) return;
    if (playingAyahIdx !== null && !audio.paused) {
      audio.pause();
      setPlayingAyahIdx(null);
    } else {
      void playAyahAtIndex(playingAyahIdx ?? 0);
    }
  };

  // DeviceOrientation listener for mobile Qibla compass
  useEffect(() => {
    if (!compassActive) return;
    const handleOrientation = (event: Event) => {
      const e = event as DeviceOrientationWithWebkit;
      if (typeof e.webkitCompassHeading === "number" && Number.isFinite(e.webkitCompassHeading)) {
        setDeviceHeading(e.webkitCompassHeading);
        setCompassStatus("Live mobile compass sensor active.");
      } else if (typeof e.alpha === "number" && Number.isFinite(e.alpha)) {
        setDeviceHeading((360 - e.alpha) % 360);
        setCompassStatus("Live mobile compass sensor active.");
      }
    };
    window.addEventListener("deviceorientationabsolute", handleOrientation, true);
    window.addEventListener("deviceorientation", handleOrientation, true);
    return () => {
      window.removeEventListener("deviceorientationabsolute", handleOrientation, true);
      window.removeEventListener("deviceorientation", handleOrientation, true);
    };
  }, [compassActive]);

  const enableCompassSensor = async () => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      setCompassStatus("Compass hardware sensor is not available on this device. Use the exact degree bearing below.");
      return;
    }
    const ctor = window.DeviceOrientationEvent as DeviceOrientationConstructor;
    if (typeof ctor.requestPermission === "function") {
      try {
        const permission = await ctor.requestPermission();
        if (permission !== "granted") {
          setCompassStatus("Compass sensor permission was denied.");
          return;
        }
      } catch {
        setCompassStatus("Could not request compass permission.");
        return;
      }
    }
    setCompassActive(true);
    setCompassStatus("Listening for compass heading... Move your phone in a figure-8 to calibrate.");
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported by this browser.");
      return;
    }
    setGpsLoading(true);
    setGpsError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const place = await reverseGeocodeCoordinates(pos.coords.latitude, pos.coords.longitude);
          const next = buildActiveLocation({
            city: place.city,
            region: place.region,
            country: place.country,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || location.timezone,
            source: "gps",
          });
          setLocation(next);
          saveActiveLocation(next);
        } catch (err) {
          setGpsError(err instanceof Error ? err.message : "Could not detect your city name.");
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsLoading(false);
        setGpsError("Location permission denied or GPS unavailable.");
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  // Tasbeeh tap & persistence
  const persistTasbeeh = (nextCount: number, nextTarget: number, nextLifetime: number, nextPreset: string) => {
    try {
      localStorage.setItem(
        TASBEEH_STORAGE_KEY,
        JSON.stringify({
          count: nextCount,
          target: nextTarget,
          lifetime: nextLifetime,
          presetId: nextPreset,
        })
      );
    } catch {
      // Ignore
    }
  };

  const handleTasbeehTap = () => {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(15);
    }
    const nextCount = tasbeehCount + 1;
    const nextLifetime = tasbeehLifetime + 1;
    setTasbeehCount(nextCount);
    setTasbeehLifetime(nextLifetime);
    persistTasbeeh(nextCount, tasbeehTarget, nextLifetime, presetId);
  };

  // Nearby Mosque Finder using real OpenStreetMap Overpass API
  const searchNearbyMosques = useCallback(async () => {
    setMosquesLoading(true);
    setMosquesError("");
    setMosquesQueried(true);
    try {
      const radiusMeters = mosqueRadiusKm * 1000;
      const overpassQuery = `[out:json][timeout:18];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${location.latitude},${location.longitude});way["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${location.latitude},${location.longitude}););out center 25;`;
      const response = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(overpassQuery)}`,
      });
      if (!response.ok) throw new Error("OpenStreetMap mosque search is busy. Please retry in a moment.");
      const json = await response.json();
      const elements = (json.elements || []) as Array<{
        id: number;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }>;

      const list: MosqueResult[] = elements
        .map((el) => {
          const lat = el.lat ?? el.center?.lat;
          const lon = el.lon ?? el.center?.lon;
          if (typeof lat !== "number" || typeof lon !== "number") return null;
          const tags = el.tags || {};
          const name = tags.name || tags["name:en"] || tags["name:ur"] || "Local Mosque / Masjid";
          const address = [tags["addr:street"], tags["addr:suburb"], tags["addr:city"]]
            .filter(Boolean)
            .join(", ");
          return {
            id: el.id,
            name,
            lat,
            lon,
            distanceKm: Number(distanceKm(location.latitude, location.longitude, lat, lon).toFixed(2)),
            address: address || `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`,
          };
        })
        .filter((item): item is MosqueResult => item !== null)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 20);

      setMosques(list);
    } catch (err) {
      setMosquesError(
        err instanceof Error ? err.message : "Unable to search nearby mosques right now."
      );
    } finally {
      setMosquesLoading(false);
    }
  }, [location.latitude, location.longitude, mosqueRadiusKm]);

  const qibla = useMemo(
    () => computeQibla(location.latitude, location.longitude),
    [location.latitude, location.longitude]
  );

  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(q) ||
        String(s.number) === q
    );
  }, [surahs, surahSearch]);

  const currentSurahMeta = surahs.find((s) => s.number === selectedSurah);
  const activeAdhanTrack = ADHAN_LIBRARY.find((t) => t.id === selectedAdhanId) || ADHAN_LIBRARY[0];
  const activeTasbeeh = TASBEEH_PRESETS.find((p) => p.id === presetId) || TASBEEH_PRESETS[0];
  const tasbeehPct = Math.min(100, Math.round(((tasbeehCount % tasbeehTarget) / tasbeehTarget) * 100));
  const needleRotation = deviceHeading !== null ? (qibla.bearing - deviceHeading + 360) % 360 : qibla.bearing;

  const filteredDuas =
    duaCategory === "all"
      ? AUTHENTIC_DUAS
      : AUTHENTIC_DUAS.filter((d) => d.category === duaCategory);

  return (
    <AppShell
      eyebrow="ISLAMIC CENTER · QURAN · QIBLA · ADHAN · TASBEEH"
      title="WeatherWise Islamic Center"
      subtitle={`Complete Quran (114 Surahs & 30 Juz), verified recitations, Adhan library, GPS Qibla compass, Tasbeeh, Duas & Nearby Mosques for ${location.fullLabel}.`}
      headerRight={
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={gpsLoading}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-500/15 px-3 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 disabled:opacity-60"
        >
          {gpsLoading ? <LoaderCircle size={14} className="animate-spin" /> : <Navigation size={14} />}
          <span>Use GPS</span>
        </button>
      }
    >
      {/* Hidden audio players for Quran & Adhan Library */}
      <audio
        ref={quranAudioRef}
        onEnded={() => {
          if (playingAyahIdx !== null) {
            if (repeatAyah) {
              void playAyahAtIndex(playingAyahIdx);
            } else if (playingAyahIdx + 1 < ayahs.length) {
              void playAyahAtIndex(playingAyahIdx + 1);
            } else {
              setPlayingAyahIdx(null);
            }
          }
        }}
        onPause={() => {
          if (quranAudioRef.current?.ended) return;
        }}
      />

      <audio
        ref={adhanAudioRef}
        src={activeAdhanTrack.src}
        preload="metadata"
        onEnded={() => setAdhanPlaying(false)}
        onPause={() => setAdhanPlaying(false)}
        onPlay={() => setAdhanPlaying(true)}
      />

      {gpsError && (
        <div className="mb-4 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
          {gpsError}
        </div>
      )}

      {/* Islamic Center Tab Navigation */}
      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Islamic Center sections">
        {(
          [
            ["quran", "Quran (114 Surahs & 30 Juz)", BookOpen],
            ["adhan", `Adhan Library (${ADHAN_LIBRARY.length}) & Prayer`, MoonStar],
            ["qibla", "Qibla Compass", Compass],
            ["tasbeeh", "Digital Tasbeeh", Sparkles],
            ["duas", "Duas, Azkar & Ramadan", Heart],
            ["mosques", "Nearby Mosques", MapPin],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              tab === key
                ? "border-amber-300/60 bg-amber-400/20 text-white"
                : "border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/10"
            }`}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* ================= TAB 1: QURAN READER (114 SURAHS & 30 JUZ) ================= */}
      {tab === "quran" && (
        <div className="grid gap-5 lg:grid-cols-[310px_1fr]">
          {/* Left Surah / Juz Selector */}
          <aside className="ww-glass-card flex flex-col p-4 lg:max-h-[780px]">
            {lastBookmark && lastBookmark.surah !== selectedSurah && (
              <button
                type="button"
                onClick={() => {
                  setQuranMode("surah");
                  setSelectedSurah(lastBookmark.surah);
                }}
                className="mb-3 flex items-center justify-between rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-left text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/25"
              >
                <span>Continue Reading: Surah {lastBookmark.surah}</span>
                <span>Resume →</span>
              </button>
            )}

            <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl bg-white/[.04] p-1">
              <button
                type="button"
                onClick={() => setQuranMode("surah")}
                className={`rounded-lg py-2 text-xs font-bold transition ${
                  quranMode === "surah" ? "bg-amber-500/25 text-amber-100" : "text-slate-400"
                }`}
              >
                114 Surahs
              </button>
              <button
                type="button"
                onClick={() => setQuranMode("juz")}
                className={`rounded-lg py-2 text-xs font-bold transition ${
                  quranMode === "juz" ? "bg-amber-500/25 text-amber-100" : "text-slate-400"
                }`}
              >
                30 Juz
              </button>
            </div>

            {quranMode === "surah" ? (
              <>
                <div className="relative mb-3">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={surahSearch}
                    onChange={(e) => setSurahSearch(e.target.value)}
                    placeholder="Search Surah name or number..."
                    aria-label="Search Surahs"
                    className="h-9 w-full rounded-xl border border-white/10 bg-slate-900/90 pl-8 pr-3 text-xs text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div className="max-h-[300px] space-y-1 overflow-y-auto pr-1 lg:max-h-none lg:flex-1">
                  {filteredSurahs.map((s) => (
                    <button
                      key={s.number}
                      type="button"
                      onClick={() => setSelectedSurah(s.number)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                        selectedSurah === s.number
                          ? "border-amber-300/50 bg-amber-400/15 text-white"
                          : "border-transparent bg-white/[.02] text-slate-300 hover:bg-white/[.06]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold">
                          {s.number}. {s.englishName}
                        </div>
                        <div className="truncate text-[10px] text-slate-400">
                          {s.englishNameTranslation} · {s.numberOfAyahs} Ayahs
                        </div>
                      </div>
                      <span className="shrink-0 font-bold text-amber-200" dir="rtl" lang="ar">
                        {s.name}
                      </span>
                    </button>
                  ))}
                  {surahs.length === 0 && (
                    <p className="py-4 text-center text-xs text-slate-400">Loading 114 Surahs...</p>
                  )}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-3 gap-2 overflow-y-auto pr-1">
                {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setSelectedJuz(j)}
                    className={`rounded-xl border py-3 text-xs font-bold transition ${
                      selectedJuz === j
                        ? "border-amber-300/55 bg-amber-400/20 text-white"
                        : "border-white/10 bg-white/[.03] text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    Juz {j}
                  </button>
                ))}
              </div>
            )}
          </aside>

          {/* Right Quran Reader & Recitation Controls */}
          <section className="ww-glass-card flex flex-col p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {quranMode === "surah"
                    ? currentSurahMeta
                      ? `${currentSurahMeta.number}. ${currentSurahMeta.englishName} (${currentSurahMeta.englishNameTranslation})`
                      : `Surah ${selectedSurah}`
                    : `Juz ${selectedJuz} of 30`}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Authentic Uthmani script · Sahih International (EN) · Fateh Muhammad Jalandhry (UR) · Source: AlQuran.cloud
                </p>
              </div>
              {quranMode === "surah" && currentSurahMeta && (
                <div className="text-2xl font-bold text-amber-200" dir="rtl" lang="ar">
                  {currentSurahMeta.name}
                </div>
              )}
            </div>

            {/* Audio Recitation, Speed, Repeat & Translation Toggles */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/20 bg-black/25 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleQuranPlay}
                  disabled={ayahs.length === 0}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-100 hover:bg-amber-500/30 disabled:opacity-50"
                >
                  {playingAyahIdx !== null ? <Pause size={14} /> : <Play size={14} />}
                  <span>{playingAyahIdx !== null ? "Pause" : "Play"}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void playAyahAtIndex(Math.max(0, (playingAyahIdx ?? 0) - 1))
                  }
                  disabled={ayahs.length === 0}
                  aria-label="Previous Ayah"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[.05] text-slate-200 hover:bg-white/15"
                >
                  <SkipBack size={14} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void playAyahAtIndex(Math.min(ayahs.length - 1, (playingAyahIdx ?? -1) + 1))
                  }
                  disabled={ayahs.length === 0}
                  aria-label="Next Ayah"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[.05] text-slate-200 hover:bg-white/15"
                >
                  <SkipForward size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setRepeatAyah((r) => !r)}
                  aria-label="Toggle repeat Ayah"
                  className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold transition ${
                    repeatAyah
                      ? "border-amber-300/55 bg-amber-400/20 text-amber-100"
                      : "border-white/10 bg-white/[.05] text-slate-300 hover:bg-white/15"
                  }`}
                >
                  <Repeat size={13} /> {repeatAyah ? "Repeat ON" : "Repeat"}
                </button>
                <select
                  aria-label="Recitation playback speed"
                  value={playbackSpeed}
                  onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                  className="h-9 rounded-lg border border-white/15 bg-slate-900 px-2 text-[11px] font-semibold text-white"
                >
                  <option value={0.75}>0.75x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.25}>1.25x</option>
                  <option value={1.5}>1.5x</option>
                </select>
                <button
                  type="button"
                  onClick={() => setQuranMuted((m) => !m)}
                  aria-label={quranMuted ? "Unmute Quran audio" : "Mute Quran audio"}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[.05] text-slate-200 hover:bg-white/15"
                >
                  {quranMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={quranMuted ? 0 : quranVolume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setQuranVolume(v);
                    setQuranMuted(v === 0);
                  }}
                  aria-label="Quran recitation volume"
                  className="h-1.5 w-20 accent-amber-400"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  aria-label="Quran Reciter"
                  value={reciter}
                  onChange={(e) => setReciter(e.target.value)}
                  className="h-9 rounded-lg border border-white/15 bg-slate-900 px-2.5 text-xs text-white"
                >
                  {QURAN_RECITERS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/[.04] px-2.5 text-slate-200">
                  <input
                    type="checkbox"
                    checked={showEnglish}
                    onChange={(e) => setShowEnglish(e.target.checked)}
                    className="accent-amber-400"
                  />
                  EN
                </label>
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/[.04] px-2.5 text-slate-200">
                  <input
                    type="checkbox"
                    checked={showUrdu}
                    onChange={(e) => setShowUrdu(e.target.checked)}
                    className="accent-amber-400"
                  />
                  اردو
                </label>
              </div>
            </div>

            {/* Ayah Search within loaded Surah/Juz */}
            <div className="relative mt-3">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={ayahSearch}
                onChange={(e) => setAyahSearch(e.target.value)}
                placeholder="Search Ayah text (Arabic, English, Urdu, or Ayah number)..."
                aria-label="Search Ayahs"
                className="min-h-[38px] w-full rounded-xl border border-white/10 bg-slate-900/75 pl-9 pr-3 text-xs text-white outline-none focus:border-amber-400"
              />
            </div>

            {quranLoading ? (
              <div className="flex min-h-[280px] items-center justify-center text-sm text-slate-400">
                <LoaderCircle className="mr-2 animate-spin text-amber-300" size={20} />
                Loading authentic Quran verses...
              </div>
            ) : quranError ? (
              <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-100">
                {quranError}
              </div>
            ) : (
              <div className="mt-4 max-h-[600px] space-y-3 overflow-y-auto pr-1">
                {ayahs
                  .map((ayah, idx) => ({ ayah, idx }))
                  .filter(({ ayah }) => {
                    const q = ayahSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      String(ayah.numberInSurah) === q ||
                      ayah.arabic.includes(q) ||
                      ayah.english.toLowerCase().includes(q) ||
                      ayah.urdu.includes(q)
                    );
                  })
                  .map(({ ayah, idx }) => {
                    const isCurrent = playingAyahIdx === idx;
                    return (
                      <article
                        key={ayah.number}
                        className={`rounded-2xl border p-4 transition ${
                          isCurrent
                            ? "border-amber-300/60 bg-amber-400/15"
                            : "border-white/[.08] bg-white/[.03]"
                        }`}
                      >
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <span className="rounded-lg bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                            {ayah.surahName ? `${ayah.surahName} · ` : ""}Ayah {ayah.numberInSurah}
                          </span>
                          <button
                            type="button"
                            onClick={() => void playAyahAtIndex(idx)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-white/10 bg-white/[.05] px-2.5 py-1 text-[11px] text-slate-200 hover:bg-amber-500/20"
                          >
                            <Play size={11} /> {isCurrent ? "Playing" : "Listen"}
                          </button>
                        </div>
                        <p
                          dir="rtl"
                          lang="ar"
                          className="text-right text-2xl leading-[2.3] text-white sm:text-3xl"
                        >
                          {ayah.arabic}
                        </p>
                        {showUrdu && ayah.urdu && (
                          <p
                            dir="rtl"
                            lang="ur"
                            className="mt-3 text-right text-sm leading-8 text-amber-100/90"
                          >
                            {ayah.urdu}
                          </p>
                        )}
                        {showEnglish && ayah.english && (
                          <p className="mt-2.5 text-xs leading-6 text-slate-300">{ayah.english}</p>
                        )}
                      </article>
                    );
                  })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================= TAB 2: ADHAN LIBRARY & PRAYER TIMES ================= */}
      {tab === "adhan" && (
        <div className="space-y-6">
          <section className="ww-glass-card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Verified Public-Domain Adhan Library ({ADHAN_LIBRARY.length} Recordings)
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Use the Previous / Next arrows or dropdowns below to choose separate Muezzins for Regular Prayers and Fajr, or preview any recording.
                </p>
              </div>
            </div>

            {/* Dedicated Regular Prayer Adhan & Fajr Adhan Selectors with Previous/Next Arrows */}
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {(
                [
                  {
                    slot: "regularTrackId" as const,
                    label: "Regular Prayer Adhan (Dhuhr · Asr · Maghrib · Isha)",
                    shortName: "Regular",
                    badgeColor: "text-emerald-200",
                    borderColor: "border-emerald-400/35 bg-emerald-500/[.08]",
                    arrowClass:
                      "border-emerald-300/75 bg-emerald-500/25 text-white hover:border-emerald-200 hover:bg-emerald-400/40",
                    testPrefix: "islamic-adhan-regular",
                  },
                  {
                    slot: "fajrTrackId" as const,
                    label: "Fajr Adhan",
                    shortName: "Fajr",
                    badgeColor: "text-amber-200",
                    borderColor: "border-amber-300/35 bg-amber-500/[.08]",
                    arrowClass:
                      "border-amber-300/75 bg-amber-500/25 text-white hover:border-amber-200 hover:bg-amber-400/40",
                    testPrefix: "islamic-adhan-fajr",
                  },
                ] as const
              ).map(({ slot, label, shortName, badgeColor, borderColor, arrowClass, testPrefix }) => {
                const currentTrackId = adhanPrefs[slot];
                const currentIdx = Math.max(
                  0,
                  ADHAN_LIBRARY.findIndex((t) => t.id === currentTrackId)
                );
                const currentTrack = ADHAN_LIBRARY[currentIdx] || ADHAN_LIBRARY[0];
                const isThisSlotPlaying = adhanPlaying && selectedAdhanId === currentTrack.id;
                const stepSlot = (delta: number) => {
                  const nextTrack =
                    ADHAN_LIBRARY[
                      (currentIdx + delta + ADHAN_LIBRARY.length) % ADHAN_LIBRARY.length
                    ];
                  updateSavedAdhan(slot, nextTrack.id);
                  setSelectedAdhanId(nextTrack.id);
                  setAdhanPlaying(false);
                };
                const previewThisSlot = async () => {
                  const audio = adhanAudioRef.current;
                  if (!audio) return;
                  if (isThisSlotPlaying) {
                    audio.pause();
                    setAdhanPlaying(false);
                    return;
                  }
                  setSelectedAdhanId(currentTrack.id);
                  audio.pause();
                  audio.src = currentTrack.src;
                  audio.currentTime = 0;
                  audio.load();
                  audio.volume = adhanMuted ? 0 : adhanVolume;
                  audio.muted = adhanMuted;
                  try {
                    await audio.play();
                    setAdhanPlaying(true);
                    setAdhanNotice(`Playing ${shortName} Adhan: ${currentTrack.title}`);
                  } catch {
                    setAdhanNotice("Tap Preview again to start audio in this browser.");
                  }
                };
                return (
                  <div key={slot} className={`min-w-0 rounded-2xl border p-3.5 ${borderColor}`}>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${badgeColor}`}>
                        {label}
                      </span>
                      <span className="shrink-0 rounded-full border border-white/15 bg-black/30 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-200">
                        {currentIdx + 1} / {ADHAN_LIBRARY.length}
                      </span>
                    </div>
                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        data-testid={`${testPrefix}-prev`}
                        onClick={() => stepSlot(-1)}
                        aria-label={`Previous ${shortName} Adhan`}
                        title={`Previous ${shortName} Adhan`}
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-sm transition active:scale-95 ${arrowClass}`}
                      >
                        <ChevronLeft size={19} strokeWidth={2.6} />
                      </button>
                      <select
                        aria-label={label}
                        value={currentTrackId}
                        onChange={(e) => {
                          updateSavedAdhan(slot, e.target.value);
                          setSelectedAdhanId(e.target.value);
                          setAdhanPlaying(false);
                        }}
                        className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-950 px-2.5 text-xs font-semibold text-white outline-none focus:border-amber-400"
                      >
                        {ADHAN_LIBRARY.map((track, idx) => (
                          <option key={track.id} value={track.id}>
                            {idx + 1}. {track.title} ({track.type})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        data-testid={`${testPrefix}-next`}
                        onClick={() => stepSlot(1)}
                        aria-label={`Next ${shortName} Adhan`}
                        title={`Next ${shortName} Adhan`}
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-sm transition active:scale-95 ${arrowClass}`}
                      >
                        <ChevronRight size={19} strokeWidth={2.6} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void previewThisSlot()}
                        aria-label={`${isThisSlotPlaying ? "Pause" : "Preview"} ${shortName} Adhan`}
                        title={`${isThisSlotPlaying ? "Pause" : "Preview"} ${shortName} Adhan`}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-amber-200 transition hover:bg-amber-400/25 active:scale-95"
                      >
                        {isThisSlotPlaying ? <Pause size={15} /> : <Play size={15} />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Adhan Carousel & Muezzin Dropdown Selector */}
            <div className="mt-5 overflow-hidden rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-500/12 via-slate-900/90 to-slate-950/95 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
                  <button
                    type="button"
                    onClick={() => stepAdhan(-1)}
                    aria-label="Previous Adhan recording"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/70 bg-amber-500/25 text-white shadow-sm transition hover:border-amber-200 hover:bg-amber-400/40 active:scale-95"
                  >
                    <ChevronLeft size={19} strokeWidth={2.6} />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepAdhan(1)}
                    aria-label="Next Adhan recording"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/70 bg-amber-500/25 text-white shadow-sm transition hover:border-amber-200 hover:bg-amber-400/40 active:scale-95"
                  >
                    <ChevronRight size={19} strokeWidth={2.6} />
                  </button>
                  <select
                    aria-label="Select Muezzin recording"
                    value={selectedAdhanId}
                    onChange={(e) => {
                      setSelectedAdhanId(e.target.value);
                      setAdhanPlaying(false);
                      setAdhanNotice("");
                    }}
                    className="min-h-[40px] w-full min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-950 px-3 text-xs font-semibold text-white outline-none focus:border-amber-400 sm:w-auto sm:max-w-[260px]"
                  >
                    {ADHAN_LIBRARY.map((track, idx) => (
                      <option key={track.id} value={track.id}>
                        {idx + 1}. {track.title} ({track.type})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const audio = adhanAudioRef.current;
                      if (!audio) return;
                      setAdhanNotice("");
                      if (adhanPlaying) {
                        audio.pause();
                        setAdhanPlaying(false);
                      } else {
                        audio.volume = adhanMuted ? 0 : adhanVolume;
                        audio.muted = adhanMuted;
                        try {
                          await audio.play();
                          setAdhanPlaying(true);
                        } catch {
                          setAdhanNotice("Tap Preview / Play again to start audio in this browser.");
                        }
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                  >
                    {adhanPlaying ? <Pause size={15} /> : <Play size={15} />}
                    <span>{adhanPlaying ? "Pause" : "Preview / Play"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdhanMuted((m) => !m)}
                    aria-label={adhanMuted ? "Unmute Adhan library" : "Mute Adhan library"}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[.05] text-slate-200"
                  >
                    {adhanMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={adhanMuted ? 0 : adhanVolume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setAdhanVolume(v);
                      setAdhanMuted(v === 0);
                    }}
                    aria-label="Adhan library volume"
                    className="h-1.5 w-20 accent-amber-400"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Currently Previewing · {activeAdhanTrack.region} · {activeAdhanTrack.type}
                  </div>
                  <div className="mt-0.5 break-words text-lg font-bold text-white">{activeAdhanTrack.title}</div>
                  <div className="text-xs text-slate-300">
                    {activeAdhanTrack.reciter} · {activeAdhanTrack.location}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => updateSavedAdhan("regularTrackId", activeAdhanTrack.id)}
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      adhanPrefs.regularTrackId === activeAdhanTrack.id
                        ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-100"
                        : "border-white/15 bg-white/[.06] text-white hover:bg-white/15"
                    }`}
                  >
                    {adhanPrefs.regularTrackId === activeAdhanTrack.id
                      ? "✓ Active Regular Adhan"
                      : "Set as Regular Adhan"}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSavedAdhan("fajrTrackId", activeAdhanTrack.id)}
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      adhanPrefs.fajrTrackId === activeAdhanTrack.id
                        ? "border-amber-300/65 bg-amber-500/25 text-amber-100"
                        : "border-white/15 bg-white/[.06] text-white hover:bg-white/15"
                    }`}
                  >
                    {adhanPrefs.fajrTrackId === activeAdhanTrack.id
                      ? "✓ Active Fajr Adhan"
                      : "Set as Fajr Adhan"}
                  </button>
                </div>
              </div>
              {adhanNotice && <p className="mt-3 text-xs font-semibold text-emerald-200">{adhanNotice}</p>}
            </div>

            <div className="mt-5 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ADHAN_LIBRARY.map((track) => {
                const selected = track.id === selectedAdhanId;
                const isRegular = adhanPrefs.regularTrackId === track.id;
                const isFajr = adhanPrefs.fajrTrackId === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      setSelectedAdhanId(track.id);
                      setAdhanPlaying(false);
                      setAdhanNotice("");
                      if (adhanAudioRef.current) {
                        adhanAudioRef.current.pause();
                        adhanAudioRef.current.currentTime = 0;
                      }
                    }}
                    className={`min-w-0 overflow-hidden rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-amber-300/60 bg-amber-400/15"
                        : "border-white/10 bg-white/[.03] hover:bg-white/[.07]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-bold text-white">{track.title}</div>
                        <div className="mt-0.5 text-xs text-amber-200" dir="rtl" lang="ur">
                          {track.urduTitle}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                        {track.type}
                      </span>
                    </div>
                    <div className="mt-2 truncate text-[11px] text-slate-300">{track.location}</div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-400">
                      <span className="text-emerald-300">{track.license}</span>
                      <div className="flex gap-1">
                        {isRegular && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-bold text-emerald-200">
                            Regular
                          </span>
                        )}
                        {isFajr && (
                          <span className="rounded bg-amber-500/25 px-1.5 py-0.5 font-bold text-amber-200">
                            Fajr
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[.03] p-3 text-[11px] leading-5 text-slate-400">
              <Info size={15} className="mt-0.5 shrink-0 text-amber-300" />
              <p>
                Every recording above is a verified Public Domain Mark 1.0 or CC0 1.0 Universal audio file with full source attribution in <code>public/audio/ATTRIBUTION.txt</code>. Proprietary broadcast recordings requiring commercial redistribution licenses are never bundled without permission.
              </p>
            </div>
          </section>

          {/* Daily 5-Prayer Completion Tracker */}
          <section className="ww-glass-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">Daily Prayer Tracker</h3>
                <p className="text-xs text-slate-400">
                  Track your five daily prayers locally ({todayDateKey || "Today"}).
                </p>
              </div>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
                {Object.values(completedPrayers).filter(Boolean).length} / 5 Completed
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].map((pName) => {
                const done = Boolean(completedPrayers[pName]);
                return (
                  <button
                    key={pName}
                    type="button"
                    onClick={() => togglePrayerLogged(pName)}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-xs font-bold transition ${
                      done
                        ? "border-emerald-400/55 bg-emerald-500/20 text-emerald-100"
                        : "border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/[.08]"
                    }`}
                  >
                    <CheckCircle2
                      size={15}
                      className={done ? "text-emerald-300" : "text-slate-500"}
                    />
                    {pName}
                  </button>
                );
              })}
            </div>
          </section>

          <PrayerTimesWidget
            latitude={location.latitude}
            longitude={location.longitude}
            city={location.fullLabel}
            timezone={location.timezone}
          />
        </div>
      )}

      {/* ================= TAB 3: REAL GPS-BASED QIBLA COMPASS ================= */}
      {tab === "qibla" && (
        <section className="ww-glass-card mx-auto max-w-2xl p-6 sm:p-8 text-center">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200">
              <Compass size={14} /> EXACT GREAT-CIRCLE QIBLA BEARING
            </div>
            <button
              type="button"
              onClick={() => setQiblaFullscreen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-100 hover:bg-amber-400/25"
            >
              <Maximize2 size={14} /> Full-Screen Compass
            </button>
          </div>
          <h2 className="mt-3 text-2xl font-bold text-white">Qibla Direction Compass</h2>
          <p className="mt-1 text-xs text-slate-300">
            Calculated from <strong className="text-white">{location.fullLabel}</strong> (
            {location.latitude.toFixed(4)}°, {location.longitude.toFixed(4)}°) to the Holy Kaaba, Makkah.
          </p>

          {/* Interactive SVG Compass Dial */}
          <div className="mx-auto my-7 relative flex h-64 w-64 items-center justify-center">
            <svg viewBox="0 0 240 240" className="h-full w-full drop-shadow-2xl">
              <circle cx="120" cy="120" r="112" fill="#07152c" stroke="rgba(251,191,36,0.35)" strokeWidth="3" />
              <circle cx="120" cy="120" r="92" fill="none" stroke="rgba(148,197,255,0.16)" strokeWidth="1.5" strokeDasharray="4 6" />
              <text x="120" y="26" textAnchor="middle" fill="#f8fafc" fontSize="14" fontWeight="bold">N</text>
              <text x="216" y="125" textAnchor="middle" fill="#94a3b8" fontSize="13" fontWeight="bold">E</text>
              <text x="120" y="224" textAnchor="middle" fill="#94a3b8" fontSize="13" fontWeight="bold">S</text>
              <text x="24" y="125" textAnchor="middle" fill="#94a3b8" fontSize="13" fontWeight="bold">W</text>

              {/* Rotating Qibla Pointer */}
              <g transform={`rotate(${needleRotation} 120 120)`}>
                <polygon points="120,34 110,120 130,120" fill="#fbbf24" />
                <polygon points="120,202 112,120 128,120" fill="#334155" />
                <circle cx="120" cy="120" r="11" fill="#0f172a" stroke="#fbbf24" strokeWidth="3" />
              </g>
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-white/10 bg-white/[.04] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Qibla Angle</div>
              <div className="mt-1 text-xl font-bold text-amber-200">{qibla.bearing}°</div>
              <div className="text-[11px] text-slate-400">{qibla.cardinal} from North</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[.04] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Distance</div>
              <div className="mt-1 text-xl font-bold text-white">
                {qibla.distanceKm.toLocaleString()} km
              </div>
              <div className="text-[11px] text-slate-400">To Kaaba, Makkah</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[.04] p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Sensor</div>
              <div className="mt-1 text-xl font-bold text-sky-300">
                {deviceHeading !== null ? `${Math.round(deviceHeading)}°` : "Manual"}
              </div>
              <div className="text-[11px] text-slate-400">
                {deviceHeading !== null ? "Live Heading" : "True North Ref"}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={gpsLoading}
              className="primary-btn inline-flex min-h-[42px] items-center gap-2 text-xs"
            >
              <Navigation size={14} /> Refresh GPS Coordinates
            </button>
            <button
              type="button"
              onClick={() => void enableCompassSensor()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-300/40 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-100 hover:bg-amber-500/25"
            >
              <Compass size={14} /> Enable Live Compass Sensor
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-400">{compassStatus}</p>
          <p className="mt-2 text-[11px] text-slate-500">
            Calibration tip: Hold your phone flat and gently move it in a figure-8 motion away from metal cases or magnets.
          </p>
        </section>
      )}

      {/* Full-Screen Qibla Compass Portal */}
      {qiblaFullscreen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Full-Screen Qibla Compass"
            style={{ zIndex: 9700 }}
            className="fixed inset-0 flex flex-col items-center justify-between bg-[radial-gradient(circle_at_50%_30%,#0c2725_0%,#071426_55%,#040914_100%)] p-5 text-center text-white"
          >
            <div className="flex w-full max-w-xl items-center justify-between">
              <div className="text-left">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
                  WEATHERWISE 360 · QIBLA COMPASS
                </div>
                <div className="text-sm font-bold text-white">{location.fullLabel}</div>
              </div>
              <button
                type="button"
                onClick={() => setQiblaFullscreen(false)}
                aria-label="Exit full-screen compass"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                <X size={18} />
              </button>
            </div>

            <div className="my-auto flex flex-col items-center">
              <div className="relative flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
                <svg viewBox="0 0 260 260" className="h-full w-full drop-shadow-2xl">
                  <circle cx="130" cy="130" r="122" fill="#061224" stroke="rgba(251,191,36,0.45)" strokeWidth="3.5" />
                  <circle cx="130" cy="130" r="100" fill="none" stroke="rgba(52,211,153,0.22)" strokeWidth="1.5" strokeDasharray="4 6" />
                  <text x="130" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="800">N</text>
                  <text x="235" y="135" textAnchor="middle" fill="#94a3b8" fontSize="14" fontWeight="700">E</text>
                  <text x="130" y="244" textAnchor="middle" fill="#94a3b8" fontSize="14" fontWeight="700">S</text>
                  <text x="25" y="135" textAnchor="middle" fill="#94a3b8" fontSize="14" fontWeight="700">W</text>
                  <g transform={`rotate(${needleRotation} 130 130)`}>
                    <polygon points="130,36 118,130 142,130" fill="#fbbf24" />
                    <polygon points="130,220 120,130 140,130" fill="#334155" />
                    <circle cx="130" cy="130" r="13" fill="#0f172a" stroke="#fbbf24" strokeWidth="3.5" />
                  </g>
                </svg>
              </div>
              <div className="mt-4 text-3xl font-black text-amber-200">
                {qibla.bearing}° {qibla.cardinal}
              </div>
              <div className="mt-1 text-sm font-semibold text-emerald-300">
                {qibla.distanceKm.toLocaleString()} km to Holy Kaaba, Makkah
              </div>
              <p className="mt-2 max-w-md text-xs text-slate-300">
                {compassStatus} Move phone in a figure-8 to calibrate magnetic north.
              </p>
            </div>

            <div className="flex w-full max-w-md flex-wrap justify-center gap-2.5 pb-2">
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={gpsLoading}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-white"
              >
                <Navigation size={14} /> Refresh GPS
              </button>
              <button
                type="button"
                onClick={() => void enableCompassSensor()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-400 px-5 text-xs font-bold text-slate-950"
              >
                <Compass size={14} /> Live Compass
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* ================= TAB 4: DIGITAL TASBEEH ================= */}
      {tab === "tasbeeh" && (
        <section className="ww-glass-card mx-auto max-w-2xl p-6 sm:p-8 text-center">
          <div className="mb-4 flex flex-wrap justify-center gap-1.5">
            {TASBEEH_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setPresetId(preset.id);
                  setTasbeehTarget(preset.defaultTarget);
                  persistTasbeeh(tasbeehCount, preset.defaultTarget, tasbeehLifetime, preset.id);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  presetId === preset.id
                    ? "border-amber-300/60 bg-amber-400/20 text-white"
                    : "border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/10"
                }`}
              >
                {preset.transliteration}
              </button>
            ))}
          </div>

          <div className="mt-4 text-3xl font-bold text-amber-200 sm:text-4xl" dir="rtl" lang="ar">
            {activeTasbeeh.arabic}
          </div>
          <p className="mt-1.5 text-sm text-slate-300" dir="rtl" lang="ur">
            {activeTasbeeh.urdu}
          </p>

          {/* Giant Tactile Tap Counter */}
          <button
            type="button"
            onClick={handleTasbeehTap}
            aria-label="Increment Tasbeeh counter"
            className="mx-auto my-7 flex h-52 w-52 flex-col items-center justify-center rounded-full border-4 border-amber-300/50 bg-gradient-to-br from-amber-500/25 via-slate-900 to-slate-950 shadow-[0_0_50px_rgba(251,191,36,0.18)] transition active:scale-95"
          >
            <span className="text-6xl font-bold tabular-nums text-white">{tasbeehCount}</span>
            <span className="mt-2 text-xs font-semibold text-amber-200">
              Target: {tasbeehTarget} ({tasbeehPct}%)
            </span>
            <span className="mt-1 text-[10px] uppercase tracking-widest text-slate-400">
              Tap to Count
            </span>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <select
              aria-label="Tasbeeh target"
              value={tasbeehTarget}
              onChange={(e) => {
                const nextT = Number(e.target.value);
                setTasbeehTarget(nextT);
                persistTasbeeh(tasbeehCount, nextT, tasbeehLifetime, presetId);
              }}
              className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              {[33, 34, 99, 100, 1000].map((n) => (
                <option key={n} value={n}>
                  Target: {n}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setTasbeehCount(0);
                persistTasbeeh(0, tasbeehTarget, tasbeehLifetime, presetId);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.05] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15"
            >
              <RotateCcw size={14} /> Reset Session
            </button>

            <span className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-200">
              Lifetime Dhikr: {tasbeehLifetime.toLocaleString()}
            </span>
          </div>
        </section>
      )}

      {/* ================= TAB 5: DUAS, AZKAR & RAMADAN ================= */}
      {tab === "duas" && (
        <div className="space-y-6">
          {/* Ramadan & Hijri Schedule Card */}
          <section className="rounded-2xl border border-amber-300/30 bg-gradient-to-br from-amber-950/55 via-slate-900 to-slate-950 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200">
                  <CalendarDays size={15} /> HIJRI &amp; RAMADAN SCHEDULE
                </div>
                <h2 className="mt-1.5 text-xl font-bold text-white">
                  {ramadanTimings?.hijriText || "Hijri Calendar & Fasting Times"}
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  {ramadanTimings?.isRamadan
                    ? `Ramadan Mubarak! Today's Sehri & Iftar times for ${location.displayName}.`
                    : `Daily Suhoor (Fajr) & Iftar (Maghrib) fasting schedule for ${location.displayName}.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-amber-300/25 bg-black/25 px-4 py-2.5 text-center">
                  <div className="text-[10px] uppercase text-amber-200">Sehri / Fajr</div>
                  <div className="text-lg font-bold tabular-nums text-white">
                    {ramadanTimings?.fajr || "--:--"}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-300/25 bg-black/25 px-4 py-2.5 text-center">
                  <div className="text-[10px] uppercase text-amber-200">Iftar / Maghrib</div>
                  <div className="text-lg font-bold tabular-nums text-white">
                    {ramadanTimings?.maghrib || "--:--"}
                  </div>
                </div>
                <Link
                  href="/prayer-calendar"
                  className="primary-btn text-xs no-underline"
                >
                  Full Hijri Calendar ↗
                </Link>
              </div>
            </div>
          </section>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            {[
              ["all", "All Duas & Azkar"],
              ["morning", "Morning Azkar"],
              ["evening", "Evening Azkar"],
              ["quranic", "Quranic Rabbana"],
              ["adhan", "Adhan"],
              ["travel", "Rain & Travel"],
            ].map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setDuaCategory(cat)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  duaCategory === cat
                    ? "border-amber-300/55 bg-amber-400/20 text-white"
                    : "border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/10"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredDuas.map((dua) => (
              <article key={dua.id} className="ww-glass-card p-5 sm:p-6">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-amber-200">{dua.titleEn}</h3>
                  <span className="text-xs font-semibold text-amber-100" dir="rtl" lang="ur">
                    {dua.titleUr}
                  </span>
                </div>
                <p dir="rtl" lang="ar" className="mt-4 text-right text-xl leading-[2.2] text-white">
                  {dua.arabic}
                </p>
                <p dir="rtl" lang="ur" className="mt-3 text-right text-sm leading-7 text-slate-200">
                  {dua.urdu}
                </p>
                <p className="mt-2.5 text-xs leading-6 text-slate-400">{dua.english}</p>
                <div className="mt-3 flex items-center gap-1.5 border-t border-white/10 pt-2.5 text-[11px] text-amber-300/85">
                  <CheckCircle2 size={12} /> {dua.source}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 6: NEARBY MOSQUE FINDER ================= */}
      {tab === "mosques" && (
        <section className="ww-glass-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">Nearby Mosque Finder</h2>
              <p className="mt-1 text-xs text-slate-400">
                Real OpenStreetMap Overpass lookup around <strong className="text-white">{location.fullLabel}</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Search radius"
                value={mosqueRadiusKm}
                onChange={(e) => setMosqueRadiusKm(Number(e.target.value))}
                className="h-10 rounded-xl border border-white/15 bg-slate-900 px-3 text-xs text-white"
              >
                <option value={2}>Within 2 km</option>
                <option value={5}>Within 5 km</option>
                <option value={10}>Within 10 km</option>
              </select>
              <button
                type="button"
                onClick={() => void searchNearbyMosques()}
                disabled={mosquesLoading}
                className="primary-btn inline-flex h-10 items-center gap-2 text-xs"
              >
                {mosquesLoading ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <Search size={14} />
                )}
                <span>Find Nearby Mosques</span>
              </button>
            </div>
          </div>

          {mosquesError && (
            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
              {mosquesError}
            </div>
          )}

          {!mosquesQueried && !mosquesLoading && (
            <div className="mt-5 rounded-xl border border-white/10 bg-white/[.03] p-6 text-center text-xs text-slate-300">
              Click <strong>Find Nearby Mosques</strong> to search live OpenStreetMap listings within {mosqueRadiusKm} km of {location.displayName}.
            </div>
          )}

          {mosquesQueried && !mosquesLoading && !mosquesError && mosques.length === 0 && (
            <div className="mt-5 rounded-xl border border-white/10 bg-white/[.03] p-6 text-center text-xs text-slate-400">
              No mapped mosques found in OpenStreetMap within {mosqueRadiusKm} km. Try increasing the radius to 10 km.
            </div>
          )}

          {mosques.length > 0 && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {mosques.map((m) => (
                <article
                  key={m.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/[.04] p-4"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white">{m.name}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{m.address}</div>
                    <div className="mt-1.5 text-xs font-semibold text-amber-200">
                      {m.distanceKm} km away
                    </div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${m.lat},${m.lon}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-2 text-[11px] font-semibold text-sky-100 no-underline hover:bg-sky-500/25"
                  >
                    Directions <ExternalLink size={12} />
                  </a>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </AppShell>
  );
}
