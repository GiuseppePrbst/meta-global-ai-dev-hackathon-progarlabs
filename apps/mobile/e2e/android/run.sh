#!/usr/bin/env bash
# Recorre la beta en un Android emulado, con el APK de `release` en esta carpeta. Primero sin conexión,
# que es como se usa en el bosque; después con conexión, para el fondo del mapa.
set -euo pipefail

mkdir -p results
adb logcat -c
adb logcat -v time '*:E' ReactNativeJS:V > results/logcat.txt &
trap 'kill %1; adb shell dumpsys meminfo com.progarlabs.wiloquest > results/meminfo.txt || true' EXIT

# El lanzador del emulador a veces no responde al arrancar y su aviso tapa la app. Un cierre de la app
# igual hace fallar el recorrido y queda en logcat.
adb shell settings put global hide_error_dialogs 1
adb install app-release.apk
adb shell mkdir -p /sdcard/Pictures
adb push ../../assets/images/reference/eucryphia-cordifolia.jpg /sdcard/Pictures/ulmo.jpg
adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/ulmo.jpg

adb shell cmd connectivity airplane-mode enable
maestro test --format junit --output results/offline.xml --test-output-dir results/offline offline.yaml
adb shell cmd connectivity airplane-mode disable
sleep 10
online() { maestro test --format junit --output results/online.xml --test-output-dir results/online online.yaml; }
# Al recuperar la red, el emulador actualiza los servicios de Google y Android cierra las apps que usan su
# proveedor de fuentes. Solo en ese caso se repite el recorrido; cualquier otro cierre es un fallo.
online || {
  adb logcat -d | grep -q 'Killing .*com.progarlabs.wiloquest.*depends on provider com.google.android.gms' || exit 1
  echo 'Los servicios de Google cerraron la app al actualizarse: se repite el recorrido.'
  online
}
