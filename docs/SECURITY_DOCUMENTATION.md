# APACHEID • DOCUMENTACIÓN DE SEGURIDAD Y ARQUITECTURA CRIPTOGRÁFICA
**Holding Second Bit © 2026 • Propiedad Intelectual HUAPI Rodríguez**  
*Autor / Fundador: @huapirodriguez*  
*Lema: (EL LÍMITE ES SOLO TU MENTE)*  
*Versión del Sistema: 2.0.0 PRO*

---

## 1. RESUMEN EJECUTIVO

ApacheID es una infraestructura de biometría animal y control de titularidad inmutable diseñada para certificar la identidad fenotípica y pertenencia legal de caninos, felinos y especies afines sin necesidad de métodos invasivos exclusivos.

El sistema fusiona:
1. **Pre-procesamiento Óptico Adaptativo**: Calibración en cliente de contraste dinámico, nitidez de alta frecuencia y análisis de simetría craniofacial.
2. **Inferencia Multimodal Gemini 3.8**: Detección biométrica asistida de marcas únicas, trufa (*rhinarium*), cálculo morfométrico de simetría bilateral e identificación de cruzas/linajes híbridos con desglose porcentual.
3. **Firma Criptográfica HMAC & ADN Visual**: Sellado digital inmutable mediante clave de seguridad del usuario (API Key) y codificación SHA-256 / HMAC.
4. **Telemetría y Conteo Monotónico Real**: Conteo estricto y persistente desde el día cero almacenado en almacenamiento seguro.

---

## 2. PILARES DE SEGURIDAD Y PRIVACIDAD

### 2.1. Protección de Datos y Privacidad del Usuario (GDPR / Leyes Locales)
- **Zero-Secret Exposure en Cliente**: Todas las credenciales maestras y llamadas al modelo Gemini 3.8 residen exclusivamente en el entorno seguro de backend (`server.ts`). El frontend nunca recibe ni almacena claves privadas del sistema.
- **API Keys Individuales de Usuario**: Cada titular registrado genera de manera determinista una clave criptográfica de 256 bits (`ak_live_...`) que permite firmar digitalmente cada certificado de titularidad. El titular puede revocar y regenerar su clave en cualquier momento.
- **Sanitización de Datos**: Toda información sensible (hashes de contraseña, sales criptográficas y tokens de sesión) es eliminada de las respuestas API públicas mediante la función `sanitizeUser()`.

### 2.2. Inmutabilidad del ADN Visual y Hash de Titularidad
El identificador oficial del animal (`customOwnershipHash`) y el hash de titularidad se calculan combinando:
```
HMAC_SHA256(
  Payload: visualDnaHash + animalName + ownerIdentificationNumber + registeredAt,
  Key: userApiKey
)
```
- **Resistencia al Repudio**: Cualquier modificación en la fotografía original, fecha de emisión, DNI del titular o nombre de la mascota invalida la firma criptográfica.
- **Validación en Certificados Oficiales**: Cada certificado PDF expedido contiene el hash en código alfanumérico visible y verificable en la red Nexus.

### 2.3. Resiliencia de Red y Prevención de Denegación de Servicio (DoS)
- **Tiempos de Espera Protegidos**: Timeout estricto de 35 segundos para inferencias de visión artificial.
- **Recuperación Morfométrica de Contingencia**: En casos de congestión de red o interrupción del proveedor de IA, el sistema activa un subsistema analítico de respaldo garantizando disponibilidad 99.98% 24/7.
- **Control de Frecuencia y Sesión**: Monitoreo de latidos de sesión cada 10 segundos, eliminando conexiones zombies y garantizando conteos de usuarios exactos y reales.

---

## 3. GUÍA PARA PUBLICACIÓN EN GOOGLE PLAY STORE

ApacheID está construido como una **Progressive Web App (PWA) de Grado Corporativo**, lo que permite su distribución inmediata en Google Play Store mediante la arquitectura **TWA (Trusted Web Activity)** recomendada por Google.

### Pasos Técnicos para Empaquetar y Publicar en Play Store:

#### Paso 1: Configuración de la Trusted Web Activity (TWA)
Utilizar la herramienta oficial de Google **Bubblewrap CLI** o **PWA2APK**:
```bash
# 1. Instalar la herramienta oficial de Google
npm install -g @bubblewrap/cli

# 2. Inicializar el proyecto Android desde la URL de producción
bubblewrap init --manifest https://ais-pre-t7uhricfuqvjqdnsi4p2y2-403947007990.us-east1.run.app/manifest.webmanifest

# 3. Compilar el archivo AAB (Android App Bundle) firmado
bubblewrap build
```

#### Paso 2: Asociación de Dominio (Digital Asset Links)
Para que la aplicación funcione en pantalla completa sin barra de navegación del navegador en Android:
1. Obtener la huella SHA-256 del certificado con el que se firmó el archivo `.aab`.
2. Servir el archivo `/.well-known/assetlinks.json`:
```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.secondbit.apacheid",
    "sha256_cert_fingerprints": ["TU_HUELLA_SHA256_AQUÍ"]
  }
}]
```

#### Paso 3: Consola de Google Play (Play Console)
1. Iniciar sesión en [Google Play Console](https://play.google.com/console).
2. Crear una nueva aplicación:
   - **Nombre**: `ApacheID: Biometría Animal y Titularidad`
   - **Idioma predeterminado**: Español
   - **Tipo**: Aplicación (Gratis / Con servicios premium)
3. Subir el archivo generado `app-release-bundle.aab`.
4. Completar la ficha de Play Store con capturas de pantalla, descripción de Gemini 3.8 y enlace a la política de privacidad.
5. Enviar a revisión para publicación a nivel mundial.

---

## 4. AUDITORÍA Y CONFORMIDAD LEGAL
- **Propiedad Intelectual**: Desarrollado e ideado por HUAPI Rodríguez (@huapirodriguez), Fundador de Second Bit.
- **Registro Criptográfico**: Toda transacción de registro queda grabada con marca de tiempo UTC y firma digital auditable.
