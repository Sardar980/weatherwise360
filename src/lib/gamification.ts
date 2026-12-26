export type GamificationEventType =
  | "daily_checkin"
  | "visit_weather"
  | "visit_forecast"
  | "search_city"
  | "compare_cities"
  | "ask_assistant"
  | "check_aqi"
  | "check_prayer"
  | "quiz_correct"
  | "spot_rain"
  | "spot_high_uv"
  | "spot_wind";

export type AchievementHistoryEntry = {
  id: string;
  title: string;
  xp: number;
  category: "challenge" | "badge" | "quiz" | "streak" | "exploration";
  timestamp: number;
};

export type BadgeDefinition = {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  requirementText: string;
};

export type ChallengeDefinition = {
  id: string;
  period: "daily" | "weekly";
  title: string;
  description: string;
  target: number;
  xpReward: number;
  metricKey: keyof GamificationCounters;
  icon: string;
};

export type GamificationCounters = {
  checkins: number;
  citiesSearched: number;
  weatherVisits: number;
  forecastVisits: number;
  comparisons: number;
  assistantQuestions: number;
  quizCorrect: number;
  rainSpotted: number;
  highUvSpotted: number;
  windSpotted: number;
};

export type GamificationState = {
  xp: number;
  streak: number;
  longestStreak: number;
  lastCheckInDate: string; // YYYY-MM-DD
  dailyDate: string; // YYYY-MM-DD
  weeklyKey: string; // YYYY-W##
  dailyCounters: GamificationCounters;
  weeklyCounters: GamificationCounters;
  lifetimeCounters: GamificationCounters;
  claimedChallengeIds: string[];
  unlockedBadges: Record<string, number>; // badgeId -> unlocked timestamp
  citiesExplored: string[];
  history: AchievementHistoryEntry[];
};

export type LevelTier = {
  level: number;
  title: string;
  minXp: number;
  badge: string;
};

export const LEVEL_TIERS: LevelTier[] = [
  { level: 1, title: "Sky Novice", minXp: 0, badge: "🌤️" },
  { level: 2, title: "Cloud Watcher", minXp: 150, badge: "⛅" },
  { level: 3, title: "Storm Tracker", minXp: 350, badge: "⛈️" },
  { level: 4, title: "Climate Analyst", minXp: 650, badge: "📊" },
  { level: 5, title: "Atmosphere Pro", minXp: 1100, badge: "🌍" },
  { level: 6, title: "Global Meteorologist", minXp: 1700, badge: "🛰️" },
  { level: 7, title: "WeatherWise Master", minXp: 2500, badge: "👑" },
];

export const BADGES: BadgeDefinition[] = [
  {
    id: "first_checkin",
    title: "First Sky Check",
    description: "Completed your first daily WeatherWise check-in.",
    icon: "🌅",
    xpReward: 40,
    requirementText: "1 daily check-in",
  },
  {
    id: "streak_3",
    title: "3-Day Forecast Habit",
    description: "Maintained a 3-day consecutive weather tracking streak.",
    icon: "🔥",
    xpReward: 75,
    requirementText: "3-day streak",
  },
  {
    id: "streak_7",
    title: "Weekly Weather Guardian",
    description: "Maintained a 7-day consecutive tracking streak.",
    icon: "🏆",
    xpReward: 150,
    requirementText: "7-day streak",
  },
  {
    id: "globe_trotter",
    title: "Globe Trotter",
    description: "Explored live weather across 3 or more distinct cities.",
    icon: "🗺️",
    xpReward: 60,
    requirementText: "Explore 3 cities",
  },
  {
    id: "city_analyst",
    title: "City Strategist",
    description: "Compared weather conditions side-by-side in City Compare.",
    icon: "⚖️",
    xpReward: 50,
    requirementText: "1 city comparison",
  },
  {
    id: "forecast_planner",
    title: "Ahead of the Storm",
    description: "Inspected extended trends in Forecast Pro.",
    icon: "📈",
    xpReward: 45,
    requirementText: "Visit Forecast Pro",
  },
  {
    id: "assistant_explorer",
    title: "Weather Conversationalist",
    description: "Asked the Weather Assistant for clothing or safety guidance.",
    icon: "🤖",
    xpReward: 50,
    requirementText: "Ask 1 assistant question",
  },
  {
    id: "quiz_ace",
    title: "Meteorology Scholar",
    description: "Answered 3 Weather Trivia questions correctly.",
    icon: "🧠",
    xpReward: 80,
    requirementText: "3 correct quiz answers",
  },
  {
    id: "rain_chaser",
    title: "Rain Chaser",
    description: "Observed real rain or high precipitation conditions in live weather data.",
    icon: "🌧️",
    xpReward: 60,
    requirementText: "Spot live rain conditions",
  },
  {
    id: "uv_guardian",
    title: "UV Guardian",
    description: "Monitored elevated UV index conditions in real weather data.",
    icon: "☀️",
    xpReward: 55,
    requirementText: "Spot UV index >= 6",
  },
  {
    id: "wind_watcher",
    title: "Wind Watcher",
    description: "Tracked breezy or gusty live wind conditions (>= 20 km/h).",
    icon: "💨",
    xpReward: 55,
    requirementText: "Spot wind >= 20 km/h",
  },
  {
    id: "weather_studio_pro",
    title: "Studio Observer",
    description: "Explored live telemetry inside the Weather Studio.",
    icon: "✨",
    xpReward: 45,
    requirementText: "Visit Weather Studio",
  },
];

