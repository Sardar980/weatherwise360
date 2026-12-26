export type AppReleaseMetadata = {
  version: string;
  versionCode: number;
  filename: string;
  packageId: string;
  sizeBytes: number;
  sizeMb: string;
  sha256: string;
  downloadUrl: string;
  githubReleaseUrl: string;
  releaseDate: string;
};

/**
 * Single source of truth for the published WeatherWise 360 signed Android APK.
 * Updated atomically during each release cycle with the verified APK size,
 * SHA-256 digest, and direct download link.
 */
export const APP_RELEASE: AppReleaseMetadata = {
  version: "3.1.0",
  versionCode: 5,
  filename: "WeatherWise360-v3.1.0-release.apk",
  packageId: "com.sardarmobeen.weatherwise360",
  sizeBytes: 16453529,
  sizeMb: "15.69 MB",
  sha256: "442d83ab162dcc183eed1d8f375649af659a78020c75c99c744603bf293550b2",
  downloadUrl: "https://drive.usercontent.google.com/download?id=1Th3NxV3vca5XiRTIX6JsWjcrk0KUnmUO&export=download&confirm=t",
  githubReleaseUrl: "https://github.com/Sardar980/weatherwise360/releases/tag/v3.1.0",
  releaseDate: "2026-12-26",
};
