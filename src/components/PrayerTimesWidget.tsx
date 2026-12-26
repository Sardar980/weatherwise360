"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BellOff,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  MoonStar,
  Pause,
  Play,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Info,
  AlertCircle,
} from "lucide-react";
import {
  ADHAN_AUDIO_SRC,
  AsrSchool,
  CALCULATION_METHODS,
  DEFAULT_PRAYER_PREFS,
  PRAYERS,
  PrayerKey,
  PrayerPreferences,
  formatCountdown,
  getDatePartsInTimezone,
  hasNotifiedPrayer,
  loadPrayerPreferences,
  markPrayerNotified,
  normalizePrayerTime,
  prayerTimeToSeconds,
  savePrayerPreferences,
} from "@/lib/prayer";
import {
  ADHAN_LIBRARY,
  ADHAN_PREFS_EVENT,
  DEFAULT_ADHAN_PREFS,
  AdhanSelectionPrefs,
  getAdhanTrackById,
  loadAdhanPrefs,
  saveAdhanPrefs,
} from "@/lib/islamic";

type Props = {
  latitude: number;
  longitude: number;
  city: string;
  timezone: string;
};

type NotificationPermState = NotificationPermission | "unsupported";

export default function PrayerTimesWidget({ latitude, longitude, city, timezone }: Props) {
  const [prefs, setPrefs] = useState<PrayerPreferences>(DEFAULT_PRAYER_PREFS);
  const [adhanSelection, setAdhanSelection] = useState<AdhanSelectionPrefs>(DEFAULT_ADHAN_PREFS);
  const [prefsReady, setPrefsReady] = useState(false);
  const [times, setTimes] = useState<Record<PrayerKey, string> | null>(null);
  const [hijriLabel, setHijriLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioStatus, setAudioStatus] = useState("");
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [previewSlot, setPreviewSlot] = useState<"regularTrackId" | "fajrTrackId" | null>(null);

  // Browser Notification state
  const [notifPerm, setNotifPerm] = useState<NotificationPermState>("default");
  const [reminderNotice, setReminderNotice] = useState("");
  const notifiedInMemoryRef = useRef<Set<string>>(new Set());

  // Hydrate client-only state safely without SSR mismatch.
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const loaded = loadPrayerPreferences();
      setPrefs(loaded);
      setAdhanSelection(loadAdhanPrefs());
      setPrefsReady(true);
      setNow(new Date());
      if (typeof window !== "undefined" && "Notification" in window) {
        setNotifPerm(Notification.permission);
      } else {
        setNotifPerm("unsupported");
      }
    });
    const onAdhanChange = (event: Event) => {
      const detail = (event as CustomEvent<AdhanSelectionPrefs>).detail;
      if (detail) setAdhanSelection(detail);
    };
    window.addEventListener(ADHAN_PREFS_EVENT, onAdhanChange);
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(ADHAN_PREFS_EVENT, onAdhanChange);
      window.clearInterval(timer);
    };
  }, []);

  // Sync audio element volume & mute whenever preferences change.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = prefs.muted ? 0 : prefs.volume;
    audio.muted = prefs.muted;
  }, [prefs.volume, prefs.muted]);

  const updatePrefs = useCallback((updater: (prev: PrayerPreferences) => PrayerPreferences) => {
    setPrefs((prev) => {
      const next = updater(prev);
      savePrayerPreferences(next);
      return next;
    });
  }, []);

  // Determine the local date in the selected location's timezone so prayer times refresh automatically at midnight.
  const dateParts = useMemo(() => {
    if (!now) return null;
    return getDatePartsInTimezone(now, timezone);
  }, [now, timezone]);

  const currentAladhanDate = dateParts?.aladhanDate || "";

  // Fetch accurate prayer timings whenever coordinates, timezone date, calculation method, or school changes.
  useEffect(() => {
    if (!prefsReady || !currentAladhanDate) return;

    const controller = new AbortController();
    let active = true;

    async function fetchTimings() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          latitude: String(latitude),
          longitude: String(longitude),
          method: String(prefs.method),
          school: String(prefs.school),
        });
        if (timezone && timezone !== "auto") {
          params.set("timezonestring", timezone);
        }

        const response = await fetch(
          `https://api.aladhan.com/v1/timings/${currentAladhanDate}?${params.toString()}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error("Prayer timings service is temporarily unavailable.");
        const json = await response.json();
        if (!active) return;

        if (json.code !== 200 || !json.data?.timings) {
          throw new Error("Prayer timings could not be calculated for this location.");
        }

        const raw = json.data.timings as Record<string, string>;
        setTimes({
          Fajr: normalizePrayerTime(raw.Fajr),
          Dhuhr: normalizePrayerTime(raw.Dhuhr),
          Asr: normalizePrayerTime(raw.Asr),
          Maghrib: normalizePrayerTime(raw.Maghrib),
          Isha: normalizePrayerTime(raw.Isha),
        });

        const hijri = json.data?.date?.hijri;
        if (hijri?.day && hijri?.month?.en && hijri?.year) {
          setHijriLabel(`${hijri.day} ${hijri.month.en} ${hijri.year} AH`);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (active) {
          setError(err instanceof Error ? err.message : "Prayer timings could not be loaded.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchTimings();
    return () => {
      active = false;
      controller.abort();
    };
  }, [latitude, longitude, timezone, currentAladhanDate, prefs.method, prefs.school, prefsReady]);

  // Compute current active prayer, next prayer, and live countdown in seconds.
  const status = useMemo(() => {
    if (!times || !dateParts) return null;

    const entries = PRAYERS.map((prayer) => {
      const time = times[prayer.key];
      const seconds = prayerTimeToSeconds(time) ?? 0;
      return { ...prayer, time, seconds };
    });

    const currentSec = dateParts.totalSeconds;
    const next = entries.find((item) => item.seconds > currentSec) || entries[0];
    const remainingSec =
      next.seconds > currentSec
        ? next.seconds - currentSec
        : 86400 - currentSec + next.seconds;

    const activePrayer =
      [...entries].reverse().find((item) => item.seconds <= currentSec) || entries[entries.length - 1];

    return {
      next,
      activePrayer,
      countdown: formatCountdown(remainingSec),
      entries,
    };
  }, [times, dateParts]);

  const playAdhan = useCallback(
    async (triggeredByReminder = false) => {
      const audio = audioRef.current;
      if (!audio) return;
      setAutoplayBlocked(false);
      setAudioStatus("");
      audio.volume = prefs.muted ? 0 : prefs.volume;
      audio.muted = prefs.muted;
      try {
        if (audio.ended) audio.currentTime = 0;
        await audio.play();
        setIsPlaying(true);
      } catch (err) {
        setIsPlaying(false);
        const isAutoplayError =
          err instanceof DOMException &&
          (err.name === "NotAllowedError" || err.name === "AbortError");
        if (triggeredByReminder || isAutoplayError) {
          setAutoplayBlocked(true);
          setAudioStatus(
            "Browser blocked automatic Adhan playback. Tap Play Adhan below to listen."
          );
        } else {
          setAudioStatus("Unable to play Adhan audio right now. Please try again.");
        }
      }
    },
    [prefs.muted, prefs.volume]
  );

  const pauseAdhan = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setIsPlaying(false);
  }, []);

  const togglePlayPause = () => {
    if (isPlaying) {
      pauseAdhan();
    } else {
      void playAdhan(false);
    }
  };

  // Prayer time reminder & Adhan check while the tab is open (with strict deduplication).
  useEffect(() => {
    if (!prefsReady || !times || !dateParts) return;
    if (!prefs.remindersEnabled && !prefs.autoPlayAdhan) return;

    const currentSec = dateParts.totalSeconds;
    for (const prayer of PRAYERS) {
      if (!prefs.enabledPrayers[prayer.key]) continue;
      const targetSec = prayerTimeToSeconds(times[prayer.key]);
      if (targetSec === null) continue;

      // Trigger within a 55-second window at the exact prayer minute so a minor tab throttle doesn't miss it.
      const diff = currentSec - targetSec;
      if (diff >= 0 && diff < 55) {
        const dedupeKey = `${dateParts.isoDate}|${prayer.key}|${city}`;
        if (notifiedInMemoryRef.current.has(dedupeKey) || hasNotifiedPrayer(dedupeKey)) {
          continue;
        }
        notifiedInMemoryRef.current.add(dedupeKey);
        markPrayerNotified(dedupeKey);

        if (
          prefs.remindersEnabled &&
          typeof window !== "undefined" &&
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          try {
            new Notification(`${prayer.english} Prayer Time (${prayer.urdu})`, {
              body: `It is time for ${prayer.english} (${times[prayer.key]}) in ${city}.`,
              icon: "/weatherwise360-logo.svg",
              tag: dedupeKey,
            });
          } catch {
            // Ignore browser Notification constructor restrictions
          }
        }

        if (prefs.autoPlayAdhan && !prefs.muted) {
          window.setTimeout(() => {
            void playAdhan(true);
          }, 0);
        }
      }
    }
  }, [
    prefsReady,
    times,
    dateParts,
    prefs.remindersEnabled,
    prefs.autoPlayAdhan,
    prefs.enabledPrayers,
    prefs.muted,
    city,
    playAdhan,
  ]);

  const handleRequestNotificationPermission = async () => {
    setReminderNotice("");
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifPerm("unsupported");
      setReminderNotice("Browser notifications are not supported in this browser.");
      return;
    }

    if (Notification.permission === "granted") {
      setNotifPerm("granted");
      updatePrefs((prev) => ({ ...prev, remindersEnabled: !prev.remindersEnabled }));
      return;
    }

    if (Notification.permission === "denied") {
      setNotifPerm("denied");
      setReminderNotice(
        "Notifications are blocked in your browser settings. Allow notifications for this site to enable prayer reminders."
      );
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setNotifPerm(result);
      if (result === "granted") {
        updatePrefs((prev) => ({ ...prev, remindersEnabled: true }));
        setReminderNotice("Prayer reminders are now enabled while WeatherWise 360 is open.");
      } else {
        updatePrefs((prev) => ({ ...prev, remindersEnabled: false }));
        setReminderNotice("Notification permission was not granted.");
      }
    } catch {
      setReminderNotice("Could not request notification permission.");
    }
  };

  const formatAudioTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const selectedMethod = CALCULATION_METHODS.find((m) => m.id === prefs.method) || CALCULATION_METHODS[0];
  const resolvedSlot: "regularTrackId" | "fajrTrackId" =
    previewSlot ?? (status?.next.key === "Fajr" ? "fajrTrackId" : "regularTrackId");
  const activeAdhanTrack = getAdhanTrackById(adhanSelection[resolvedSlot]);
  const activeAdhanSrc = activeAdhanTrack?.src || ADHAN_AUDIO_SRC;

  // Ensure the HTMLAudioElement reloads whenever the active Adhan source switches.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.load();
  }, [activeAdhanSrc]);

  const previewSlotAudio = useCallback(
    async (slot: "regularTrackId" | "fajrTrackId", trackId: string) => {
      const target = getAdhanTrackById(trackId);
      setPreviewSlot(slot);
      const audio = audioRef.current;
      if (!audio) return;
      setAutoplayBlocked(false);
      setAudioStatus("");
      const isSameAndPlaying = isPlaying && audio.getAttribute("src") === target.src;
      if (isSameAndPlaying) {
        audio.pause();
        setIsPlaying(false);
        return;
      }
      audio.pause();
      audio.src = target.src;
      audio.currentTime = 0;
      audio.load();
      audio.volume = prefs.muted ? 0 : prefs.volume;
      audio.muted = prefs.muted;
      try {
        await audio.play();
        setIsPlaying(true);
        setAudioStatus(
          `Playing ${slot === "fajrTrackId" ? "Fajr" : "Regular"} Adhan: ${target.title}.`
        );
      } catch (err) {
        setIsPlaying(false);
        const isAutoplayError =
          err instanceof DOMException &&
          (err.name === "NotAllowedError" || err.name === "AbortError");
        if (isAutoplayError) {
          setAutoplayBlocked(true);
          setAudioStatus("Browser blocked automatic Adhan playback. Tap Play Adhan above to listen.");
        } else {
          setAudioStatus("Unable to play Adhan audio right now. Please try again.");
        }
      }
    },
    [isPlaying, prefs.muted, prefs.volume]
  );

  return (
    <section
      className="mb-6 rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-950/45 via-[#0e192d]/95 to-[#091223]/95 p-4 sm:p-6 shadow-xl"
      aria-label="Prayer times and Adhan"
    >
      {/* Hidden native audio element wired to user's selected Public Domain / CC0 Adhan asset */}
      <audio
        ref={audioRef}
        src={activeAdhanSrc}
        data-active-track={activeAdhanTrack.id}
        data-active-slot={resolvedSlot}
        preload="metadata"
        onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setAudioCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          setIsPlaying(false);
          setAudioCurrentTime(0);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => {
          setIsPlaying(true);
          setAutoplayBlocked(false);
        }}
        onError={() => {
          setIsPlaying(false);
          setAudioStatus("Adhan audio file could not be loaded.");
        }}
      />

      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-amber-200">
            <MoonStar size={18} />
            <span className="text-[11px] font-bold tracking-[2px]">PRAYER TIMES &amp; ADHAN</span>
            {hijriLabel && (
              <span className="rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-100">
                {hijriLabel}
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-xl font-bold text-white" dir="rtl" lang="ur">
              نماز کے اوقات
            </h2>
            <span className="text-xs text-slate-400">
              {selectedMethod.name} · {prefs.school === 1 ? "Hanafi Asr" : "Standard Asr"}
            </span>
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
            <MapPin size={13} className="shrink-0 text-amber-300" />
            <span className="truncate">{city}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">{timezone}</span>
          </p>
        </div>

        {/* Next prayer & live countdown card */}
        {status && (
          <div className="w-full rounded-xl border border-amber-300/30 bg-amber-400/10 px-4 py-3 sm:w-auto sm:min-w-[230px] sm:text-right">
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="text-xs font-semibold text-amber-200" dir="rtl" lang="ur">
                اگلی نماز · {status.next.urdu} ({status.next.english})
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-3 sm:justify-end">
              <span className="text-2xl font-bold tabular-nums text-white">{status.next.time}</span>
              <span className="rounded-lg bg-black/30 px-2 py-0.5 text-xs font-bold tabular-nums text-amber-200">
                -{status.countdown.digital}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-slate-200" dir="rtl" lang="ur">
              باقی {status.countdown.hours} گھنٹے {status.countdown.minutes} منٹ {status.countdown.seconds} سیکنڈ
            </div>
          </div>
        )}
      </div>

      {/* 5 daily prayers responsive grid */}
      {times && (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {PRAYERS.map((prayer) => {
            const isNext = status?.next.key === prayer.key;
            const isCurrent = status?.activePrayer.key === prayer.key;
            return (
              <div
                key={prayer.key}
                className={`rounded-xl border p-3 text-center transition ${
                  isNext
                    ? "border-amber-300/60 bg-amber-400/15 shadow-[0_0_24px_rgba(251,191,36,0.12)]"
                    : isCurrent
                    ? "border-sky-300/35 bg-sky-500/10"
                    : "border-white/10 bg-white/[.04]"
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-300">{prayer.english}</span>
                  <span className="font-bold text-amber-200" dir="rtl" lang="ur">
                    {prayer.urdu}
                  </span>
                </div>
                <div className="mt-2 text-lg font-bold tabular-nums text-white">
                  {times[prayer.key]}
                </div>
                <div className="mt-1 text-[10px]">
                  {isNext ? (
                    <span className="font-semibold text-amber-200">Next · اگلی نماز</span>
                  ) : isCurrent ? (
                    <span className="text-sky-300">Current</span>
                  ) : (
                    <span className="text-slate-500">{prayer.emoji}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {loading && !times && (
        <p className="mt-4 flex items-center gap-2 text-xs text-slate-300">
          <Clock3 size={14} className="animate-pulse text-amber-300" />
          <span dir="rtl" lang="ur">مقامی نماز کے اوقات لوڈ ہو رہے ہیں…</span>
        </p>
      )}

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
          <AlertCircle size={15} className="shrink-0 text-amber-300" />
          <span>{error}</span>
        </div>
      )}

      {/* Adhan Audio Controls & Prayer Reminders Bar */}
      <div className="mt-4 rounded-xl border border-white/10 bg-black/25 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Play/Pause + Volume Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlayPause}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-300/40 bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-100 transition hover:bg-amber-500/30"
              aria-label={isPlaying ? "Pause Adhan" : "Play Adhan"}
            >
              {isPlaying ? <Pause size={15} /> : <Play size={15} />}
              <span>{isPlaying ? "Pause Adhan" : "Play Adhan"}</span>
            </button>

            <span className="max-w-[210px] truncate rounded-lg border border-white/10 bg-white/[.04] px-2.5 py-1 text-[11px] font-medium text-amber-100/90">
              {resolvedSlot === "fajrTrackId" ? "Fajr" : "Regular"}: {activeAdhanTrack.title}
            </span>

            <button
              type="button"
              onClick={() => updatePrefs((prev) => ({ ...prev, muted: !prev.muted }))}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[.05] text-slate-200 hover:bg-white/10"
              aria-label={prefs.muted ? "Unmute Adhan" : "Mute Adhan"}
              title={prefs.muted ? "Unmute" : "Mute"}
            >
              {prefs.muted || prefs.volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="ww-adhan-volume" className="sr-only">
                Adhan volume
              </label>
              <input
                id="ww-adhan-volume"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={prefs.muted ? 0 : prefs.volume}
                onChange={(e) => {
                  const vol = Number(e.target.value);
                  updatePrefs((prev) => ({ ...prev, volume: vol, muted: vol === 0 }));
                }}
                className="h-1.5 w-24 cursor-pointer accent-amber-400"
              />
              <span className="w-8 text-[11px] tabular-nums text-slate-400">
                {Math.round((prefs.muted ? 0 : prefs.volume) * 100)}%
              </span>
            </div>

            {audioDuration > 0 && (
              <span className="text-[11px] tabular-nums text-slate-400">
                {formatAudioTime(audioCurrentTime)} / {formatAudioTime(audioDuration)}
              </span>
            )}
          </div>

          {/* Reminder permission + Settings buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRequestNotificationPermission}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                prefs.remindersEnabled && notifPerm === "granted"
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                  : "border-white/15 bg-white/[.05] text-slate-200 hover:bg-white/10"
              }`}
            >
              {prefs.remindersEnabled && notifPerm === "granted" ? (
                <Bell size={14} />
              ) : (
                <BellOff size={14} />
              )}
              <span>
                {prefs.remindersEnabled && notifPerm === "granted"
                  ? "Reminders On"
                  : notifPerm === "denied"
                  ? "Notifications Blocked"
                  : "Enable Prayer Reminders"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              aria-expanded={showSettings}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.05] px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <SlidersHorizontal size={14} />
              <span>Method &amp; Alerts</span>
            </button>
          </div>
        </div>

        {/* Dedicated Regular Prayer Adhan & Fajr Adhan Selectors with Previous/Next Arrows */}
        <div className="mt-3.5 grid gap-2.5 border-t border-white/10 pt-3.5 md:grid-cols-2">
          {(
            [
              {
                slot: "regularTrackId" as const,
                shortName: "Regular",
                label: "Regular Prayer Adhan (Dhuhr · Asr · Maghrib · Isha)",
                accent: "text-emerald-200",
                border: "border-emerald-400/35 bg-emerald-500/[.06]",
                arrowClass:
                  "border-emerald-300/75 bg-emerald-500/25 text-white hover:border-emerald-200 hover:bg-emerald-400/40",
                testPrefix: "home-adhan-regular",
              },
              {
                slot: "fajrTrackId" as const,
                shortName: "Fajr",
                label: "Fajr Adhan Selection",
                accent: "text-amber-200",
                border: "border-amber-300/35 bg-amber-500/[.06]",
                arrowClass:
                  "border-amber-300/75 bg-amber-500/25 text-white hover:border-amber-200 hover:bg-amber-400/40",
                testPrefix: "home-adhan-fajr",
              },
            ] as const
          ).map(({ slot, shortName, label, accent, border, arrowClass, testPrefix }) => {
            const currentId = adhanSelection[slot];
            const currentIdx = Math.max(
              0,
              ADHAN_LIBRARY.findIndex((t) => t.id === currentId)
            );
            const currentTrack = ADHAN_LIBRARY[currentIdx] || ADHAN_LIBRARY[0];
            const isThisSlotActive = resolvedSlot === slot && isPlaying;
            const stepSlot = (delta: number) => {
              const nextTrack =
                ADHAN_LIBRARY[(currentIdx + delta + ADHAN_LIBRARY.length) % ADHAN_LIBRARY.length];
              const nextPrefs: AdhanSelectionPrefs = { ...adhanSelection, [slot]: nextTrack.id };
              setPreviewSlot(slot);
              setAdhanSelection(nextPrefs);
              saveAdhanPrefs(nextPrefs);
              setIsPlaying(false);
              setAudioStatus(
                slot === "fajrTrackId"
                  ? `Fajr Adhan set to ${nextTrack.title}.`
                  : `Regular Prayer Adhan set to ${nextTrack.title}.`
              );
            };
            const chooseSlot = (trackId: string) => {
              const nextTrack = getAdhanTrackById(trackId);
              const nextPrefs: AdhanSelectionPrefs = { ...adhanSelection, [slot]: nextTrack.id };
              setPreviewSlot(slot);
              setAdhanSelection(nextPrefs);
              saveAdhanPrefs(nextPrefs);
              setIsPlaying(false);
              setAudioStatus(
                slot === "fajrTrackId"
                  ? `Fajr Adhan set to ${nextTrack.title}.`
                  : `Regular Prayer Adhan set to ${nextTrack.title}.`
              );
            };

            return (
              <div
                key={slot}
                className={`min-w-0 rounded-xl border ${border} p-2.5`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${accent}`}>
                    {label}
                  </span>
                  <span className="shrink-0 rounded-full border border-white/15 bg-black/30 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-200">
                    {currentIdx + 1} / {ADHAN_LIBRARY.length}
                  </span>
                </div>
                <div className="flex min-w-0 items-center gap-1.5">
                  <button
                    type="button"
                    data-testid={`${testPrefix}-prev`}
                    onClick={() => stepSlot(-1)}
                    aria-label={`Previous ${shortName} Adhan`}
                    title={`Previous ${shortName} Adhan`}
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-sm transition active:scale-95 ${arrowClass}`}
                  >
                    <ChevronLeft size={18} strokeWidth={2.6} />
                  </button>
                  <select
                    aria-label={label}
                    value={currentId}
                    onChange={(e) => chooseSlot(e.target.value)}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-white/20 bg-[#0a1526] px-2 text-xs font-semibold text-white outline-none focus:border-amber-400"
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
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-sm transition active:scale-95 ${arrowClass}`}
                  >
                    <ChevronRight size={18} strokeWidth={2.6} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void previewSlotAudio(slot, currentTrack.id)}
                    aria-label={`${isThisSlotActive ? "Pause" : "Preview"} ${shortName} Adhan`}
                    title={`${isThisSlotActive ? "Pause" : "Preview"} ${shortName} Adhan`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-amber-200 transition hover:bg-amber-400/25 active:scale-95"
                  >
                    {isThisSlotActive ? <Pause size={14} /> : <Play size={14} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Autoplay / status notice */}
        {(audioStatus || reminderNotice) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
            <span>{audioStatus || reminderNotice}</span>
            {autoplayBlocked && (
              <button
                type="button"
                onClick={() => void playAdhan(false)}
                className="rounded-lg bg-amber-400/25 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-400/35"
              >
                Tap to Play Adhan
              </button>
            )}
          </div>
        )}

        {/* Expandable Calculation Method & Reminder Preferences */}
        {showSettings && (
          <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs text-slate-300">
                <span className="font-semibold text-white">Calculation Method</span>
                <select
                  value={prefs.method}
                  onChange={(e) =>
                    updatePrefs((prev) => ({ ...prev, method: Number(e.target.value) }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a1526] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400"
                >
                  {CALCULATION_METHODS.map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.name} ({method.region})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs text-slate-300">
                <span className="font-semibold text-white">Asr Juristic School</span>
                <select
                  value={prefs.school}
                  onChange={(e) =>
                    updatePrefs((prev) => ({
                      ...prev,
                      school: Number(e.target.value) as AsrSchool,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0a1526] px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400"
                >
                  <option value={1}>Hanafi (Standard in Pakistan &amp; South Asia)</option>
                  <option value={0}>Standard (Shafi, Maliki, Hanbali)</option>
                </select>
              </label>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-white">
                Select Prayers for Reminders
              </div>
              <div className="flex flex-wrap gap-2">
                {PRAYERS.map((prayer) => {
                  const checked = prefs.enabledPrayers[prayer.key];
                  return (
                    <label
                      key={prayer.key}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                        checked
                          ? "border-amber-300/40 bg-amber-400/15 text-amber-100"
                          : "border-white/10 bg-white/[.03] text-slate-400"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          updatePrefs((prev) => ({
                            ...prev,
                            enabledPrayers: {
                              ...prev.enabledPrayers,
                              [prayer.key]: e.target.checked,
                            },
                          }))
                        }
                        className="h-3.5 w-3.5 accent-amber-400"
                      />
                      <span>
                        {prayer.english} · {prayer.urdu}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.03] p-3 text-xs">
              <span>
                <span className="block font-semibold text-white">
                  Auto-play Adhan at prayer time (when tab is open)
                </span>
                <span className="mt-0.5 block text-[11px] text-slate-400">
                  Subject to browser autoplay policy; if blocked, an on-screen play prompt appears.
                </span>
              </span>
              <input
                type="checkbox"
                checked={prefs.autoPlayAdhan}
                onChange={(e) =>
                  updatePrefs((prev) => ({ ...prev, autoPlayAdhan: e.target.checked }))
                }
                className="h-4 w-4 shrink-0 accent-amber-400"
              />
            </label>
          </div>
        )}

        {/* Honest browser limitation & license notice */}
        <div className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-slate-400">
          <Info size={14} className="mt-0.5 shrink-0 text-amber-300/80" />
          <p>
            Browser reminders and Adhan playback operate while WeatherWise 360 is open in your browser; web browsers do not guarantee background alarms after the tab or browser is closed. Adhan audio: 12 verified CC0 / Public Domain recordings (Wikimedia Commons &amp; Internet Archive).
          </p>
        </div>
      </div>

      {/* Preserved Urdu RTL explanation */}
      <div className="mt-4 rounded-xl border border-amber-300/15 bg-black/20 p-4">
        <h3 className="font-semibold text-amber-200" dir="rtl" lang="ur">
          اذان کا مفہوم
        </h3>
        <p dir="rtl" lang="ur" className="mt-2 text-sm leading-7 text-slate-200">
          اذان مسلمانوں کو نماز کی طرف بلانے اور اللہ کی وحدانیت، حضرت محمد ﷺ کی رسالت اور نماز کی اہمیت یاد دلانے کا اعلان ہے۔ اس کا پیغام ہے کہ اللہ سب سے بڑا ہے، اللہ کے سوا کوئی معبود نہیں، اور کامیابی نماز قائم کرنے میں ہے۔
        </p>
        <p dir="rtl" lang="ur" className="mt-2 text-xs text-slate-400">
          یہ اوقات حسابی ہیں اور منتخب شدہ شہر کے ٹائم زون کے مطابق دکھائے جاتے ہیں؛ مقامی مسجد کے اعلان میں معمولی فرق ہو سکتا ہے۔ یاد دہانی اور اذان صرف اس وقت کام کرتے ہیں جب براؤزر میں ویب ایپ کھلی ہو۔
        </p>
      </div>
    </section>
  );
}
