# Estrategia de pruebas

Versión 27-10-2026. Las pruebas verifican comportamiento del software, no exactitud científica. Registrar comandos y resultados reales; lo que requiera infraestructura ausente se marca **no ejecutado**.

## Niveles

| Nivel | Herramienta | Qué cubre | Dónde corre |
| --- | --- | --- | --- |
| Estático | ESLint, TypeScript estricto | Lint y tipos | CI |
| Contrato | Regeneración de `openapi.json` y `schema.gen.ts` + `git diff --exit-code` | Que la app y la API declaran el mismo contrato | CI |
| Unitarias | Jest (`jest-expo`) | Mapeo API → dominio, normalización de errores (texto y listas de Pydantic), reglas de estado (mock, abstención, provisional), borradores | CI |
| Componentes | React Native Testing Library | Estados de carga/vacío/error, confirmaciones, etiquetas accesibles, banner de modo demostración | CI |
| Imagen | Jest con fixture sintético que contiene EXIF y GPS | Que la recodificación elimina metadatos y respeta 10 MiB | CI si el módulo puede simularse; si no, prueba manual en dispositivo registrada |
| Recorridos | Maestro (`e2e/android/`) | En modo avión: identificar una foto, preguntar a Wilo, sumar a la guía, anotar un sendero y reabrir la app. Con conexión: fondo del mapa y una foto que no es un árbol | CI, en Android 14 emulado con el APK de `release` |
| Spike 3D | Manual | Fluidez del terreno 3D en Android de gama media | Una vez, el 28-oct, con resultado registrado |

Los servicios externos se simulan en la capa `api/` durante las pruebas; ninguna prueba llama a Meta ni a proveedores de teselas. Todo fixture es sintético y se rotula como tal; no se usan fotos de terceros ni coordenadas reales de individuos.

## Casos mínimos

- Mock: `provider: mock` muestra «Modo demostración» y nunca candidatos.
- Abstención: sugiere otra toma y no se muestra como error.
- Errores 413/415/422/501/503 y sin red: cada uno con su mensaje; ninguno se convierte en identificación.
- Sin confirmación de mayoría de edad no se puede identificar; sin confirmación de derechos no se envía la foto.
- Un candidato no fija la especie de la observación sin acción de la persona.
- Ubicación apagada por defecto; la observación sin ubicación se envía sin `location`.
- Coordenadas enviadas en orden `[longitud, latitud]`.
- El catálogo en caché se muestra sin red con su fecha.
- El mapa vacío muestra un estado vacío y la lista textual equivalente.

## Cambios de contrato

Un cambio de contrato se prueba en ambos extremos: pruebas de la API en `services/api` y regeneración de tipos más pruebas de mapeo en la app, en el mismo PR o en PRs enlazados.

## Registro de ejecución

| Fecha | Comando / prueba | Resultado | Notas |
| --- | --- | --- | --- |
| 28-10-2026 | `npm run typecheck` | Pasa | Sin errores. |
| 28-10-2026 | `npm run lint` | Pasa con avisos | 0 errores, 4 avisos `react-hooks/exhaustive-deps` en `src/map/atlas-map.tsx` (efectos del mapa que corren una sola vez a propósito; pendiente revisarlos). |
| 28-10-2026 | `npm test` | Pasa | 7 pruebas en `src/features/catalog/catalog.test.ts` (búsqueda sin tildes ni mayúsculas, número de pliego) con especies sintéticas. |
| — | Componentes, recorridos Maestro, Android físico | No ejecutado | React Native Testing Library aún no está instalado; los estados de carga y error no se han visto en pantalla porque los mocks nunca cargan ni fallan. |
| 28-12-2026 | Beta 1.0.0 en teléfono físico (Redmi 13C, Android 13, 8 GB) | Parcial | Bienvenida, especies, ficha, mapa satelital, senderos, diario, perfil y una pregunta a Wilo, sin cierres. Primer arranque 1,4 s; 456 MB tras usar el mapa. Encontrado y corregido en 1.0.1: fotos de Wikimedia en blanco, botones de Android sin contraste, textos cortados, avatar sobre el crédito y atribución sobre el parque. Cámara, identificación y dictado: pendientes. |
| 28-12-2026 | Beta 1.0.1 en Redmi 13C: 13 fotos de Wikimedia Commons elegidas desde la galería | Parcial | Catálogo: 7 de 10 acertadas, 3 no reconocidas, ninguna especie equivocada. Fuera del catálogo (pino, roble europeo, perro): 3 de 3 no reconocidas. 3,3 s la primera, 1,1 a 1,7 s las siguientes; hasta 731 MB. Muestra chica, sin cámara: no mide precisión en terreno. Botones de Android aún sin contraste y mancha bajo Wilo: corregidos en 1.0.2. |
| 28-12-2026 | Cámara en Redmi 13C (1.0.1), apuntando a una foto de ulmo en pantalla | Pasa | Reconoció la especie por la flor en 4,7 s, con la carga inicial del modelo. Un solo caso, no un árbol real. |
| 28-12-2026 | Beta 1.0.2 en Redmi 13C | Pasa | Verificados botones de Android, Wilo sin mancha, textos de senderos, crédito del perfil y ficha del parque (5 de 5 aperturas), sin cierres. Pendientes: árboles reales y dictado. |
