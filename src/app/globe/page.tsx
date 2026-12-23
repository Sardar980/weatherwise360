"use client";

import dynamic from "next/dynamic";
import { LoaderCircle } from "lucide-react";

const GlobeWeather = dynamic(() => import("@/components/GlobeWeather"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen items-center justify-center bg-[#070d19] text-cyan-300">
      <LoaderCircle className="mr-3 animate-spin" /> Loading 3D Earth...
    </div>
  ),
});

export default function GlobePage() {
  return <GlobeWeather />;
}
