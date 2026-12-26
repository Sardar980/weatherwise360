# WeatherWise 360 — Project Architecture (Version 3.0)

**Brand:** WEATHERWISE 360  
**Creator:** CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS  
**Production URL:** https://weatherwise360.vercel.app  
**Android Package ID:** `com.sardarmobeen.weatherwise360`

## Technology Stack
- **Web Framework:** Next.js `16.5.3` (App Router, Turbopack, Cache Components) + React `19.3.1` + TypeScript `5`
- **Styling:** Tailwind CSS `4.3.3` + custom glass/atmospheric theme system (`src/app/globals.css`)
- **3D & Mapping:** `react-globe.gl` (`2.38.0`), `three` (`0.188.0`), `leaflet` (`1.9.4`), `react-leaflet` (`5.0.0`)
- **Charts & Icons:** `recharts` (`3.11.3`), `lucide-react` (`1.95.0`)
- **Auth & Database:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`) with Next.js auth proxy (`src/proxy.ts`)
- **Native Mobile:** Capacitor `7.6.11` (`@capacitor/core`, `@capacitor/android`) targeting Android SDK `35` (`minSdk: 23`)

## Directory Layout
- `src/app/` — App Router pages (`/` Home Dashboard, `/weather`, `/forecast`, `/globe`, `/globe/explore`, `/maps`, `/compare`, `/air-quality`, `/astronomy`, `/history`, `/world-clock`, `/travel-planner`, `/islamic`, `/prayer-calendar`, `/assistant`, `/api/assistant`, `/gamification`, `/games`, `/wallpapers`, `/community`, `/settings`, `/login`, `/reset-password`, `/admin`)
- `src/components/` — Shared UI modules (`AppSidebar.tsx`, `AppShell.tsx`, `CitySearch.tsx`, `NotificationOverlay.tsx`, `PrayerTimesWidget.tsx`, `HomeQuickIntelligenceStrip.tsx`, `CinematicIntroModal.tsx`, `GlobeWeather.tsx`, `WorldDetail3D.tsx`, `WallpaperManager.tsx`)
- `src/lib/` — Domain logic & verified datasets (`location.ts`, `weather.ts`, `geography.ts`, `islamic.ts`, `prayer.ts`, `gamification.ts`, `wallpapers.ts`, `supabase/`)
- `public/` — Static assets (`weatherwise360-logo.svg`, `brand/`, `icons/`, `manifest.json`, `favicon.ico`, `offline.html`, `audio/`)
- `assets/` — High-res source artwork for Capacitor icon and splash generation
- `android/` — Native Android Capacitor project (signing keys excluded via `.gitignore`)
- `docs/` — Engineering, attribution, geography, audio, Android release, and QA documentation

## Stacking & Portal Architecture
`.weather-shell` establishes `isolation: isolate; z-index: 1`. All floating overlays portal directly to `document.body` so wallpapers and cards never clip or occlude controls:
- `0` — Ambient wallpaper layer
- `1200` — Floating wallpaper control button
- `9000 / 9100` — Mobile sidebar backdrop & drawer
- `9500` — City Search autocomplete portal
- `9590 / 9600` — Notification overlay portal
- `9700` — Full-Screen Qibla Compass portal
- `9800` — Optional 15-second Cinematic Intro modal
