import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Fuente única de verdad para el identificador Android y nombre de la app.
 * Cambia `appId` aquí antes de publicar si deseas usar otro dominio inverso,
 * y luego ejecuta `bun run cap:sync`.
 */
const config: CapacitorConfig = {
  appId: 'com.secondbit.app',
  appName: 'Second Bit',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  android: {
    backgroundColor: '#000000'
  }
};

export default config;
