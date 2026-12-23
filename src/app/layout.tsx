import type { Metadata } from "next";
import "./globals.css";
import PresenceTracker from "@/components/PresenceTracker";

export const metadata: Metadata = {
  title: "WeatherWise 360 | Global Weather Intelligence",
  description: "Your intelligent global weather dashboard with live forecasts, air quality and weather insights.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <PresenceTracker />
        {children}
      </body>
    </html>
  );
}
