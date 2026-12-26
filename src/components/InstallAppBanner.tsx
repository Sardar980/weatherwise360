"use client";

import { Download, ExternalLink, ShieldCheck, Smartphone } from "lucide-react";
import { APP_RELEASE } from "@/lib/release";

type InstallAppBannerProps = {
  variant?: "sidebar" | "banner";
};

export default function InstallAppBanner({ variant = "banner" }: InstallAppBannerProps) {
  if (variant === "sidebar") {
    return (
      <div
        data-testid="sidebar-apk-download"
        className="mb-3 rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-500/15 via-sky-500/10 to-slate-950/60 p-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-200">
            <Smartphone size={15} className="shrink-0 text-emerald-300" />
            <span>Android App</span>
          </div>
          <span className="rounded-full border border-emerald-300/35 bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-100">
            v{APP_RELEASE.version}
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-4 text-slate-300">
          Signed APK · <strong className="text-white">{APP_RELEASE.sizeMb}</strong>
        </p>
        <a
          href={APP_RELEASE.downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          download={APP_RELEASE.filename}
          className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300/50 bg-emerald-500/25 px-3 py-2 text-xs font-bold text-white no-underline transition hover:bg-emerald-500/35"
        >
          <Download size={14} />
          <span>Download Android APK</span>
        </a>
      </div>
    );
  }

  return (
    <section
      aria-label="Download WeatherWise 360 Android App"
      data-testid="home-apk-download"
      className="panel mb-6 overflow-hidden border-emerald-400/30 bg-gradient-to-br from-emerald-950/45 via-[#0b182c]/95 to-[#091223]/95 p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[1.6px] text-emerald-200">
              <Smartphone size={12} />
              Install App · Android APK
            </span>
            <span className="rounded-full border border-amber-300/35 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-100">
              v{APP_RELEASE.version} (Build {APP_RELEASE.versionCode})
            </span>
            <span className="rounded-full border border-white/15 bg-white/[.06] px-2.5 py-0.5 text-[10px] font-semibold tabular-nums text-slate-200">
              {APP_RELEASE.sizeMb}
            </span>
          </div>

          <h2 className="mt-2.5 text-lg font-bold text-white sm:text-xl">
            Download WEATHERWISE 360 for Android
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-300 sm:text-sm">
            Install the official signed Android APK with GPS weather, 3D Earth &amp; Pakistan Map,
            Quran reader, 12 verified Adhan tracks, and Qibla compass.
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5 text-emerald-200/90">
              <ShieldCheck size={13} className="shrink-0" />
              Signed Release · <code className="text-slate-200">{APP_RELEASE.packageId}</code>
            </span>
            <span className="truncate font-mono text-[10px] text-slate-400">
              SHA-256: {APP_RELEASE.sha256.slice(0, 16)}…
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
          <a
            href={APP_RELEASE.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={APP_RELEASE.filename}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-300/60 bg-emerald-500/25 px-5 py-2.5 text-xs font-bold text-white no-underline shadow-lg shadow-emerald-950/40 transition hover:bg-emerald-500/35 sm:text-sm"
          >
            <Download size={16} />
            <span>Download APK (v{APP_RELEASE.version} · {APP_RELEASE.sizeMb})</span>
          </a>
          <a
            href={APP_RELEASE.githubReleaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[.05] px-4 py-2.5 text-xs font-semibold text-slate-200 no-underline transition hover:bg-white/10"
          >
            <span>Release Notes</span>
            <ExternalLink size={13} />
          </a>
        </div>
      </div>
    </section>
  );
}
