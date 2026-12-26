export type PrayerKey = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

export type PrayerDefinition = {
  key: PrayerKey;
  english: string;
  urdu: string;
  emoji: string;
};

export const PRAYERS: PrayerDefinition[] = [
  { key: "Fajr", english: "Fajr", urdu: "فجر", emoji: "🌅" },
  { key: "Dhuhr", english: "Dhuhr", urdu: "ظہر", emoji: "☀️" },
  { key: "Asr", english: "Asr", urdu: "عصر", emoji: "🌤️" },
  { key: "Maghrib", english: "Maghrib", urdu: "مغرب", emoji: "🌇" },
  { key: "Isha", english: "Isha", urdu: "عشاء", emoji: "🌙" },
];

export type CalculationMethodOption = {
  id: number;
  name: string;
  urdu: string;
  region: string;
};

export const CALCULATION_METHODS: CalculationMethodOption[] = [
  { id: 1, name: "University of Islamic Sciences, Karachi", urdu: "جامعہ علومِ اسلامیہ کراچی", region: "Pakistan & South Asia" },
  { id: 2, name: "Islamic Society of North America (ISNA)", urdu: "اسنا (شمالی امریکہ)", region: "North America" },
  { id: 3, name: "Muslim World League (MWL)", urdu: "رابطہ عالمِ اسلامی", region: "Global / Europe" },
  { id: 4, name: "Umm Al-Qura University, Makkah", urdu: "ام القریٰ یونیورسٹی، مکہ", region: "Saudi Arabia" },
  { id: 5, name: "Egyptian General Authority of Survey", urdu: "مصری جنرل اتھارٹی", region: "Egypt & Africa" },
  { id: 13, name: "Diyanet İşleri Başkanlığı, Turkey", urdu: "دیانت، ترکی", region: "Turkey" },
  { id: 15, name: "Moonsighting Committee Worldwide", urdu: "مون سائٹنگ کمیٹی", region: "Global" },
  { id: 16, name: "Dubai (UAE)", urdu: "دبئی (متحدہ عرب امارات)", region: "UAE" },
  { id: 9, name: "Kuwait", urdu: "کویت", region: "Kuwait" },
  { id: 10, name: "Qatar", urdu: "قطر", region: "Qatar" },
  { id: 11, name: "Majlis Ugama Islam Singapura", urdu: "سنگاپور", region: "Singapore" },
];

export type AsrSchool = 0 | 1; // 0 = Standard (Shafi/Maliki/Hanbali), 1 = Hanafi

export type PrayerPreferences = {
  method: number;
  school: AsrSchool;
  volume: number;
  muted: boolean;
  remindersEnabled: boolean;
  autoPlayAdhan: boolean;
  enabledPrayers: Record<PrayerKey, boolean>;
};

export const PRAYER_PREFS_KEY = "ww360-prayer-prefs-v1";
export const PRAYER_NOTIFIED_KEY = "ww360-prayer-notified-v1";
export const ADHAN_AUDIO_SRC = "/audio/adhan.mp3";

export const DEFAULT_PRAYER_PREFS: PrayerPreferences = {
  method: 1,
  school: 1,
  volume: 0.8,
  muted: false,
  remindersEnabled: false,
  autoPlayAdhan: false,
  enabledPrayers: {
    Fajr: true,
    Dhuhr: true,
    Asr: true,
    Maghrib: true,
    Isha: true,
  },
};

export function loadPrayerPreferences(): PrayerPreferences {
  if (typeof window === "undefined") return DEFAULT_PRAYER_PREFS;
  try {
    const raw = localStorage.getItem(PRAYER_PREFS_KEY);
    if (!raw) return DEFAULT_PRAYER_PREFS;
    const parsed = JSON.parse(raw) as Partial<PrayerPreferences>;
    return {
      method:
        typeof parsed.method === "number" && CALCULATION_METHODS.some((m) => m.id === parsed.method)
          ? parsed.method
          : DEFAULT_PRAYER_PREFS.method,
      school: parsed.school === 0 || parsed.school === 1 ? parsed.school : DEFAULT_PRAYER_PREFS.school,
      volume:
        typeof parsed.volume === "number" && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_PRAYER_PREFS.volume,
      muted: Boolean(parsed.muted),
      remindersEnabled: Boolean(parsed.remindersEnabled),
      autoPlayAdhan: Boolean(parsed.autoPlayAdhan),
      enabledPrayers: {
        Fajr: parsed.enabledPrayers?.Fajr ?? true,
        Dhuhr: parsed.enabledPrayers?.Dhuhr ?? true,
        Asr: parsed.enabledPrayers?.Asr ?? true,
        Maghrib: parsed.enabledPrayers?.Maghrib ?? true,
        Isha: parsed.enabledPrayers?.Isha ?? true,
      },
    };
  } catch {
    return DEFAULT_PRAYER_PREFS;
  }
}

export function savePrayerPreferences(prefs: PrayerPreferences): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PRAYER_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage failures
  }
}

export function getDatePartsInTimezone(date: Date, timezone?: string) {
  const safeZone = timezone && timezone !== "auto" ? timezone : undefined;
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: safeZone,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    formatter = new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  }

  const parts = formatter.formatToParts(date);
  const get = (type: string, fallback: string) =>
    parts.find((p) => p.type === type)?.value || fallback;

  const day = get("day", "01");
  const month = get("month", "01");
  const year = get("year", "2026");
  const hour = Number(get("hour", "0"));
  const minute = Number(get("minute", "0"));
  const second = Number(get("second", "0"));

  return {
    day,
    month,
    year,
    aladhanDate: `${day}-${month}-${year}`,
    isoDate: `${year}-${month}-${day}`,
    hour,
    minute,
    second,
    totalSeconds: hour * 3600 + minute * 60 + second,
  };
}

export function normalizePrayerTime(raw?: string): string {
  if (!raw) return "--:--";
  const match = raw.match(/(\d{1,2}):(\d{2})/);
  if (!match) return "--:--";
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

export function prayerTimeToSeconds(hhmm: string): number | null {
  const match = hhmm.match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 3600 + m * 60;
}

export function formatCountdown(totalSeconds: number) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return {
    hours,
    minutes,
    seconds,
    digital: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(
      seconds
    ).padStart(2, "0")}`,
  };
}

export function hasNotifiedPrayer(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(PRAYER_NOTIFIED_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(key);
  } catch {
    return false;
  }
}

export function markPrayerNotified(key: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(PRAYER_NOTIFIED_KEY);
    const prev = raw ? (JSON.parse(raw) as string[]) : [];
    const next = Array.isArray(prev) ? [key, ...prev.filter((k) => k !== key)].slice(0, 40) : [key];
    localStorage.setItem(PRAYER_NOTIFIED_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}
