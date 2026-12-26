# WeatherWise 360 — Complete Feature Inventory (Version 3.0)

## 1. Home Dashboard (`/`)
- Preserves original WeatherWise 360 layout, hero branding, live clock/location/weather strip, launch grid, Saved Places, Daily Wisdom, Prayer Times & Adhan, Current Weather hero, Hourly chart, Weather Conditions, and 7-Day Forecast.
- **New in v3.0:** Compact Qibla Compass + Weather Assistant quick-ask strip (`HomeQuickIntelligenceStrip`), persisted "Customize Widgets" toggle bar, and optional skippable 15-second Cinematic Intro modal (`Watch 3.0 Intro`).

## 2. 3D World Geography & Natural Wonders Explorer (`/globe` & `/globe/explore`)
- Interactive `react-globe.gl` satellite Earth with NASA topology bump shading and Natural Earth country borders.
- Dedicated directories & 3D pins for **Northern Pakistan** (K2, Nanga Parbat, Broad Peak, Gasherbrum I & II, Rakaposhi, Tirich Mir, Hunza/Passu, Attabad & Saif-ul-Malook lakes, Tarbela/Mangla/Diamer-Bhasha/Warsak/Mohmand/Kalabagh dams, Indus River, Manthokha Waterfall), **Global Mountains**, **Islands**, **Oceans & Seas**, **Lakes**, **Dams & Reservoirs** (with explicit `Operational` / `Under Construction` / `Proposed` status filters), **Rivers**, and **Waterfalls**.
- Real 3D mountain range and river course paths (`pathsData`), smooth camera fly-to, Country Geographic Profiles, and live Open-Meteo weather at every selected landmark.

## 3. Complete Islamic Center (`/islamic` & `/prayer-calendar`)
- **Quran Reader:** Full 114 Surahs and 30 Juz, Uthmani Arabic, Sahih International English, Fateh Muhammad Jalandhry Urdu, 5 authentic reciters, Ayah search, playback speed (`0.75x–1.5x`), Repeat Ayah, and Continue Reading bookmarking.
- **Verified Adhan Library:** 12 Public Domain Mark 1.0 / CC0 1.0 recordings with Previous/Next arrows, Muezzin dropdown, Preview/Play/Pause, and separate saved selections for **Fajr Adhan** and **Regular Prayers Adhan** synced with `PrayerTimesWidget`.
- **Qibla Compass:** Compact Home widget + Full-Screen Qibla Compass with great-circle bearing, distance to Kaaba, live magnetometer support, figure-8 calibration tips, and manual location fallback.
- **Tasbeeh, Duas, Ramadan, Mosques & Prayer Tracker:** 6 Dhikr presets, 10 authentic Duas/Morning & Evening Azkar with citations, daily 5-prayer completion tracker, live Sehri/Iftar schedule, and live OpenStreetMap Overpass Nearby Mosque Finder.

## 4. Weather Assistant (`/assistant` & `/api/assistant`)
- Grounded in live Open-Meteo telemetry for the active city.
- Supports natural-language clothing, rain, safety, outdoor, UV/AQI, 7-day forecast, and **live multi-city comparison** (`Compare Islamabad and London`).
- Transparently uses `GEMINI_API_KEY` or `OPENAI_API_KEY` when configured on the server; otherwise operates cleanly and transparently as `WeatherWise Deterministic Weather Engine`.

## 5. Weather Intelligence, Games & Wallpapers
- **Weather Studio** (`/weather`), **Forecast Pro** (`/forecast`), **City Compare** (`/compare`), **Interactive Maps** (`/maps`), **Air Quality** (`/air-quality`), **Astronomy** (`/astronomy`), **Climate History** (`/history`), **World Clock** (`/world-clock`), **Travel Planner** (`/travel-planner`).
- **Weather Quest** (`/gamification`) & **Weather Games Arcade** (`/games`: Storm Catcher, Climate Match, Live Temp Guessr).
- **Premium Wallpapers Library** (`/wallpapers`): 35 high-resolution photographic scenes across 12 categories including Northern Pakistan, live weather sync, rotation, and custom uploads.