export const CHALLENGES: ChallengeDefinition[] = [
  {
    id: "daily_checkin_1",
    period: "daily",
    title: "Daily Sky Check-In",
    description: "Check in today to keep your WeatherWise streak alive.",
    target: 1,
    xpReward: 35,
    metricKey: "checkins",
    icon: "📅",
  },
  {
    id: "daily_city_search_2",
    period: "daily",
    title: "World Weather Scout",
    description: "Search or inspect weather for 2 cities today.",
    target: 2,
    xpReward: 45,
    metricKey: "citiesSearched",
    icon: "🌍",
  },
  {
    id: "daily_assistant_1",
    period: "daily",
    title: "Smart Briefing",
    description: "Ask the Weather Assistant a question about today's forecast.",
    target: 1,
    xpReward: 40,
    metricKey: "assistantQuestions",
    icon: "💬",
  },
  {
    id: "daily_quiz_2",
    period: "daily",
    title: "Atmospheric Quiz",
    description: "Answer 2 Weather Trivia questions correctly today.",
    target: 2,
    xpReward: 50,
    metricKey: "quizCorrect",
    icon: "🧠",
  },
  {
    id: "weekly_compare_2",
    period: "weekly",
    title: "Climate Comparator",
    description: "Compare cities side-by-side 2 times this week.",
    target: 2,
    xpReward: 90,
    metricKey: "comparisons",
    icon: "⚖️",
  },
  {
    id: "weekly_cities_5",
    period: "weekly",
    title: "Global Explorer",
    description: "Inspect live weather across 5 city searches this week.",
    target: 5,
    xpReward: 110,
    metricKey: "citiesSearched",
    icon: "🧭",
  },
  {
    id: "weekly_weather_spotter",
    period: "weekly",
    title: "Live Condition Spotter",
    description: "Spot breezy winds (>= 20 km/h) in real live weather telemetry.",
    target: 1,
    xpReward: 85,
    metricKey: "windSpotted",
    icon: "🌪️",
  },
  {
    id: "weekly_quiz_5",
    period: "weekly",
    title: "Weekly Meteorology Pro",
    description: "Answer 5 Weather Trivia questions correctly this week.",
    target: 5,
    xpReward: 120,
    metricKey: "quizCorrect",
    icon: "🎓",
  },
];

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  xp: number;
};

