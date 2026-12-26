import type { Metadata, Viewport } from "next";
import "./globals.css";
import PresenceTracker from "@/components/PresenceTracker";
import WallpaperManager from "@/components/WallpaperManager";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const metadata: Metadata = {
  title: "WEATHERWISE 360 | Global Weather Intelligence",
  description:
    "Global weather intelligence, forecasts, air quality, Islamic Center, and atmospheric quests. Created by Sardar Mobeen • Mobeen Digital Solutions.",
  applicationName: "WEATHERWISE 360",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/weatherwise360-logo.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "WEATHERWISE 360",
  },
};

export const viewport: Viewport = {
  themeColor: "#07152f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <WallpaperManager />
        <PresenceTracker />
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
