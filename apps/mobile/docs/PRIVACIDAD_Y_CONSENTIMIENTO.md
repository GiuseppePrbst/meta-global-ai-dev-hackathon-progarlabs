# Privacidad y consentimiento

Versión 25-12-2026. Aplica [DATA_GOVERNANCE.md](../../../docs/DATA_GOVERNANCE.md) y [SECURITY.md](../../../docs/SECURITY.md) a la beta de Android. El mismo contenido, resumido, está en la app: Perfil → Ajustes.

## Qué pasa con cada dato

| Dato | Dónde queda | Sale del teléfono |
| --- | --- | --- |
| Fotografía | Se analiza en el teléfono y se borra del caché al terminar. El original de la galería no se toca. | No |
| Preguntas a Wilo | En memoria, hasta cerrar la conversación | No |
| Voz | La app no graba audio: usa el dictado del teléfono | Depende del teléfono: si no tiene español sin conexión, su servicio de voz (por ejemplo, Google) puede procesar el audio en internet |
| Guía, senderos, guardadas y perfil | Almacenamiento privado de la app, sin cifrado propio | No. `allowBackup` está desactivado, así que Android tampoco los respalda |
| Mapa de fondo | Caché del WebView | EOX u OpenStreetMap reciben la dirección IP y el área visible |
| Fotos de especies y senderos | Caché de la app | Wikimedia e iNaturalist reciben la dirección IP al descargarlas |
| Ubicación | No se pide ni se usa | No |

Sin cuentas, analítica ni informes de fallos de terceros.

## Permisos de Android

- **Cámara:** al usar Identificar. Sin ella se puede elegir una foto con el selector del sistema, que no da acceso al resto de la galería.
- **Micrófono:** solo al tocar el botón de voz de Wilo.
- **Internet:** para el fondo del mapa, algunas fotos de Wikimedia e iNaturalist y los enlaces a las fuentes.

## Si se enciende el servicio en línea

Con `EXPO_PUBLIC_WILO_LIVE` o `EXPO_PUBLIC_IDENTIFY_LIVE`, la pregunta o la foto se envían a un modelo externo. Antes del primer envío la app pide las confirmaciones que exige la API: mayoría de edad, procesamiento externo y, para fotos, derechos sobre la imagen. Los textos cambian solos y ninguna clave vive en la app. La recodificación sin EXIF antes de enviar **no está verificada**: hacerlo antes de encender ese modo.

## Ubicaciones sensibles

Para las especies cuya ubicación precisa conviene proteger, Wilo entrega solo la distribución general y lo dice.