export const WEATHER_QUIZ_BANK: QuizQuestion[] = [
  {
    id: "q1",
    question: "What does a rapid drop in atmospheric surface pressure (hPa) usually indicate?",
    options: [
      "An approaching low-pressure system with clouds, wind, or rain",
      "Guaranteed clear, calm skies for the next week",
      "A drop in ocean salinity",
      "Higher visibility at night",
    ],
    correctIndex: 0,
    explanation: "Falling barometric pressure signals rising air and incoming weather fronts, often bringing clouds, wind, or precipitation.",
    xp: 25,
  },
  {
    id: "q2",
    question: "Which UV Index range is classified as 'Very High' and requires strong midday sun protection?",
    options: ["1 to 2", "3 to 5", "8 to 10", "0 to 1"],
    correctIndex: 2,
    explanation: "UV Index values from 8 to 10 are Very High, meaning unprotected skin can burn quickly around solar noon.",
    xp: 25,
  },
  {
    id: "q3",
    question: "What is the 'dew point' temperature?",
    options: [
      "The temperature at which water boils at sea level",
      "The temperature air must cool to reach 100% relative humidity and condense",
      "The highest temperature expected during the day",
      "The temperature measured 10 meters above ground",
    ],
    correctIndex: 1,
    explanation: "Dew point measures absolute moisture in the air; when air cools to the dew point, dew, fog, or clouds form.",
    xp: 25,
  },
  {
    id: "q4",
    question: "Why does 'Feels Like' (apparent temperature) differ from actual air temperature?",
    options: [
      "It factors in wind chill in cold air and humidity heat index in warm air",
      "It averages yesterday's and tomorrow's temperatures",
      "It only measures indoor temperature",
      "It converts Celsius to Kelvin",
    ],
    correctIndex: 0,
    explanation: "Wind speeds accelerate heat loss in cool weather, while high humidity slows sweat evaporation in warm weather.",
    xp: 25,
  },
  {
    id: "q5",
    question: "Which pollutant size is tracked by PM2.5 in Air Quality readings?",
    options: [
      "Particles 2.5 centimeters wide",
      "Fine inhalable particles 2.5 micrometers or smaller",
      "Raindrops larger than 2.5 millimeters",
      "Ozone molecules at 2.5 km altitude",
    ],
    correctIndex: 1,
    explanation: "PM2.5 refers to fine particulate matter ≤ 2.5 μm in diameter, small enough to penetrate deep into the lungs.",
    xp: 25,
  },
  {
    id: "q6",
    question: "What distinguishes wind gusts from sustained wind speed?",
    options: [
      "Gusts are brief, sudden increases in wind speed lasting a few seconds",
      "Gusts only happen over oceans",
      "Gusts are always slower than sustained winds",
      "Gusts measure wind direction only",
    ],
    correctIndex: 0,
    explanation: "Wind gusts represent short bursts above the average sustained wind speed and are critical for outdoor & travel safety.",
    xp: 25,
  },
  {
    id: "q7",
    question: "What does a US AQI score between 0 and 50 represent?",
    options: ["Hazardous", "Unhealthy", "Good air quality", "Severe dust storm"],
    correctIndex: 2,
    explanation: "A US AQI of 0–50 indicates clean, satisfactory air quality with little or no health risk.",
    xp: 25,
  },
  {
    id: "q8",
    question: "Why do coastal cities generally have milder temperature swings than inland cities?",
    options: [
      "Water heats up and cools down more slowly than land",
      "Oceans block all sunlight",
      "Coastal cities have zero humidity",
      "Wind never blows near coastlines",
    ],
    correctIndex: 0,
    explanation: "Water has a high heat capacity, moderating coastal temperatures compared to inland continental climates.",
    xp: 25,
  },
];

export const GAMIFICATION_KEY = "ww360-gamification-v1";
export const GAMIFICATION_EVENT = "ww360-gamification-update";

function emptyCounters(): GamificationCounters {
  return {
    checkins: 0,
    citiesSearched: 0,
    weatherVisits: 0,
    forecastVisits: 0,
    comparisons: 0,
    assistantQuestions: 0,
    quizCorrect: 0,
    rainSpotted: 0,
    highUvSpotted: 0,
    windSpotted: 0,
  };
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getIsoWeekKey(date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function getYesterdayKey(date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getTodayKey(prev);
}

export function getInitialGamificationState(): GamificationState {
  return {
    xp: 0,
    streak: 0,
    longestStreak: 0,
    lastCheckInDate: "",
    dailyDate: "",
    weeklyKey: "",
    dailyCounters: emptyCounters(),
    weeklyCounters: emptyCounters(),
    lifetimeCounters: emptyCounters(),
    claimedChallengeIds: [],
    unlockedBadges: {},
    citiesExplored: [],
    history: [],
  };
}

function normalizePeriods(state: GamificationState): GamificationState {
  const today = getTodayKey();
  const week = getIsoWeekKey();
  let next = state;

  if (state.dailyDate !== today) {
    next = {
      ...next,
      dailyDate: today,
      dailyCounters: emptyCounters(),
      claimedChallengeIds: next.claimedChallengeIds.filter((id) => !id.startsWith("daily_")),
    };
  }
  if (state.weeklyKey !== week) {
    next = {
      ...next,
      weeklyKey: week,
      weeklyCounters: emptyCounters(),
      claimedChallengeIds: next.claimedChallengeIds.filter((id) => !id.startsWith("weekly_")),
    };
  }
  return next;
}

export function loadGamificationState(): GamificationState {
  if (typeof window === "undefined") return getInitialGamificationState();
  try {
    const raw = localStorage.getItem(GAMIFICATION_KEY);
    if (!raw) return getInitialGamificationState();
    const parsed = JSON.parse(raw) as Partial<GamificationState>;
    const base = getInitialGamificationState();
    const merged: GamificationState = {
      ...base,
      ...parsed,
      dailyCounters: { ...emptyCounters(), ...(parsed.dailyCounters || {}) },
      weeklyCounters: { ...emptyCounters(), ...(parsed.weeklyCounters || {}) },
      lifetimeCounters: { ...emptyCounters(), ...(parsed.lifetimeCounters || {}) },
      claimedChallengeIds: Array.isArray(parsed.claimedChallengeIds)
        ? parsed.claimedChallengeIds
        : [],
      unlockedBadges:
        parsed.unlockedBadges && typeof parsed.unlockedBadges === "object"
          ? parsed.unlockedBadges
          : {},
      citiesExplored: Array.isArray(parsed.citiesExplored) ? parsed.citiesExplored : [],
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 50) : [],
    };
    return normalizePeriods(merged);
  } catch {
    return getInitialGamificationState();
  }
}

export function saveGamificationState(state: GamificationState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GAMIFICATION_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures
  }
  window.dispatchEvent(new CustomEvent<GamificationState>(GAMIFICATION_EVENT, { detail: state }));
}

