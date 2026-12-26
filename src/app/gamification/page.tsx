"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Brain,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Flame,
  Gift,
  History,
  MapPin,
  Sparkles,
  Target,
  Trophy,
  ArrowUpRight,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  BADGES,
  CHALLENGES,
  GAMIFICATION_EVENT,
  GamificationState,
  LEVEL_TIERS,
  WEATHER_QUIZ_BANK,
  claimChallengeReward,
  getInitialGamificationState,
  getLevelProgress,
  getTodayKey,
  loadGamificationState,
  recordGamificationEvent,
} from "@/lib/gamification";

type QuestTab = "challenges" | "quiz" | "badges" | "leaderboard" | "history";

export default function GamificationPage() {
  const [state, setState] = useState<GamificationState>(getInitialGamificationState);
  const [todayKey, setTodayKey] = useState("");
  const [activeTab, setActiveTab] = useState<QuestTab>("challenges");
  const [notice, setNotice] = useState("");

  // Trivia quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answeredCorrectIds, setAnsweredCorrectIds] = useState<string[]>([]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setState(loadGamificationState());
      setTodayKey(getTodayKey());
    });
    const onUpdate = (event: Event) => {
      const detail = (event as CustomEvent<GamificationState>).detail;
      if (detail) setState(detail);
    };
    window.addEventListener(GAMIFICATION_EVENT, onUpdate);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(GAMIFICATION_EVENT, onUpdate);
    };
  }, []);

  const progress = getLevelProgress(state.xp);
  const checkedInToday = Boolean(todayKey && state.lastCheckInDate === todayKey);
  const unlockedBadgeCount = Object.keys(state.unlockedBadges).length;

  const dailyChallenges = CHALLENGES.filter((c) => c.period === "daily");
  const weeklyChallenges = CHALLENGES.filter((c) => c.period === "weekly");

  const handleDailyCheckIn = () => {
    if (checkedInToday) return;
    const next = recordGamificationEvent("daily_checkin");
    setState(next);
    setNotice(`Daily Check-In recorded! Streak: ${next.streak} day(s) (+20 XP).`);
  };

  const handleClaimChallenge = (challengeId: string, title: string, xp: number) => {
    const next = claimChallengeReward(challengeId);
    setState(next);
    setNotice(`Reward claimed for "${title}" (+${xp} XP)!`);
  };

  const currentQuestion = WEATHER_QUIZ_BANK[quizIndex];

  const handleQuizAnswer = (optionIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIdx);
    if (optionIdx === currentQuestion.correctIndex) {
      if (!answeredCorrectIds.includes(currentQuestion.id)) {
        setAnsweredCorrectIds((prev) => [...prev, currentQuestion.id]);
        const next = recordGamificationEvent("quiz_correct", {
          label: `Weather Trivia: ${currentQuestion.question.slice(0, 46)}…`,
          xpOverride: currentQuestion.xp,
        });
        setState(next);
        setNotice(`Correct! Earned +${currentQuestion.xp} XP.`);
      }
    }
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setQuizIndex((prev) => (prev + 1) % WEATHER_QUIZ_BANK.length);
  };

  return (
    <AppShell
      eyebrow="WEATHER QUEST · GAMIFICATION HUB"
      title="Weather Quest & Achievements"
      subtitle="Earn real XP, keep daily forecast streaks alive, unlock meteorology badges, and conquer weather challenges."
      headerRight={
        <button
          type="button"
          onClick={handleDailyCheckIn}
          disabled={checkedInToday}
          className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
            checkedInToday
              ? "border border-emerald-400/35 bg-emerald-500/15 text-emerald-200 cursor-default"
              : "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 hover:brightness-110"
          }`}
        >
          <CalendarCheck size={15} />
          <span>{checkedInToday ? "Checked In Today ✓" : "Daily Check-In (+20 XP)"}</span>
        </button>
      }
    >
      {notice && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-100">
          <span className="flex items-center gap-2">
            <Sparkles size={15} className="text-emerald-300" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-emerald-200 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Level & Stats Overview Card */}
      <section className="ww-glass-card mb-6 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-2xl border border-amber-300/40 bg-gradient-to-br from-amber-500/25 to-orange-500/10 text-3xl shadow-lg">
              {progress.current.badge}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-amber-300/35 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                  LEVEL {progress.current.level}
                </span>
                <span className="text-xs text-slate-400">
                  {progress.next
                    ? `${progress.xpToNext} XP to Level ${progress.next.level} (${progress.next.title})`
                    : "Maximum Mastery Reached"}
                </span>
              </div>
              <h2 className="mt-1 text-2xl font-bold text-white">{progress.current.title}</h2>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-2.5 w-48 overflow-hidden rounded-full bg-white/10 sm:w-64">
                  <div
                    style={{ width: `${progress.percent}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-sky-400 to-emerald-400 transition-all duration-500"
                  />
                </div>
                <span className="text-xs font-bold tabular-nums text-amber-200">
                  {state.xp} XP ({progress.percent}%)
                </span>
              </div>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-3 sm:w-auto sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/[.04] px-4 py-3 text-center">
              <Flame className="mx-auto text-orange-400" size={18} />
              <div className="mt-1.5 text-xl font-bold text-white">{state.streak}</div>
              <div className="text-[10px] text-slate-400">Day Streak</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[.04] px-4 py-3 text-center">
              <Award className="mx-auto text-amber-300" size={18} />
              <div className="mt-1.5 text-xl font-bold text-white">
                {unlockedBadgeCount}/{BADGES.length}
              </div>
              <div className="text-[10px] text-slate-400">Badges</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[.04] px-4 py-3 text-center">
              <MapPin className="mx-auto text-sky-400" size={18} />
              <div className="mt-1.5 text-xl font-bold text-white">
                {state.citiesExplored.length}
              </div>
              <div className="text-[10px] text-slate-400">Cities Explored</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[.04] px-4 py-3 text-center">
              <Brain className="mx-auto text-emerald-400" size={18} />
              <div className="mt-1.5 text-xl font-bold text-white">
                {state.lifetimeCounters.quizCorrect}
              </div>
              <div className="text-[10px] text-slate-400">Quiz Wins</div>
            </div>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Weather Quest sections">
        {(
          [
            ["challenges", "Daily & Weekly Challenges", Target],
            ["quiz", "Weather Trivia Quiz", Brain],
            ["badges", `Badges (${unlockedBadgeCount}/${BADGES.length})`, Award],
            ["leaderboard", "Rankings & Tiers", Trophy],
            ["history", "Achievement History", History],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
              activeTab === key
                ? "border-amber-300/50 bg-amber-400/20 text-white"
                : "border-white/10 bg-white/[.04] text-slate-300 hover:bg-white/10"
            }`}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: DAILY & WEEKLY CHALLENGES */}
      {activeTab === "challenges" && (
        <div className="space-y-6">
          {[
            { heading: "Daily Challenges", sub: "Resets every calendar day", list: dailyChallenges, counters: state.dailyCounters },
            { heading: "Weekly Challenges", sub: "Resets every ISO week", list: weeklyChallenges, counters: state.weeklyCounters },
          ].map((section) => (
            <section key={section.heading}>
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="text-lg font-bold text-white">{section.heading}</h3>
                <span className="text-xs text-slate-400">{section.sub}</span>
              </div>
              <div className="grid gap-3.5 md:grid-cols-2">
                {section.list.map((challenge) => {
                  const currentVal = section.counters[challenge.metricKey];
                  const pct = Math.min(100, Math.round((currentVal / challenge.target) * 100));
                  const completed = currentVal >= challenge.target;
                  const claimed = state.claimedChallengeIds.includes(challenge.id);

                  return (
                    <article key={challenge.id} className="ww-glass-card p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="text-2xl">{challenge.icon}</span>
                          <div>
                            <h4 className="font-bold text-white">{challenge.title}</h4>
                            <p className="mt-0.5 text-xs text-slate-400">{challenge.description}</p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-lg border border-amber-300/30 bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                          +{challenge.xpReward} XP
                        </span>
                      </div>

                      <div className="mt-4">
                        <div className="mb-1.5 flex justify-between text-[11px] text-slate-400">
                          <span>
                            Progress: {Math.min(currentVal, challenge.target)} / {challenge.target}
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full transition-all duration-300 ${
                              completed ? "bg-emerald-400" : "bg-sky-400"
                            }`}
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        {claimed ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                            <CheckCircle2 size={15} /> Reward Claimed
                          </span>
                        ) : completed ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleClaimChallenge(
                                challenge.id,
                                challenge.title,
                                challenge.xpReward
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                          >
                            <Gift size={14} /> Claim +{challenge.xpReward} XP
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            Complete in app to unlock reward
                          </span>
                        )}

                        {challenge.metricKey === "citiesSearched" && (
                          <Link href="/weather" className="text-xs font-semibold text-sky-300 hover:underline">
                            Open Weather Studio ↗
                          </Link>
                        )}
                        {challenge.metricKey === "comparisons" && (
                          <Link href="/compare" className="text-xs font-semibold text-sky-300 hover:underline">
                            Open City Compare ↗
                          </Link>
                        )}
                        {challenge.metricKey === "assistantQuestions" && (
                          <Link href="/assistant" className="text-xs font-semibold text-sky-300 hover:underline">
                            Ask Assistant ↗
                          </Link>
                        )}
                        {challenge.metricKey === "quizCorrect" && (
                          <button
                            type="button"
                            onClick={() => setActiveTab("quiz")}
                            className="text-xs font-semibold text-amber-300 hover:underline"
                          >
                            Play Trivia ↗
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 2: WEATHER TRIVIA QUIZ */}
      {activeTab === "quiz" && (
        <section className="ww-glass-card mx-auto max-w-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-200">
              Question {quizIndex + 1} of {WEATHER_QUIZ_BANK.length}
            </span>
            <span className="text-xs font-semibold text-amber-200">
              +{currentQuestion.xp} XP per correct answer
            </span>
          </div>

          <h3 className="mt-5 text-xl font-bold leading-snug text-white">
            {currentQuestion.question}
          </h3>

          <div className="mt-5 space-y-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === currentQuestion.correctIndex;
              let styleClass = "border-white/10 bg-white/[.04] text-slate-200 hover:bg-white/10";
              if (selectedOption !== null) {
                if (isCorrect) {
                  styleClass = "border-emerald-400/60 bg-emerald-500/20 text-emerald-100";
                } else if (isSelected) {
                  styleClass = "border-red-400/60 bg-red-500/20 text-red-100";
                } else {
                  styleClass = "border-white/5 bg-white/[.02] text-slate-400 opacity-70";
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => handleQuizAnswer(idx)}
                  className={`block w-full rounded-xl border px-4 py-3.5 text-left text-sm font-medium transition ${styleClass}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className="mt-5 rounded-xl border border-sky-400/25 bg-sky-500/10 p-4 text-xs leading-6 text-sky-100">
              <strong className="block text-sm text-white">
                {selectedOption === currentQuestion.correctIndex
                  ? "Spot on! Correct answer."
                  : "Good try — here's the meteorology insight:"}
              </strong>
              <p className="mt-1">{currentQuestion.explanation}</p>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Lifetime correct answers: <strong className="text-white">{state.lifetimeCounters.quizCorrect}</strong>
            </span>
            <button
              type="button"
              onClick={handleNextQuestion}
              className="primary-btn inline-flex items-center gap-1.5 text-xs"
            >
              Next Question <ArrowUpRight size={15} />
            </button>
          </div>
        </section>
      )}

      {/* TAB 3: ACHIEVEMENT BADGES */}
      {activeTab === "badges" && (
        <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {BADGES.map((badge) => {
            const unlockedAt = state.unlockedBadges[badge.id];
            const isUnlocked = Boolean(unlockedAt);
            return (
              <article
                key={badge.id}
                className={`rounded-2xl border p-5 transition ${
                  isUnlocked
                    ? "border-amber-300/45 bg-gradient-to-br from-amber-500/15 via-slate-900/90 to-slate-950/90 shadow-lg"
                    : "border-white/10 bg-white/[.03] opacity-80"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={`text-3xl ${isUnlocked ? "" : "grayscale opacity-50"}`}>
                    {badge.icon}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isUnlocked
                        ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/35"
                        : "bg-white/10 text-slate-400"
                    }`}
                  >
                    {isUnlocked ? "Unlocked" : `+${badge.xpReward} XP`}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-white">{badge.title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-400">{badge.description}</p>
                <div className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                  {isUnlocked ? (
                    <span className="text-amber-200">
                      Earned {new Date(unlockedAt).toLocaleDateString()}
                    </span>
                  ) : (
                    <span>Goal: {badge.requirementText}</span>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* TAB 4: LEADERBOARD & MASTERY TIERS */}
      {activeTab === "leaderboard" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="ww-glass-card p-5 sm:p-6">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <Trophy size={18} className="text-amber-300" />
              WeatherWise Mastery Ladder
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Your live persisted rank across all 7 WeatherWise explorer mastery tiers (no simulated fake users).
            </p>
            <div className="mt-4 space-y-2.5">
              {[...LEVEL_TIERS].reverse().map((tier) => {
                const isCurrent = tier.level === progress.current.level;
                const reached = state.xp >= tier.minXp;
                return (
                  <div
                    key={tier.level}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs ${
                      isCurrent
                        ? "border-amber-300/55 bg-amber-400/15 text-white"
                        : reached
                        ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-100"
                        : "border-white/10 bg-white/[.03] text-slate-400"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{tier.badge}</span>
                      <div>
                        <div className="font-bold">
                          Level {tier.level} · {tier.title}
                        </div>
                        <div className="text-[10px] opacity-80">
                          {isCurrent
                            ? "Your Current Rank"
                            : reached
                            ? "Tier Completed"
                            : `Requires ${tier.minXp} XP`}
                        </div>
                      </div>
                    </div>
                    <span className="font-bold tabular-nums">{tier.minXp} XP</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="ww-glass-card p-5 sm:p-6">
            <h3 className="text-base font-bold text-white">Your Personal Explorer Scorecard</h3>
            <p className="mt-1 text-xs text-slate-400">
              All metrics are recorded from your genuine interactions on this device.
            </p>
            <div className="mt-4 space-y-3 text-xs">
              {[
                ["Total XP Earned", `${state.xp} XP`],
                ["Current Streak", `${state.streak} day(s)`],
                ["Longest Streak", `${state.longestStreak} day(s)`],
                ["Cities Explored", `${state.citiesExplored.length}`],
                ["City Comparisons Completed", `${state.lifetimeCounters.comparisons}`],
                ["Weather Assistant Sessions", `${state.lifetimeCounters.assistantQuestions}`],
                ["Trivia Questions Mastered", `${state.lifetimeCounters.quizCorrect}`],
                ["Live Rain / UV / Wind Spotted", `${state.lifetimeCounters.rainSpotted} / ${state.lifetimeCounters.highUvSpotted} / ${state.lifetimeCounters.windSpotted}`],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-center justify-between border-b border-white/[.07] pb-2.5"
                >
                  <span className="text-slate-400">{label}</span>
                  <strong className="text-white">{val}</strong>
                </div>
              ))}
            </div>

            {state.citiesExplored.length > 0 && (
              <div className="mt-5">
                <div className="mb-2 text-xs font-semibold text-slate-300">Explored Cities</div>
                <div className="flex flex-wrap gap-1.5">
                  {state.citiesExplored.map((c) => (
                    <span
                      key={c}
                      className="rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 text-[11px] text-sky-200"
                    >
                      📍 {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: PERSONAL ACHIEVEMENT HISTORY */}
      {activeTab === "history" && (
        <section className="ww-glass-card p-5 sm:p-6">
          <h3 className="text-base font-bold text-white">Personal Achievement &amp; XP History</h3>
          <p className="mt-1 text-xs text-slate-400">
            Recent XP awards, streak check-ins, completed challenges, and unlocked badges.
          </p>
          {state.history.length === 0 ? (
            <div className="mt-5 rounded-xl border border-white/10 bg-white/[.03] p-6 text-center text-sm text-slate-400">
              No XP events recorded yet. Click <strong>Daily Check-In</strong> above, answer a Trivia question, or explore a city in Weather Studio to begin your history log!
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-white/[.07]">
              {state.history.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-white">{entry.title}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Clock size={11} />
                      <span>{new Date(entry.timestamp).toLocaleString()}</span>
                      <span>·</span>
                      <span className="capitalize">{entry.category}</span>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-300">
                    +{entry.xp} XP
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </AppShell>
  );
}
