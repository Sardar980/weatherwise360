"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bot,
  CalendarDays,
  Clock3,
  CloudSun,
  Gamepad2,
  Globe2,
  LayoutDashboard,
  Map,
  Moon,
  MoonStar,
  Palette,
  Plane,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  Sunrise,
  Trophy,
  Users,
  Wind,
  X,
} from "lucide-react";
import {
  GAMIFICATION_EVENT,
  GamificationState,
  getLevelProgress,
  loadGamificationState,
} from "@/lib/gamification";
import InstallAppBanner from "@/components/InstallAppBanner";

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  accent?: "amber" | "sky" | "emerald";
  showLevelPill?: boolean;
};

type NavGroup = {
  heading: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    heading: "CORE WEATHER",
    items: [
      { label: "Overview", href: "/", icon: LayoutDashboard },
      { label: "Weather Studio", href: "/weather", icon: CloudSun, accent: "sky" },
      { label: "Forecast Pro", href: "/forecast", icon: CalendarDays },
      { label: "Weather Maps", href: "/maps", icon: Map },
      { label: "3D Earth Explorer", href: "/globe", icon: Globe2, accent: "sky" },
    ],
  },
  {
    heading: "INTELLIGENCE",
    items: [
      { label: "City Compare", href: "/compare", icon: Scale },
      { label: "Air Quality", href: "/air-quality", icon: Wind },
      { label: "Astronomy", href: "/astronomy", icon: Sunrise },
      { label: "Climate History", href: "/history", icon: Activity },
      { label: "World Clock", href: "/world-clock", icon: Clock3 },
      { label: "Travel Planner", href: "/travel-planner", icon: Plane },
    ],
  },
  {
    heading: "QUEST & GAMING",
    items: [
      { label: "Weather Games", href: "/games", icon: Gamepad2, accent: "sky" },
      { label: "Weather Quest", href: "/gamification", icon: Trophy, accent: "amber", showLevelPill: true },
      { label: "Weather Assistant", href: "/assistant", icon: Bot, accent: "emerald" },
      { label: "Community", href: "/community", icon: Users },
    ],
  },
  {
    heading: "ISLAMIC LIFE",
    items: [
      { label: "Islamic Center", href: "/islamic", icon: MoonStar, accent: "amber" },
      { label: "Prayer & Hijri", href: "/prayer-calendar", icon: Moon, accent: "amber" },
    ],
  },
];

type AppSidebarProps = {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  isOwner?: boolean;
};

export default function AppSidebar({
  mobileOpen,
  onCloseMobile,
  isOwner = false,
}: AppSidebarProps) {
  const pathname = usePathname() || "/";
  const [levelInfo, setLevelInfo] = useState<{ level: number; xp: number } | null>(null);

  useEffect(() => {
    const sync = (state?: GamificationState) => {
      const current = state || loadGamificationState();
      const prog = getLevelProgress(current.xp);
      setLevelInfo({ level: prog.current.level, xp: current.xp });
    };
    const raf = window.requestAnimationFrame(() => sync());
    const onUpdate = (event: Event) => {
      sync((event as CustomEvent<GamificationState>).detail);
    };
    window.addEventListener(GAMIFICATION_EVENT, onUpdate);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(GAMIFICATION_EVENT, onUpdate);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseMobile();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const sidebarBody = (
    <>
      <div className="mb-6 flex items-center justify-between gap-2">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="flex min-w-0 items-center gap-3 no-underline"
        >
          <div className="ww-brand-icon">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/weatherwise360-logo.svg" alt="WeatherWise 360 logo" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight text-white">
              WeatherWise <span className="text-blue-400">360</span>
            </div>
            <div className="text-[9px] tracking-[2px] text-slate-400">
              GLOBAL WEATHER INTELLIGENCE
            </div>
            <div className="mt-0.5 text-[10px] font-semibold tracking-wide text-amber-300">
              Created by Sardar Mobeen
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[.06] text-slate-200 hover:bg-white/15 lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      <div className="space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading}>
            <div className="mb-2 px-3 text-[10px] font-bold tracking-[2px] text-slate-500">
              {group.heading}
            </div>
            <nav className="flex flex-col gap-0.5" aria-label={group.heading}>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                const accentClass =
                  item.accent === "amber"
                    ? "text-amber-200"
                    : item.accent === "emerald"
                    ? "text-emerald-200"
                    : item.accent === "sky"
                    ? "text-sky-200"
                    : "";

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    aria-current={active ? "page" : undefined}
                    className={`nav-link group relative justify-between text-[13px] ${
                      active ? "active" : accentClass
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        size={17}
                        className={`shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                          active ? "text-sky-300" : ""
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.showLevelPill && levelInfo && (
                      <span className="shrink-0 rounded-full border border-amber-300/35 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                        Lv.{levelInfo.level}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}

        <div>
          <div className="mb-2 px-3 text-[10px] font-bold tracking-[2px] text-slate-500">
            PREFERENCES
          </div>
          <nav className="flex flex-col gap-0.5" aria-label="Preferences">
            <Link
              href="/wallpapers"
              onClick={onCloseMobile}
              aria-current={isActive("/wallpapers") ? "page" : undefined}
              className={`nav-link text-[13px] ${isActive("/wallpapers") ? "active" : ""}`}
            >
              <Palette size={17} /> Wallpapers Library
            </Link>
            <Link
              href="/settings"
              onClick={onCloseMobile}
              aria-current={isActive("/settings") ? "page" : undefined}
              className={`nav-link text-[13px] ${isActive("/settings") ? "active" : ""}`}
            >
              <Settings size={17} /> Settings
            </Link>
            {isOwner && (
              <Link
                href="/admin"
                onClick={onCloseMobile}
                aria-current={isActive("/admin") ? "page" : undefined}
                className={`nav-link text-[13px] text-amber-300 ${
                  isActive("/admin") ? "active" : ""
                }`}
              >
                <ShieldCheck size={17} /> Owner Admin Control
              </Link>
            )}
          </nav>
        </div>
      </div>

      <div className="mt-auto pt-6">
        <InstallAppBanner variant="sidebar" />
        <div className="rounded-2xl border border-blue-400/15 bg-gradient-to-br from-blue-500/10 to-indigo-500/5 p-3.5">
          <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-blue-200">
            <Sparkles size={15} /> Weather Intelligence
          </div>
          <p className="text-[11px] leading-5 text-slate-400">
            Live global forecasts, air quality, prayer timings &amp; atmospheric quests.
          </p>
          <div className="mt-2.5 text-[9px] font-semibold tracking-wider text-slate-500">
            CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS
          </div>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Persistent desktop sidebar (>= lg) */}
      <aside
        aria-label="Primary navigation"
        className="ww-sidebar flex-col border-r border-white/[.08] bg-[#071122]/96 p-4"
      >
        {sidebarBody}
      </aside>

      {/* Portal mobile sidebar drawer (< lg) above all overlays & wallpapers */}
      {mobileOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={onCloseMobile}
              style={{ zIndex: 9000 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs lg:hidden"
            />
            <aside
              id="ww-mobile-sidebar"
              aria-label="Mobile navigation"
              style={{ zIndex: 9100 }}
              className="ww-sidebar ww-sidebar-open flex-col border-r border-white/[.12] bg-[#071122]/98 p-4 lg:hidden"
            >
              {sidebarBody}
            </aside>
          </>,
          document.body
        )}
    </>
  );
}