export function getLevelProgress(xp: number) {
  let current = LEVEL_TIERS[0];
  let next: LevelTier | null = LEVEL_TIERS[1] || null;

  for (let i = 0; i < LEVEL_TIERS.length; i++) {
    if (xp >= LEVEL_TIERS[i].minXp) {
      current = LEVEL_TIERS[i];
      next = LEVEL_TIERS[i + 1] || null;
    }
  }

  const span = next ? next.minXp - current.minXp : 1;
  const earnedInTier = next ? xp - current.minXp : 1;
  const percent = next ? Math.max(0, Math.min(100, Math.round((earnedInTier / span) * 100))) : 100;
  const xpToNext = next ? Math.max(0, next.minXp - xp) : 0;

  return { current, next, percent, xpToNext };
}

function evaluateBadges(state: GamificationState): GamificationState {
  const now = Date.now();
  const unlocked = { ...state.unlockedBadges };
  let bonusXp = 0;
  const newHistory: AchievementHistoryEntry[] = [];

  const grant = (badgeId: string) => {
    if (unlocked[badgeId]) return;
    const def = BADGES.find((b) => b.id === badgeId);
    if (!def) return;
    unlocked[badgeId] = now;
    bonusXp += def.xpReward;
    newHistory.push({
      id: `badge-${badgeId}-${now}`,
      title: `Badge Unlocked: ${def.title}`,
      xp: def.xpReward,
      category: "badge",
      timestamp: now,
    });
  };

  if (state.lifetimeCounters.checkins >= 1) grant("first_checkin");
  if (state.longestStreak >= 3) grant("streak_3");
  if (state.longestStreak >= 7) grant("streak_7");
  if (state.citiesExplored.length >= 3) grant("globe_trotter");
  if (state.lifetimeCounters.comparisons >= 1) grant("city_analyst");
  if (state.lifetimeCounters.forecastVisits >= 1) grant("forecast_planner");
  if (state.lifetimeCounters.assistantQuestions >= 1) grant("assistant_explorer");
  if (state.lifetimeCounters.quizCorrect >= 3) grant("quiz_ace");
  if (state.lifetimeCounters.rainSpotted >= 1) grant("rain_chaser");
  if (state.lifetimeCounters.highUvSpotted >= 1) grant("uv_guardian");
  if (state.lifetimeCounters.windSpotted >= 1) grant("wind_watcher");
  if (state.lifetimeCounters.weatherVisits >= 1) grant("weather_studio_pro");

  if (newHistory.length === 0) return state;

  return {
    ...state,
    xp: state.xp + bonusXp,
    unlockedBadges: unlocked,
    history: [...newHistory, ...state.history].slice(0, 50),
  };
}

function incrementCounter(
  state: GamificationState,
  key: keyof GamificationCounters,
  amount = 1
): GamificationState {
  return {
    ...state,
    dailyCounters: { ...state.dailyCounters, [key]: state.dailyCounters[key] + amount },
    weeklyCounters: { ...state.weeklyCounters, [key]: state.weeklyCounters[key] + amount },
    lifetimeCounters: { ...state.lifetimeCounters, [key]: state.lifetimeCounters[key] + amount },
  };
}

/**
 * Record a real user interaction across WeatherWise360 and persist XP, streaks, challenges, and badges.
 */
