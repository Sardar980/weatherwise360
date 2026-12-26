"use client";

import dynamic from "next/dynamic";
import { Map } from "lucide-react";
import AppShell from "@/components/AppShell";

const WeatherMap = dynamic(() => import("@/components/maps/WeatherMap"), {
  ssr: false,
  loading: () => (
    <div className="ww-glass-card flex h-[400px] items-center justify-center text-sm text-slate-400">
      Loading interactive map...
    </div>
  ),
});

export default function MapsPage() {
  return (
    <AppShell
      eyebrow="WEATHER INTELLIGENCE · INTERACTIVE MAPS"
      title="Weather Maps"
      subtitle="Search any city, use GPS, or click any coordinate worldwide to inspect live atmospheric conditions."
    >
      <WeatherMap />
      <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-400/15 bg-blue-400/[.06] p-4 text-xs leading-5 text-slate-300">
        <Map size={18} className="mt-0.5 shrink-0 text-blue-300" />
        <p>
          Interactive OpenStreetMap navigation with live Open-Meteo coordinate weather and multi-provider reverse geocoding. Temperature, cloud, wind, and precipitation tile overlays activate automatically when an OpenWeather API key is configured.
        </p>
      </div>
    </AppShell>
  );
}
