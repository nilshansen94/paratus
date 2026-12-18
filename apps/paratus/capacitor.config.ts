import type {CapacitorConfig} from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.paratus.app',
  appName: 'Paratus',
  webDir: '../../dist/apps/paratus/browser',
  server: {androidScheme: 'http', cleartext: true},
  plugins: {CapacitorHttp: {enabled: true}},
};

export default config;
