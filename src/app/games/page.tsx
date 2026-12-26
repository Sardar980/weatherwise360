"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Brain,
  CloudLightning,
  Flame,
  Gamepad2,
  Heart,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Thermometer,
  Trophy,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { recordGamificationEvent } from "@/lib/gamification";
import { describeWeatherCode } from "@/lib/weather";

type GameTab = "storm-catcher" | "climate-match" | "temp-guessr";

const SCORES_KEY = "ww360-arcade-scores-v1";

type ArcadeScores = {
  stormBest: number;
  matchBestMoves: number | null;
  tempBestStreak: number;
  gamesPlayed: number;
};

const DEFAULT_SCORES: ArcadeScores = {
  stormBest: 0,
  matchBestMoves: null,
  tempBestStreak: 0,
  gamesPlayed: 0,
};

function loadScores(): ArcadeScores {
  if (typeof window === "undefined") return DEFAULT_SCORES;
  try {
    const raw = window.localStorage.getItem(SCORES_KEY);
    if (!raw) return DEFAULT_SCORES;
    return { ...DEFAULT_SCORES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SCORES;
  }
}

function saveScores(next: ArcadeScores) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SCORES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

// ---------- Game 1: Storm Catcher (HTML5 Canvas) ----------
type FallingItem = {
  x: number;
  y: number;
  vy: number;
  kind: "rain" | "sun" | "bolt";
  radius: number;
};

function StormCatcherGame({
  bestScore,
  onGameEnd,
}: {
  bestScore: number;
  onGameEnd: (score: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [statusText, setStatusText] = useState("Tap Start to catch raindrops (+10) and sun orbs (+25) while dodging lightning bolts.");

  const stateRef = useRef({
    running: false,
    playerX: 180,
    score: 0,
    lives: 3,
    items: [] as FallingItem[],
    spawnTick: 0,
    keys: { left: false, right: false },
  });

  const startGame = () => {
    stateRef.current = {
      running: true,
      playerX: 180,
      score: 0,
      lives: 3,
      items: [],
      spawnTick: 0,
      keys: { left: false, right: false },
    };
    setScore(0);
    setLives(3);
    setStatusText("Live round! Drag on screen or use Left / Right keys.");
    setRunning(true);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") stateRef.current.keys.left = true;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") stateRef.current.keys.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") stateRef.current.keys.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") stateRef.current.keys.right = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;
      const st = stateRef.current;

      // Sky gradient
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#081734");
      bg.addColorStop(1, "#112b57");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle horizon grid
      ctx.strokeStyle = "rgba(125, 211, 252, 0.08)";
      ctx.lineWidth = 1;
      for (let y = 40; y < H; y += 45) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      if (st.running) {
        if (st.keys.left) st.playerX -= 6.5;
        if (st.keys.right) st.playerX += 6.5;
        st.playerX = Math.max(36, Math.min(W - 36, st.playerX));

        st.spawnTick += 1;
        const spawnEvery = Math.max(18, 42 - Math.floor(st.score / 80));
        if (st.spawnTick >= spawnEvery) {
          st.spawnTick = 0;
          const r = Math.random();
          const kind: FallingItem["kind"] = r < 0.28 ? "bolt" : r < 0.48 ? "sun" : "rain";
          st.items.push({
            x: 24 + Math.random() * (W - 48),
            y: -18,
            vy: 2.6 + Math.random() * 2.2 + Math.min(3.5, st.score / 220),
            kind,
            radius: kind === "sun" ? 13 : 11,
          });
        }

        const catchY = H - 36;
        const remaining: FallingItem[] = [];
        for (const item of st.items) {
          item.y += item.vy;
          const hit = Math.abs(item.x - st.playerX) < 42 && Math.abs(item.y - catchY) < 22;
          if (hit) {
            if (item.kind === "bolt") {
              st.lives -= 1;
              setLives(st.lives);
              if (st.lives <= 0) {
                st.running = false;
                setRunning(false);
                setStatusText(`Round complete! Final score: ${st.score} pts. XP awarded to Weather Quest.`);
                onGameEnd(st.score);
              }
            } else {
              st.score += item.kind === "sun" ? 25 : 10;
              setScore(st.score);
            }
            continue;
          }
          if (item.y < H + 24) {
            remaining.push(item);
          }
        }
        st.items = remaining;
      }

      // Draw falling items
      for (const item of st.items) {
        ctx.save();
        if (item.kind === "rain") {
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#e0f2fe";
          ctx.beginPath();
          ctx.arc(item.x - 3, item.y - 3, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (item.kind === "sun") {
          ctx.fillStyle = "#fbbf24";
          ctx.beginPath();
          ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#fef3c7";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = "#f43f5e";
          ctx.beginPath();
          ctx.moveTo(item.x + 2, item.y - 14);
          ctx.lineTo(item.x - 9, item.y + 1);
          ctx.lineTo(item.x - 1, item.y + 1);
          ctx.lineTo(item.x - 5, item.y + 15);
          ctx.lineTo(item.x + 10, item.y - 2);
          ctx.lineTo(item.x + 2, item.y - 2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw weather collector vessel
      const px = st.playerX;
      const py = H - 34;
      const barGrad = ctx.createLinearGradient(px - 36, py, px + 36, py);
      barGrad.addColorStop(0, "#38bdf8");
      barGrad.addColorStop(0.5, "#60a5fa");
      barGrad.addColorStop(1, "#34d399");
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(px - 36, py - 9, 72, 18, 9);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [onGameEnd]);

  const handlePointerMove = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !stateRef.current.running) return;
    const rect = canvas.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * canvas.width;
    stateRef.current.playerX = Math.max(36, Math.min(canvas.width - 36, relX));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 font-bold text-sky-200">
            Score: {score}
          </span>
          <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 font-bold text-amber-200">
            Best: {bestScore}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1 font-bold text-rose-200">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Heart
                key={idx}
                size={12}
                className={idx < lives ? "fill-rose-400 text-rose-400" : "text-slate-600"}
              />
            ))}
          </span>
        </div>
        <button
          type="button"
          onClick={startGame}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400"
        >
          <Play size={14} /> {running ? "Restart" : "Start Game"}
        </button>
      </div>

      <p className="text-xs text-slate-300">{statusText}</p>

      <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-white/15 bg-slate-950 shadow-xl">
        <canvas
          ref={canvasRef}
          width={360}
          height={340}
          onMouseMove={(e) => handlePointerMove(e.clientX)}
          onTouchMove={(e) => {
            if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
          }}
          onTouchStart={(e) => {
            if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
          }}
          className="block w-full touch-none select-none cursor-ew-resize"
        />
      </div>

      <div className="mx-auto grid max-w-md grid-cols-2 gap-3">
        <button
          type="button"
          onPointerDown={() => {
            stateRef.current.keys.left = true;
          }}
          onPointerUp={() => {
            stateRef.current.keys.left = false;
          }}
          onPointerLeave={() => {
            stateRef.current.keys.left = false;
          }}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[.06] text-xs font-semibold text-white active:bg-sky-500/30"
        >
          <ArrowLeft size={15} /> Move Left
        </button>
        <button
          type="button"
          onPointerDown={() => {
            stateRef.current.keys.right = true;
          }}
          onPointerUp={() => {
            stateRef.current.keys.right = false;
          }}
          onPointerLeave={() => {
            stateRef.current.keys.right = false;
          }}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[.06] text-xs font-semibold text-white active:bg-sky-500/30"
        >
          Move Right <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

// ---------- Game 2: Climate Match (Meteorology Memory Puzzle) ----------
type MemoryCard = {
  uid: number;
  pairId: string;
  symbol: string;
  label: string;
};

const MATCH_PAIRS = [
  { pairId: "cumulonimbus", symbol: "⛈️", label: "Storm Cell" },
  { pairId: "barometer", symbol: "🌡️", label: "Thermal Front" },
  { pairId: "cyclone", symbol: "🌀", label: "Cyclone Eye" },
  { pairId: "snow", symbol: "❄️", label: "Ice Crystal" },
  { pairId: "rainbow", symbol: "🌈", label: "Solar Prism" },
  { pairId: "aurora", symbol: "🌌", label: "Magnetosphere" },
];

function createShuffledDeck(): MemoryCard[] {
  const deck: MemoryCard[] = [];
  let uid = 1;
  for (const pair of MATCH_PAIRS) {
    deck.push({ uid: uid++, ...pair });
    deck.push({ uid: uid++, ...pair });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function ClimateMatchGame({
  bestMoves,
  onWin,
}: {
  bestMoves: number | null;
  onWin: (moves: number) => void;
}) {
  const [deck, setDeck] = useState<MemoryCard[]>(() =>
    MATCH_PAIRS.flatMap((pair, idx) => [
      { uid: idx * 2 + 1, ...pair },
      { uid: idx * 2 + 2, ...pair },
    ])
  );
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setDeck(createShuffledDeck());
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const reset = () => {
    setDeck(createShuffledDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLocked(false);
  };

  const handleFlip = (card: MemoryCard) => {
    if (locked || flipped.includes(card.uid) || matched.includes(card.pairId)) return;
    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [firstUid, secondUid] = nextFlipped;
      const first = deck.find((c) => c.uid === firstUid);
      const second = deck.find((c) => c.uid === secondUid);
      if (first && second && first.pairId === second.pairId) {
        const nextMatched = [...matched, first.pairId];
        setMatched(nextMatched);
        setFlipped([]);
        if (nextMatched.length === MATCH_PAIRS.length) {
          onWin(nextMoves);
        }
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 680);
      }
    }
  };

  const won = matched.length === MATCH_PAIRS.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 font-bold text-sky-200">
            Moves: {moves}
          </span>
          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-bold text-emerald-200">
            Matched: {matched.length}/{MATCH_PAIRS.length}
          </span>
          {bestMoves !== null && (
            <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 font-bold text-amber-200">
              Best: {bestMoves} moves
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.06] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15"
        >
          <RotateCcw size={14} /> New Shuffle
        </button>
      </div>

      {won && (
        <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-3.5 text-sm font-semibold text-emerald-100">
          Atmosphere cleared in {moves} moves! XP awarded to Weather Quest.
        </div>
      )}

      <div className="mx-auto grid max-w-lg grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {deck.map((card) => {
          const isOpen = flipped.includes(card.uid) || matched.includes(card.pairId);
          const isDone = matched.includes(card.pairId);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card)}
              className={`flex aspect-square flex-col items-center justify-center rounded-2xl border p-2 text-center transition ${
                isDone
                  ? "border-emerald-400/50 bg-emerald-500/20 text-white"
                  : isOpen
                  ? "border-sky-400/50 bg-sky-500/20 text-white"
                  : "border-white/15 bg-slate-900/75 text-slate-400 hover:border-sky-400/35 hover:bg-white/[.08]"
              }`}
            >
              {isOpen ? (
                <>
                  <span className="text-2xl sm:text-3xl">{card.symbol}</span>
                  <span className="mt-1 text-[10px] font-semibold leading-tight text-slate-100">
                    {card.label}
                  </span>
                </>
              ) : (
                <Sparkles size={20} className="text-sky-300/60" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Game 3: Live Temp Guessr (Real Open-Meteo Temperatures) ----------
type WorldCity = { name: string; country: string; lat: number; lon: number };

const WORLD_CITIES: WorldCity[] = [
  { name: "Islamabad", country: "Pakistan", lat: 33.6844, lon: 73.0479 },
  { name: "Karachi", country: "Pakistan", lat: 24.8607, lon: 67.0011 },
  { name: "Dubai", country: "UAE", lat: 25.2048, lon: 55.2708 },
  { name: "Riyadh", country: "Saudi Arabia", lat: 24.7136, lon: 46.6753 },
  { name: "London", country: "United Kingdom", lat: 51.5072, lon: -0.1276 },
  { name: "Tokyo", country: "Japan", lat: 35.6762, lon: 139.6503 },
  { name: "New York", country: "USA", lat: 40.7128, lon: -74.006 },
  { name: "Cairo", country: "Egypt", lat: 30.0444, lon: 31.2357 },
  { name: "Sydney", country: "Australia", lat: -33.8688, lon: 151.2093 },
  { name: "Istanbul", country: "Turkey", lat: 41.0082, lon: 28.9784 },
  { name: "Reykjavik", country: "Iceland", lat: 64.1466, lon: -21.9426 },
  { name: "Singapore", country: "Singapore", lat: 1.3521, lon: 103.8198 },
  { name: "Toronto", country: "Canada", lat: 43.6532, lon: -79.3832 },
  { name: "Nairobi", country: "Kenya", lat: -1.2921, lon: 36.8219 },
  { name: "Kuala Lumpur", country: "Malaysia", lat: 3.139, lon: 101.6869 },
  { name: "Oslo", country: "Norway", lat: 59.9139, lon: 10.7522 },
];

type LiveCityReading = WorldCity & { temp: number; code: number };

function LiveTempGuessrGame({
  bestStreak,
  onStreak,
}: {
  bestStreak: number;
  onStreak: (streak: number) => void;
}) {
  const [pair, setPair] = useState<[LiveCityReading, LiveCityReading] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  const loadRound = useCallback(async () => {
    setLoading(true);
    setError(null);
    setPickedIndex(null);
    try {
      const idxA = Math.floor(Math.random() * WORLD_CITIES.length);
      let idxB = Math.floor(Math.random() * WORLD_CITIES.length);
      while (idxB === idxA) {
        idxB = Math.floor(Math.random() * WORLD_CITIES.length);
      }
      const a = WORLD_CITIES[idxA];
      const b = WORLD_CITIES[idxB];
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${a.lat},${b.lat}&longitude=${a.lon},${b.lon}&current=temperature_2m,weather_code&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Live temperature service unavailable.");
      const json = await res.json();
      const list = Array.isArray(json) ? json : [json];
      if (list.length < 2) throw new Error("Could not load two live cities.");
      setPair([
        {
          ...a,
          temp: Math.round(Number(list[0]?.current?.temperature_2m ?? 0) * 10) / 10,
          code: Number(list[0]?.current?.weather_code ?? 0),
        },
        {
          ...b,
          temp: Math.round(Number(list[1]?.current?.temperature_2m ?? 0) * 10) / 10,
          code: Number(list[1]?.current?.weather_code ?? 0),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load live temperatures.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadRound();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [loadRound]);

  const handleGuess = (index: 0 | 1) => {
    if (!pair || pickedIndex !== null) return;
    setPickedIndex(index);
    const chosen = pair[index];
    const other = pair[index === 0 ? 1 : 0];
    const correct = chosen.temp >= other.temp;
    if (correct) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      onStreak(nextStreak);
    } else {
      setStreak(0);
    }
  };

  const correctChoice =
    pair && pickedIndex !== null
      ? pair[pickedIndex].temp >= pair[pickedIndex === 0 ? 1 : 0].temp
      : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-bold text-emerald-200">
            <Flame size={13} /> Live Streak: {streak}
          </span>
          <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 font-bold text-amber-200">
            Best Streak: {bestStreak}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void loadRound()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
        >
          <RefreshCw size={14} /> Next Live Pair
        </button>
      </div>

      <p className="text-xs text-slate-300">
        Powered by real-time Open-Meteo telemetry. Tap the city that is <strong>warmer right now</strong>.
      </p>

      {error && (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-500/15 p-3.5 text-xs text-rose-100">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-44 animate-pulse rounded-2xl border border-white/10 bg-white/[.04]" />
          <div className="h-44 animate-pulse rounded-2xl border border-white/10 bg-white/[.04]" />
        </div>
      ) : (
        pair && (
          <div className="grid gap-3 sm:grid-cols-2">
            {pair.map((city, idx) => {
              const revealed = pickedIndex !== null;
              const isPicked = pickedIndex === idx;
              const isWarmer = city.temp >= pair[idx === 0 ? 1 : 0].temp;
              const meta = describeWeatherCode(city.code);
              return (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => handleGuess(idx as 0 | 1)}
                  disabled={revealed}
                  className={`flex flex-col items-start justify-between rounded-2xl border p-5 text-left transition ${
                    revealed
                      ? isWarmer
                        ? "border-emerald-400/50 bg-emerald-500/15"
                        : isPicked
                        ? "border-rose-400/50 bg-rose-500/15"
                        : "border-white/10 bg-white/[.04]"
                      : "border-white/15 bg-white/[.05] hover:border-sky-400/45 hover:bg-sky-500/10"
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {city.country}
                    </div>
                    <div className="mt-1 text-xl font-bold text-white">{city.name}</div>
                  </div>
                  <div className="mt-5 w-full">
                    {revealed ? (
                      <div className="flex items-end justify-between">
                        <div className="text-3xl font-black text-white">{city.temp}°C</div>
                        <span className="rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[11px] text-slate-200">
                          {meta.emoji} {meta.label}
                        </span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200">
                        <Thermometer size={14} /> Tap if Warmer
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )
      )}

      {correctChoice !== null && (
        <div
          className={`rounded-2xl border p-3.5 text-xs font-semibold ${
            correctChoice
              ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-100"
              : "border-rose-400/35 bg-rose-500/15 text-rose-100"
          }`}
        >
          {correctChoice
            ? "Correct! Real-time temperature matched — XP awarded to Weather Quest."
            : "Close! Real-time temperatures revealed above. Tap Next Live Pair to start a new streak."}
        </div>
      )}
    </div>
  );
}

export default function GamesPage() {
  const [tab, setTab] = useState<GameTab>("storm-catcher");
  const [scores, setScores] = useState<ArcadeScores>(DEFAULT_SCORES);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setScores(loadScores());
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handleStormEnd = useCallback((finalScore: number) => {
    setScores((prev) => {
      const next: ArcadeScores = {
        ...prev,
        stormBest: Math.max(prev.stormBest, finalScore),
        gamesPlayed: prev.gamesPlayed + 1,
      };
      saveScores(next);
      return next;
    });
    if (finalScore >= 20) {
      recordGamificationEvent("quiz_correct", { label: `Storm Catcher (${finalScore} pts)` });
    }
  }, []);

  const handleMatchWin = useCallback((moves: number) => {
    setScores((prev) => {
      const next: ArcadeScores = {
        ...prev,
        matchBestMoves:
          prev.matchBestMoves === null ? moves : Math.min(prev.matchBestMoves, moves),
        gamesPlayed: prev.gamesPlayed + 1,
      };
      saveScores(next);
      return next;
    });
    recordGamificationEvent("quiz_correct", { label: `Climate Match (${moves} moves)` });
  }, []);

  const handleTempStreak = useCallback((streak: number) => {
    setScores((prev) => {
      const next: ArcadeScores = {
        ...prev,
        tempBestStreak: Math.max(prev.tempBestStreak, streak),
        gamesPlayed: prev.gamesPlayed + 1,
      };
      saveScores(next);
      return next;
    });
    recordGamificationEvent("quiz_correct", { label: `Live Temp Guessr (Streak ${streak})` });
  }, []);

  return (
    <AppShell
      title="Weather Games Arcade"
      subtitle="Play touch-friendly atmospheric games powered by live global meteorology and earn Weather Quest XP."
    >
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="ww-premium-card p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <CloudLightning size={15} /> Storm Catcher Record
            </div>
            <div className="mt-1.5 text-2xl font-black text-white">{scores.stormBest} pts</div>
          </div>
          <div className="ww-premium-card p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Brain size={15} /> Climate Match Best
            </div>
            <div className="mt-1.5 text-2xl font-black text-white">
              {scores.matchBestMoves !== null ? `${scores.matchBestMoves} moves` : "Not cleared"}
            </div>
          </div>
          <div className="ww-premium-card p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Award size={15} /> Live Temp Best Streak
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-2xl font-black text-white">{scores.tempBestStreak}</span>
              <Link
                href="/gamification"
                className="inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-400/25"
              >
                <Trophy size={12} /> Weather Quest
              </Link>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "storm-catcher" as const, label: "Storm Catcher", icon: Gamepad2 },
            { id: "climate-match" as const, label: "Climate Match", icon: Brain },
            { id: "temp-guessr" as const, label: "Live Temp Guessr", icon: Thermometer },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                  active
                    ? "border-sky-400/50 bg-sky-500/20 text-white"
                    : "border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/[.08]"
                }`}
              >
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </div>

        <section className="ww-premium-card p-4 sm:p-6">
          {tab === "storm-catcher" && (
            <StormCatcherGame bestScore={scores.stormBest} onGameEnd={handleStormEnd} />
          )}
          {tab === "climate-match" && (
            <ClimateMatchGame bestMoves={scores.matchBestMoves} onWin={handleMatchWin} />
          )}
          {tab === "temp-guessr" && (
            <LiveTempGuessrGame
              bestStreak={scores.tempBestStreak}
              onStreak={handleTempStreak}
            />
          )}
        </section>
      </div>
    </AppShell>
  );
}
