import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sardarmobeen.weatherwise360',
  appName: 'WEATHERWISE 360',
  webDir: 'out',
  server: {
    url: 'https://weatherwise360.vercel.app',
    cleartext: false,
    errorPath: 'index.html',
  },
  android: {
    backgroundColor: '#07152f',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      backgroundColor: '#07152f',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
