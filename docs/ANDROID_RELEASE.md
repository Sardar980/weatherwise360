# WeatherWise 360 — Android Release Documentation (Version 3.0.0)

## Package & Signing Metadata
- **App Name:** `WEATHERWISE 360`
- **Package ID:** `com.sardarmobeen.weatherwise360`
- **Version Name:** `3.0.0`
- **Version Code:** `3`
- **Minimum SDK:** Android 6.0 (`minSdk: 23`)
- **Target / Compile SDK:** Android 15 (`targetSdk: 35`, `compileSdk: 35`)
- **Exact APK Size:** `15.69 MB` (`16,453,527` bytes) — 100% genuine application resources, Capacitor runtime, 74 branded launcher/adaptive/splash drawables, offline fallback HTML, and 6 core verified Public Domain / CC0 offline Adhan audio tracks (zero artificial padding).
- **SHA-256 Checksum:** `f17489fbaf3a0702ac0b7f91fd160f8bae4a8820d463d2275067954ac39daa35`

## Signing Continuity & Verification
- Built with the preserved RSA 2048-bit release keystore stored securely outside the repository (`/home/antigravity/.android-keys/weatherwise360-release.jks`, excluded from Git via `.gitignore`).
- **Certificate DN:** `CN=WeatherWise 360, OU=Mobeen Digital Solutions, O=Sardar Mobeen, L=Islamabad, ST=ICT, C=PK`
- **Certificate SHA-256 Fingerprint:** `357ed6c3249f641ee5aba7bee40e4cea4e63a4a2101b41f1544750d78a35fcbb` (identical to v2.0.0 — full upgrade continuity).
- **Signature Verification (`apksigner verify --verbose`):** `Verifies` — JAR v1 (`true`) & APK Signature Scheme v2 (`true`).

## Native Capabilities Configured
- **Permissions (`AndroidManifest.xml`):** `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, `POST_NOTIFICATIONS`, `VIBRATE`.
- **Security:** `usesCleartextTraffic="false"` (HTTPS-only WebView).
- **Navigation & UX (`MainActivity.java`):** Branded `#07152f` status & navigation bars, hardware Back button navigates WebView history before exit, `domStorageEnabled`, `geolocationEnabled`, `mediaPlaybackRequiresUserGesture(false)`, runtime GPS & Android 13+ notification permission prompts.
- **Branding:** Adaptive foreground/background launcher icons across all densities, Android 13+ monochrome icon (`ic_launcher_monochrome.xml`), branded notification icon (`ic_stat_weatherwise.xml`), and 2732×2732 light/dark branded splash screens.
- **Deep Links:** `com.sardarmobeen.weatherwise360://` and `https://weatherwise360.vercel.app`.
- **Offline Fallback:** Branded `out/index.html` (`public/offline.html`) with retry button and offline Public Domain Adhan player.
