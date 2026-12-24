# Guía de compilación Android (APK y AAB) — Second Bit

Este repositorio conserva intacta la aplicación web/PWA (`npm run dev` / `npm run start` con `server.ts` + `vite-plugin-pwa`) y añade integración nativa Android mediante **Capacitor 8** usando el directorio compilado `dist`.

---

## 1. Arquitectura de API y configuración de backend remoto

La aplicación Android ejecuta los archivos estáticos de `dist` dentro de un WebView (`https://localhost`). El servidor Express de `server.ts` **no se ejecuta dentro del teléfono Android**.

Las rutas `/api/analyze-biometrics`, `/api/auth/*`, `/api/user/*`, `/api/animals/*`, `/api/realtime/stream` y `/api/realtime/centinela-alert` están centralizadas en `src/config/api.ts`:

- **En Web/PWA**: si `VITE_API_BASE_URL` está vacía, las peticiones usan rutas relativas (`/api/...`) contra `server.ts`.
- **En Android (APK / AAB)**: debes compilar el frontend indicando la URL HTTPS pública donde esté desplegado tu servidor Express:

```bash
export VITE_API_BASE_URL="https://tu-servidor-backend.run.app"
```

En **GitHub Actions**, crea una **Variable de repositorio** (Settings → Secrets and variables → Actions → **Variables**) llamada `VITE_API_BASE_URL` con la URL pública de tu backend (no guardes claves privadas ni secretos de servidor como `GEMINI_API_KEY` en variables `VITE_*` del cliente).

- Si además quieres que el WebView cargue directamente un despliegue web remoto (por ejemplo, en **Vercel**), define opcionalmente `CAPACITOR_SERVER_URL="https://tu-app.vercel.app"` antes de ejecutar `bun run android:sync` (`capacitor.config.ts` leerá `server.url` sin hardcodearlo en Git). Por defecto se usa el bundle local `dist`.

---

## 2. Identificador Android (`applicationId`)

El identificador único de la app está centralizado en un único lugar (`capacitor.config.ts`) y `android/app/build.gradle` lee `applicationId` directamente desde ese archivo:

- `appId`: `com.secondbit.apacheid`
- `appName`: `Second Bit`

Si necesitas cambiarlo antes de publicar en Google Play (debe ser único en Play Store):
1. Edita `appId` únicamente en `capacitor.config.ts`.
2. Ejecuta `bun run android:sync` para propagar la configuración a los assets de Capacitor (Gradle leerá automáticamente el nuevo `applicationId` desde `capacitor.config.ts`).

---

## 3. Permisos Android declarados

En `android/app/src/main/AndroidManifest.xml` solo se solicitan los permisos estrictamente usados por el código:
- `INTERNET`: comunicación con el backend remoto y Firebase.
- `CAMERA` (hardware marcado como `required="false"`): escáner biométrico en vivo.
- `POST_NOTIFICATIONS`: notificaciones críticas del Agente Centinela (Android 13+).
- `VIBRATE`: vibración en alertas críticas del Agente Centinela.

---

## 4. Diferencia entre APK y AAB

| Formato | Para qué sirve | Cómo se usa |
| :--- | :--- | :--- |
| **APK (`app-debug.apk`)** | **Instalar pruebas directas** en teléfonos Android (sideload / QA). | Descárgalo en un teléfono Android, habilita "Instalar apps desconocidas" y ábrelo para instalar. **No se sube a Play Store.** |
| **AAB (`app-release.aab`)** | **Distribución oficial en Google Play Store**. | Archivo Android App Bundle optimizado y ofuscado con R8. **Debe estar firmado** con tu keystore de subida antes de subirlo a Google Play Console. |

---

## 5. Compilación local paso a paso

### Requisitos previos
- **Node.js 22+** y **Bun** (`bun.lock` es el lockfile del repositorio; no lo elimines).
- **Java JDK 21** y **Android Studio** (con Android SDK 36).

### Comandos

