import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.juetconnect.app',
  appName: 'JUET Connect',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#f6f4ee',
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_juet',
      iconColor: '#1b4d3e',
    },
  },
};

export default config;
