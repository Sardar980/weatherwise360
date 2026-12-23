import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sardarmobeen.weatherwise360',
  appName: 'WeatherWise 360',
  webDir: 'out',
  server: {
    url: 'https://weatherwise360.vercel.app',
    cleartext: false
  }
};

export default config;