```bash
# 1. Instalar dependencias respetando bun.lock
bun install --frozen-lockfile

# 2. Configurar URL del backend remoto para la app móvil (opcional en pruebas locales si solo pruebas UI)
export VITE_API_BASE_URL="https://tu-servidor-backend.run.app"

# 3. Compilar la web (dist) y sincronizar con Capacitor Android
bun run android:sync

# 4. Abrir el proyecto nativo en Android Studio
bun run cap:open
```

Otros scripts disponibles en `package.json`:
- `bun run build`: compila la versión web/PWA en `dist`.
- `bun run lint`: verifica tipos TypeScript (`tsc --noEmit`).
- `bun run android:assets`: regenera íconos adaptativos y pantallas de inicio desde `assets/`.
- `bun run android:apk`: genera `android/app/build/outputs/apk/debug/app-debug.apk`.
- `bun run android:aab`: genera `android/app/build/outputs/bundle/release/app-release.aab`.

---

## 6. Crear un Keystore local y configurar firma en GitHub Secrets

**Nunca subas archivos `.jks`, `.keystore`, contraseñas ni `google-services.json` privados a Git.**

### Crear el keystore localmente (una sola vez)

```bash
keytool -genkeypair -v \
  -keystore secondbit-upload.jks \
  -alias secondbit \
  -keyalg RSA -keysize 2048 -validity 10000
```

Guarda `secondbit-upload.jks` y sus contraseñas en un gestor seguro (fuera del repositorio).

### Opción A: Firma local con `android/keystore.properties` (Android Studio o terminal)

Copia `android/keystore.properties.example` a `android/keystore.properties` (está ignorado en Git) y completa tus valores:

```properties
storeFile=/ruta/absoluta/a/secondbit-upload.jks
storePassword=TU_PASSWORD_KEYSTORE
keyAlias=secondbit
keyPassword=TU_PASSWORD_CLAVE
```

`android/app/build.gradle` detecta automáticamente `android/keystore.properties` o las variables de entorno `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD` (con prioridad para las variables de entorno).

### Convertir el keystore a Base64 para GitHub Actions

En Linux/macOS:
```bash
base64 -w 0 secondbit-upload.jks
# (en macOS usa: base64 -i secondbit-upload.jks | tr -d '\n')
```

### Secretos requeridos en GitHub
Ve a tu repositorio en GitHub → **Settings → Secrets and variables → Actions → Repository secrets** y crea:

1. `ANDROID_KEYSTORE_BASE64`: salida en Base64 de `secondbit-upload.jks`.
2. `ANDROID_KEYSTORE_PASSWORD`: contraseña del keystore.
3. `ANDROID_KEY_ALIAS`: alias de la clave (ej. `secondbit`).
4. `ANDROID_KEY_PASSWORD`: contraseña de la clave.

> Si estos 4 secretos no están configurados, el workflow `.github/workflows/android-build.yml` igualmente compilará el **APK de depuración** y un **AAB sin firmar** (`second-bit-release-aab-unsigned`), que sirve para verificar compilación pero **no puede publicarse en Google Play hasta firmarse**.

---

## 7. Descargar APK / AAB desde GitHub Actions y publicar en Google Play

1. Sube cambios a `main`/`master` o ejecuta manualmente el workflow **Build Android APK & AAB** en la pestaña **Actions** de GitHub.
2. Al finalizar la ejecución, baja a la sección **Artifacts**:
   - Descarga `second-bit-debug-apk` (`app-debug.apk`) para instalar y probar en dispositivos físicos.
   - Descarga `second-bit-release-aab-signed` (`app-release.aab`) cuando hayas configurado los 4 secretos de firma.
3. En **Google Play Console**:
   - Crea tu app **Second Bit** (o abre tu ficha existente).
   - Ve a **Pruebas internas** o **Producción → Crear nueva versión**.
   - Sube el archivo `app-release.aab` firmado.
   - Completa ficha de tienda, política de privacidad (declarando uso de cámara y notificaciones) y clasificación de contenido antes de enviar a revisión.
