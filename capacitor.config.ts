import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Fuente única de verdad para el identificador Android y nombre de la app.
 * Cambia `appId` aquí antes de publicar si deseas usar otro dominio inverso,
 * y luego ejecuta `bun run android:sync`.
 *
 * Por defecto carga el bundle local `dist` (recomendado para Play Store y offline).
 * Si deseas apuntar el WebView directamente a un despliegue remoto (ej. Vercel),
 * define la variable de entorno `CAPACITOR_SERVER_URL` antes de sincronizar.
 */
const remoteServerUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: 'com.secondbit.apacheid',
  appName: 'Second Bit',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    ...(remoteServerUrl ? { url: remoteServerUrl } : {})
  },
  android: {
    backgroundColor: '#000000'
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'css',
      style: 'DARK',
      initialViewportFitValueHint: 'cover'
    }
  }
};

export default config;
