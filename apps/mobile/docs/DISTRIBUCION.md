# Builds y distribución

Versión 28-12-2026. La beta se instala como APK directo y se prepara para la prueba cerrada de Google Play.

## Cómo se genera

El flujo [Mobile Android](../../../.github/workflows/mobile-android.yml) corre en cada PR que toca la app:

1. **checks:** lint, tipos, pruebas y copia del atlas al día.
2. **model:** arma el modelo del identificador. Los pesos no están en Git: descarga la red base en una revisión fija y le agrega la capa versionada `head.npz`.
3. **apk:** `expo prebuild` y `gradlew assembleRelease`, para `arm64-v8a`, `armeabi-v7a` y `x86_64`.
4. **emulator:** instala ese APK en un Android 14 emulado y hace los recorridos de `e2e/android/`, primero en modo avión. Deja capturas en el artefacto `emulator-results`.
5. **draft:** solo si el PR lleva la etiqueta `entregar-apk`. Deja el APK y las capturas en un borrador de *release*, visible solo para quienes pueden escribir en el repositorio.

El APK de CI va firmado con la clave pública de depuración: sirve para probar, no para entregar. Para la entrega se quita `x86_64` (solo lo usa el emulador), se alinea con `zipalign` y se firma con la clave de ProGarLabs:

```bash
zip -d app-release.apk 'lib/x86_64/*' 'META-INF/*'
zipalign 4 app-release.apk alineado.apk
apksigner sign --ks CLAVE.jks --out wiloquest.apk alineado.apk
```

La clave **nunca** entra al repositorio. Si se pierde, no se puede instalar una versión nueva encima de la anterior. Antes de cada entrega se aumenta `android.versionCode` en `app.json`.

## Qué implica distribuirla

- **El APK es inspeccionable:** quien lo recibe puede extraer su código, el atlas y el modelo. Compartirlo equivale a publicarlo.
- **Titularidad:** el repositorio no tiene licencia definida y hay más de un autor. Acordarlo antes de entregarla fuera del equipo.
- **Instalación:** Android pide permitir apps de origen desconocido al navegador o gestor de archivos usado.
- **Sin actualizaciones automáticas:** cada versión se instala encima de la anterior y conserva los datos. Desinstalar los borra.

## Desarrollo

`npm ci && npm run android` compila e instala una versión de desarrollo; exige el SDK de Android. Para que Identificar funcione hay que generar antes el modelo con `modules/tree-classifier/training/build_model.py`. Expo Go no sirve: la app usa módulos nativos propios.

## Google Play

El trabajo **apk** genera también `app-release.aab`, el formato que exige Google Play, solo con arquitecturas de teléfono. Queda en el mismo borrador. Antes de subirlo se quita la firma de depuración y se firma con `jarsigner` y la clave de ProGarLabs, que actúa como clave de subida. Google puede firmar la versión de la tienda con otra clave: en ese caso no se instala encima del APK directo y hay que desinstalarlo antes.

## iOS

Fuera de alcance de la beta: falta compilar el identificador e inscribirse en Apple Developer.
