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
};

export default config;
