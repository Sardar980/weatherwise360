"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Info,
  LoaderCircle,
  MapPin,
  Send,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import CitySearch from "@/components/CitySearch";
import {
  ActiveLocation,
  CitySuggestion,
  FALLBACK_LOCATION,
  LOCATION_CHANGE_EVENT,
  buildActiveLocation,
  getInitialPageLocation,
  reverseGeocodeCoordinates,
  saveActiveLocation,
  searchCities,
  setAutoLocationPreference,
} from "@/lib/location";
import {
  DetailedWeatherBundle,
  computeComfortScore,
  deriveLiveAlerts,
  describeUsAqi,
  describeWeatherCode,
  fetchDetailedWeather,
} from "@/lib/weather";
import { recordGamificationEvent } from "@/lib/gamification";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  engineMode?: "ai" | "rule-based";
  provider?: string;
  timestamp: string;
};

const QUICK_PROMPTS = [
  "What should I wear today?",
  "Is it good for outdoor running or walking?",
  "Compare Islamabad and London",
  "Explain today's alerts and safety tips",
  "Summarize the 7-day forecast",
  "Explain today's UV index and air quality",
];

export default function WeatherAssistantPage() {
  const [location, setLocation] = useState<ActiveLocation>(FALLBACK_LOCATION);
  const [ready, setReady] = useState(false);
  const [bundle, setBundle] = useState<DetailedWeatherBundle | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [weatherError, setWeatherError] = useState("");

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [engineInfo, setEngineInfo] = useState<{
    mode: "ai" | "rule-based" | "unknown";
    provider: string;
  }>({ mode: "unknown", provider: "Checking assistant engine..." });

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Welcome to the WeatherWise 360 Weather Assistant! Ask me about today's live conditions, clothing & umbrella preparation, outdoor activity suitability, active weather alerts, or upcoming 7-day trends.",
      timestamp: "Ready",
    },
  ]);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const pendingQueryRef = useRef<string | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setLocation(getInitialPageLocation());
      const q = new URLSearchParams(window.location.search).get("q");
      if (q && q.trim()) {
        pendingQueryRef.current = q.trim();
        setInput(q.trim());
      }
      setReady(true);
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
    if (!ready) return;
    const controller = new AbortController();
    let active = true;

    async function load() {
      setLoadingWeather(true);
      setWeatherError("");
      try {
        const result = await fetchDetailedWeather(
          location.latitude,
          location.longitude,
          7,
          controller.signal
        );
        if (active) setBundle(result);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (active) setWeatherError("Live weather context could not be loaded.");
      } finally {
        if (active) setLoadingWeather(false);
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [location.latitude, location.longitude, ready]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const applyCity = useCallback((place: CitySuggestion) => {
    setAutoLocationPreference(false);
    const next = buildActiveLocation({
      city: place.name,
      region: place.region,
      country: place.country,
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: place.timezone,
      source: "selected",
    });
    setLocation(next);
    saveActiveLocation(next);
    recordGamificationEvent("search_city", { city: next.city });
  }, []);

  const handleSubmitCity = useCallback(
    async (q: string) => {
      try {
        const matches = await searchCities(q, 1);
        if (matches[0]) applyCity(matches[0]);
      } catch {
        // Ignore
      }
    },
    [applyCity]
  );

  const handleUseMyLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const place = await reverseGeocodeCoordinates(pos.coords.latitude, pos.coords.longitude);
          setAutoLocationPreference(true);
          const next = buildActiveLocation({
            city: place.city,
            region: place.region,
            country: place.country,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
            source: "gps",
          });
          setLocation(next);
          saveActiveLocation(next);
        } finally {
          setGpsLoading(false);
        }
      },
      () => setGpsLoading(false),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }, []);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending || !bundle) return;

    const timeLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: timeLabel,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const condition = describeWeatherCode(bundle.current.weather_code, bundle.current.is_day);
      const alerts = deriveLiveAlerts(bundle);
      const visibilityKm =
        bundle.hourly.visibility?.[0] !== undefined
          ? (bundle.hourly.visibility[0] / 1000).toFixed(1)
          : null;

      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          weather: {
            cityLabel: location.fullLabel,
            timezone: bundle.timezone,
            temperatureC: bundle.current.temperature_2m,
            feelsLikeC: bundle.current.apparent_temperature,
            condition: condition.label,
            humidity: bundle.current.relative_humidity_2m,
            windKmh: bundle.current.wind_speed_10m,
            gustsKmh: bundle.current.wind_gusts_10m,
            pressureHpa: bundle.current.surface_pressure,
            uvMax: bundle.daily.uv_index_max[0] ?? 0,
            rainProbToday: bundle.daily.precipitation_probability_max[0] ?? 0,
            rainMmToday: bundle.daily.precipitation_sum[0] ?? 0,
            usAqi: bundle.airQuality?.us_aqi ?? null,
            visibilityKm,
            alerts,
            nextDays: bundle.daily.time.slice(0, 7).map((date, i) => ({
              date,
              maxC: bundle.daily.temperature_2m_max[i],
              minC: bundle.daily.temperature_2m_min[i],
              rainProb: bundle.daily.precipitation_probability_max[i] ?? 0,
              condition: describeWeatherCode(bundle.daily.weather_code[i] ?? 0, 1).label,
            })),
          },
        }),
      });

      const json = await response.json();
      if (!response.ok) {
        throw new Error(json.error || "Assistant request failed.");
      }

      const mode: "ai" | "rule-based" = json.mode === "ai" ? "ai" : "rule-based";
      const provider = String(json.provider || "WeatherWise Engine");
      setEngineInfo({ mode, provider });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: json.reply,
          engineMode: mode,
          provider,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);

      recordGamificationEvent("ask_assistant");
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text:
            err instanceof Error
              ? err.message
              : "Could not reach the assistant right now. Please try again.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const condition = bundle
    ? describeWeatherCode(bundle.current.weather_code, bundle.current.is_day)
    : null;
  const alerts = bundle ? deriveLiveAlerts(bundle) : [];
  const aqiMeta = describeUsAqi(bundle?.airQuality?.us_aqi);
  const comfort = bundle
    ? computeComfortScore({
        tempC: bundle.current.temperature_2m,
        humidity: bundle.current.relative_humidity_2m,
        windKmh: bundle.current.wind_speed_10m,
        uv: bundle.daily.uv_index_max[0] ?? 0,
        aqi: bundle.airQuality?.us_aqi,
        rainProb: bundle.daily.precipitation_probability_max[0] ?? 0,
      })
    : null;

  return (
    <AppShell
      eyebrow="WEATHER ASSISTANT · CONVERSATIONAL INTELLIGENCE"
      title="Weather Assistant"
      subtitle="Ask natural questions about live forecasts, clothing preparation, outdoor activities, and safety alerts."
      headerRight={
        <button
          type="button"
          onClick={() =>
            setMessages([
              {
                id: `reset-${Date.now()}`,
                role: "assistant",
                text: `Conversation cleared. Ready to answer questions about ${location.fullLabel}.`,
                timestamp: "Now",
              },
            ])
          }
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.06] px-3 text-xs font-semibold text-slate-200 hover:bg-white/15"
        >
          <Trash2 size={14} /> Clear Chat
        </button>
      }
    >
      {/* Transparent Engine Connection Disclosure */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/25 bg-sky-500/10 px-4 py-3 text-xs">
        <div className="flex items-start gap-2.5 text-sky-100">
          <Info size={16} className="mt-0.5 shrink-0 text-sky-300" />
          <div>
            <strong className="text-white">
              {engineInfo.mode === "ai"
                ? `Live Generative AI Connected (${engineInfo.provider})`
                : engineInfo.mode === "rule-based"
                ? `Deterministic Weather Engine Active (${engineInfo.provider})`
                : "Grounded in Live Open-Meteo Telemetry"}
            </strong>
            <p className="mt-0.5 text-[11px] text-sky-200/85">
              {engineInfo.mode === "ai"
                ? "Responses are generated by a configured live AI model grounded in real-time weather data."
                : "Uses live Open-Meteo weather, AQI, UV & alert data. Connects automatically to Gemini or OpenAI when GEMINI_API_KEY or OPENAI_API_KEY is configured — never simulates an AI connection."}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[330px_1fr]">
        {/* Left Context Column */}
        <aside className="space-y-4">
          <div className="ww-glass-card p-4">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">
              Active Weather Context
            </div>
            <CitySearch
              onSelectCity={applyCity}
              onSubmitQuery={(q) => void handleSubmitCity(q)}
              onUseMyLocation={handleUseMyLocation}
              gpsLoading={gpsLoading}
              autoLocationEnabled={location.source === "gps"}
              placeholder="Switch city..."
              compact
            />

            {loadingWeather && !bundle ? (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                <LoaderCircle size={15} className="animate-spin text-sky-400" />
                Loading telemetry...
              </div>
            ) : weatherError ? (
              <p className="mt-3 text-xs text-amber-300">{weatherError}</p>
            ) : bundle && condition ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <MapPin size={13} className="text-sky-400" />
                      {location.displayName}
                    </div>
                    <div className="mt-1 text-3xl font-bold text-white">
                      {Math.round(bundle.current.temperature_2m)}°C
                    </div>
                    <div className="text-xs text-slate-400">
                      {condition.label} · Feels {Math.round(bundle.current.apparent_temperature)}°C
                    </div>
                  </div>
                  <span className="text-4xl">{condition.emoji}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-white/[.04] p-2.5">
                    <div className="text-slate-400">Rain Chance</div>
                    <strong className="text-sky-300">
                      {bundle.daily.precipitation_probability_max[0] ?? 0}%
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white/[.04] p-2.5">
                    <div className="text-slate-400">Wind / Gusts</div>
                    <strong className="text-white">
                      {Math.round(bundle.current.wind_speed_10m)} /{" "}
                      {Math.round(bundle.current.wind_gusts_10m)} km/h
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white/[.04] p-2.5">
                    <div className="text-slate-400">US AQI</div>
                    <strong className={aqiMeta.colorClass}>
                      {bundle.airQuality?.us_aqi ? Math.round(bundle.airQuality.us_aqi) : "—"} (
                      {aqiMeta.label})
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white/[.04] p-2.5">
                    <div className="text-slate-400">Comfort</div>
                    <strong className="text-emerald-300">
                      {comfort?.score}/100 ({comfort?.label})
                    </strong>
                  </div>
                </div>

                {alerts.length > 0 && (
                  <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle size={14} /> {alerts.length} Active Advisory
                    </div>
                    <p className="mt-1 text-[11px]">{alerts[0].title}</p>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          <div className="ww-glass-card p-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles size={13} /> Suggested Prompts
            </div>
            <div className="flex flex-col gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={!bundle || sending}
                  onClick={() => void sendQuestion(prompt)}
                  className="rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-left text-xs text-slate-200 transition hover:border-sky-400/40 hover:bg-sky-500/15 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Conversational Panel */}
        <section className="ww-glass-card flex min-h-[540px] flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : ""}`}
                >
                  <div
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${
                      isUser
                        ? "border-sky-400/40 bg-sky-500/20 text-sky-200"
                        : "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                    }`}
                  >
                    {isUser ? <User size={16} /> : <Bot size={16} />}
                  </div>

                  <div
                    className={`max-w-[85%] rounded-2xl border px-4 py-3 text-sm leading-6 ${
                      isUser
                        ? "border-sky-400/35 bg-sky-600/25 text-white"
                        : "border-white/10 bg-white/[.05] text-slate-100"
                    }`}
                  >
                    <div className="whitespace-pre-line">{msg.text}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                      <span>{msg.timestamp}</span>
                      {msg.provider && (
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-slate-300">
                          {msg.engineMode === "ai" ? `AI · ${msg.provider}` : msg.provider}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-center gap-2.5 text-xs text-slate-400">
                <LoaderCircle size={16} className="animate-spin text-emerald-400" />
                Analyzing live atmospheric telemetry for {location.city}...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="flex items-center gap-2 border-t border-white/10 bg-black/20 p-3 sm:p-4"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                bundle
                  ? `Ask about ${location.city}'s weather, clothing, alerts, or outdoor plans...`
                  : "Loading live weather context..."
              }
              disabled={!bundle || sending}
              aria-label="Ask Weather Assistant"
              className="h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-900/90 px-4 text-sm text-white placeholder:text-slate-400 outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={!bundle || sending || !input.trim()}
              aria-label="Send message"
              className="primary-btn inline-flex h-11 items-center gap-2 px-4 text-xs disabled:opacity-50"
            >
              <Send size={15} />
              <span className="hidden sm:inline">Ask</span>
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
