import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.andylafleur.powrfit',
  appName: 'PowrFit',
  webDir: 'out',
  plugins: {
    // Google and Apple sign-in (1.1). Facebook and the rest are left out of
    // the app entirely, so their SDKs never ship.
    SocialLogin: {
      providers: { google: true, apple: true, facebook: false, twitter: false },
      logLevel: 1,
    },
    LocalNotifications: {
      // "Rest over" (P7-03) is for a locked phone or another app. While
      // PowrFit is open, its own timer and a haptic show the end of a rest.
      presentationOptions: [],
    },
  },
};

export default config;