export function recordGamificationEvent(
  eventType: GamificationEventType,
  meta?: { city?: string; label?: string; xpOverride?: number }
): GamificationState {
  let state = loadGamificationState();
  const now = Date.now();
  const today = getTodayKey();
  const yesterday = getYesterdayKey();

  const addHistory = (
    title: string,
    xp: number,
    category: AchievementHistoryEntry["category"]
  ) => {
    state = {
      ...state,
      xp: state.xp + xp,
      history: [
        { id: `${eventType}-${now}-${Math.random().toString(36).slice(2, 6)}`, title, xp, category, timestamp: now },
        ...state.history,
      ].slice(0, 50),
    };
  };

  if (eventType === "daily_checkin") {
    if (state.lastCheckInDate !== today) {
      const nextStreak = state.lastCheckInDate === yesterday ? state.streak + 1 : 1;
      const longestStreak = Math.max(state.longestStreak, nextStreak);
      state = {
        ...state,
        streak: nextStreak,
        longestStreak,
        lastCheckInDate: today,
      };
      state = incrementCounter(state, "checkins", 1);
      addHistory(`Daily Check-In (Day ${nextStreak} Streak)`, 20, "streak");
    }
  } else if (eventType === "search_city") {
    state = incrementCounter(state, "citiesSearched", 1);
    if (meta?.city) {
      const clean = meta.city.trim();
      if (clean && !state.citiesExplored.some((c) => c.toLowerCase() === clean.toLowerCase())) {
        state = {
          ...state,
          citiesExplored: [clean, ...state.citiesExplored].slice(0, 40),
        };
        addHistory(`Explored ${clean}`, 15, "exploration");
      }
    }
  } else if (eventType === "visit_weather") {
    const firstToday = state.dailyCounters.weatherVisits === 0;
    state = incrementCounter(state, "weatherVisits", 1);
    if (firstToday) addHistory("Opened Weather Studio", 10, "exploration");
  } else if (eventType === "visit_forecast") {
    const firstToday = state.dailyCounters.forecastVisits === 0;
    state = incrementCounter(state, "forecastVisits", 1);
    if (firstToday) addHistory("Reviewed Forecast Pro", 10, "exploration");
  } else if (eventType === "compare_cities") {
    state = incrementCounter(state, "comparisons", 1);
    addHistory(meta?.label || "Compared Cities", 20, "exploration");
  } else if (eventType === "ask_assistant") {
    state = incrementCounter(state, "assistantQuestions", 1);
    addHistory("Asked Weather Assistant", 15, "exploration");
  } else if (eventType === "quiz_correct") {
    state = incrementCounter(state, "quizCorrect", 1);
    addHistory(meta?.label || "Correct Weather Quiz Answer", meta?.xpOverride ?? 25, "quiz");
  } else if (eventType === "spot_rain") {
    if (state.dailyCounters.rainSpotted === 0) {
      state = incrementCounter(state, "rainSpotted", 1);
      addHistory(`Spotted live rain in ${meta?.city || "active city"}`, 20, "exploration");
    }
  } else if (eventType === "spot_high_uv") {
    if (state.dailyCounters.highUvSpotted === 0) {
      state = incrementCounter(state, "highUvSpotted", 1);
      addHistory(`Monitored elevated UV in ${meta?.city || "active city"}`, 20, "exploration");
    }
  } else if (eventType === "spot_wind") {
    if (state.dailyCounters.windSpotted === 0) {
      state = incrementCounter(state, "windSpotted", 1);
      addHistory(`Tracked strong wind in ${meta?.city || "active city"}`, 20, "exploration");
    }
  }

  state = evaluateBadges(state);
  saveGamificationState(state);
  return state;
}

export function claimChallengeReward(challengeId: string): GamificationState {
  let state = loadGamificationState();
  const def = CHALLENGES.find((c) => c.id === challengeId);
  if (!def) return state;
  if (state.claimedChallengeIds.includes(challengeId)) return state;

  const counters = def.period === "daily" ? state.dailyCounters : state.weeklyCounters;
  if (counters[def.metricKey] < def.target) return state;

  const now = Date.now();
  state = {
    ...state,
    xp: state.xp + def.xpReward,
    claimedChallengeIds: [...state.claimedChallengeIds, challengeId],
    history: [
      {
        id: `challenge-${challengeId}-${now}`,
        title: `Completed ${def.period === "daily" ? "Daily" : "Weekly"} Challenge: ${def.title}`,
        xp: def.xpReward,
        category: "challenge" as const,
        timestamp: now,
      },
      ...state.history,
    ].slice(0, 50),
  };

  state = evaluateBadges(state);
  saveGamificationState(state);
  return state;
}
