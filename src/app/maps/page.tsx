"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Cloud, Map } from "lucide-react";

const WeatherMap = dynamic(() => import("@/components/maps/WeatherMap"), {
  ssr: false,
  loading: () => (
    <div className="panel flex h-[400px] items-center justify-center text-sm text-slate-400">
      Loading interactive map...
    </div>
  )
});

export default function MapsPage() {
  return (
    <main className="weather-shell min-h-screen px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-[1400px]">
        <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400 no-underline hover:text-white">
          <ArrowLeft size={16}/> Back to dashboard
        </Link>
        <header className="mb-7">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[2px] text-blue-300">
            <Cloud size={16}/> Weather intelligence
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Weather Maps</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Explore locations around the world. Search a city or select any point on the map to retrieve its current weather conditions.
          </p>
        </header>
        <WeatherMap/>
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-400/10 bg-blue-400/[.05] p-4 text-xs leading-5 text-slate-400">
          <Map size={18} className="mt-0.5 shrink-0 text-blue-300"/>
          <p>This version provides interactive map navigation and live weather at selected coordinates. Live radar, satellite imagery and weather overlay layers will be added through dedicated data providers in a later phase.</p>
        </div>
      </div>
    </main>
  );
}
