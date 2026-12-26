# WeatherWise 360 — External API Sources

All live telemetry, prayer timings, Quran text, geocoding, and mapping rely on real external APIs — never fabricated placeholder responses.

| Domain | Provider / Endpoint | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| Current, Hourly & 16-Day Weather | `https://api.open-meteo.com/v1/forecast` | None (Open) | Live temperatures, wind, pressure, UV, rain, forecasts |
| Air Quality (US AQI, PM2.5, PM10) | `https://air-quality-api.open-meteo.com/v1/air-quality` | None (Open) | Live air quality metrics & health advisories |
| City Search Geocoding | `https://geocoding-api.open-meteo.com/v1/search` | None (Open) | Global city autocomplete and multi-city comparison |
| Reverse Geocoding (Primary + Fallbacks) | BigDataCloud → OpenStreetMap Nominatim → Komoot Photon | None (Open) | Accurate GPS coordinate → City/Region/Country resolution |
| Country Borders GeoJSON | Natural Earth `ne_110m_admin_0_countries.geojson` / `ne_10m_admin_1_states_provinces.geojson` | None (Public Domain) | 3D Globe country polygons and administrative boundaries |
| Prayer Times & Hijri Calendar | `https://api.aladhan.com/v1/timings/` | None (Open) | Accurate coordinate & calculation-method prayer schedules |
| Quran Text, Translations & Recitations | `https://api.alquran.cloud/v1/` & `https://cdn.islamic.network/quran/audio/` | None (Open) | 114 Surahs, 30 Juz, Uthmani Arabic, Sahih EN, Jalandhry UR, 5 reciters |
| Nearby Mosques | OpenStreetMap Overpass API (`https://overpass-api.de/api/interpreter`) | None (ODbL) | Live nearby `amenity=place_of_worship` + `religion=muslim` lookup |
| Auth & User Profiles | Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) | Configured in Vercel | Email/password & Google OAuth authentication |
| Optional AI Assistant LLM | Google Gemini (`GEMINI_API_KEY`) or OpenAI (`OPENAI_API_KEY`) | Optional Server Env | Enhances `/api/assistant` when configured; falls back honestly to deterministic engine |
