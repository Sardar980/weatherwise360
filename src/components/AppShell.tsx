"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Moon, Sun, ArrowLeft } from "lucide-react";
import AppSidebar from "@/components/AppSidebar";

type AppShellProps = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  children: React.ReactNode;
  headerRight?: React.ReactNode;
  supportLightTheme?: boolean;
};

export default function AppShell({
  title,
  subtitle,
  eyebrow,
  children,
  headerRight,
  supportLightTheme = true,
}: AppShellProps) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const stored = localStorage.getItem("ww360-theme");
        if (stored === "light" || stored === "dark") {
          setTheme(stored);
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem("ww360-theme", next);
    } catch {
      // Ignore storage errors
    }
  };

  const isLight = supportLightTheme && theme === "light";

  return (
    <main
      data-theme={isLight ? "light" : "dark"}
      className={`weather-shell min-h-screen transition-colors duration-300 ${
        isLight ? "ww-surface-light" : ""
      }`}
    >
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <AppSidebar mobileOpen={mobileMenu} onCloseMobile={() => setMobileMenu(false)} />

        <section className="content px-3.5 py-4 sm:px-6 lg:px-9">
          <header className="mb-6 flex flex-col gap-3 border-b border-white/[.08] pb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenu((prev) => !prev)}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[.06] text-slate-200 hover:bg-white/15 lg:hidden"
                  aria-label={mobileMenu ? "Close navigation menu" : "Open navigation menu"}
                  aria-expanded={mobileMenu}
                  aria-controls="ww-mobile-sidebar"
                >
                  <Menu size={20} />
                </button>
                <div className="min-w-0">
                  {eyebrow && (
                    <div className="text-[10px] font-bold uppercase tracking-[2.4px] text-sky-400">
                      {eyebrow}
                    </div>
                  )}
                  <h1 className="truncate text-xl font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">{subtitle}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {headerRight}
                {supportLightTheme && (
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={`Switch to ${isLight ? "dark" : "light"} theme`}
                    title={`Switch to ${isLight ? "dark" : "light"} theme`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.06] px-3 text-xs font-semibold text-slate-200 hover:bg-white/15"
                  >
                    {isLight ? <Moon size={15} /> : <Sun size={15} />}
                    <span className="hidden sm:inline">{isLight ? "Dark" : "Light"}</span>
                  </button>
                )}
                <Link
                  href="/"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.05] px-3 text-xs font-semibold text-slate-200 no-underline hover:bg-white/15"
                >
                  <ArrowLeft size={14} />
                  <span>Overview</span>
                </Link>
              </div>
            </div>
          </header>

          {children}

          <footer className="mt-10 border-t border-white/[.08] py-6 text-center text-xs text-slate-500">
            WeatherWise 360 · Global Weather Intelligence · Created by Sardar Mobeen · Data by Open-Meteo
          </footer>
        </section>
      </div>
    </main>
  );
}
