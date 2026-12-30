# Arquitectura de la app móvil

Versión 27-10-2026, actualizada el 02-11-2026. Las versiones exactas de Expo SDK y librerías están **por verificar** al crear el proyecto y se fijarán en el lockfile; no se citan de memoria.

## Estado vigente: beta de Android (25-12-2026)

Lo que sigue más abajo registra cómo se llegó hasta aquí; donde lo contradiga, vale esta sección ([ADR 0004](adr/0004-inteligencia-en-el-telefono.md)).

| Parte | Dónde | Cómo funciona |
| --- | --- | --- |
| Atlas incluido | `src/api/client.ts`, `src/api/snapshot.ts` | Sin `EXPO_PUBLIC_API_URL`, cada lectura sale de `src/data/snapshot.json`, con el mismo contrato que la API; lo que no está responde 404. |
| Wilo | `src/features/wilo/` | `ask-wilo.ts` elige entre el motor del teléfono (`local-guide.ts`) y la API. La conversación se abre tras identificar o desde la ficha (`src/app/ask/[id].tsx`). |
| Voz | `src/features/wilo/use-dictation.ts` | Dictado del teléfono; el texto queda en el campo para revisarlo. Sin servicio de voz, el micrófono no aparece. |
| Identificar | `src/features/identify/local-identifier.ts`, `modules/tree-classifier/` | El módulo nativo prepara la foto y ejecuta el modelo; los umbrales y la decisión de abstenerse están en TypeScript. |
| Datos de la persona | `src/features/persistent-store.ts` | Guía, senderos y guardadas en AsyncStorage. Un fallo al leer no pisa lo guardado, y uno al escribir se avisa. |
| Senderos | `src/features/atlas/trail-info.tsx` | Ficha y «Lo recorrí hoy». No se dibuja ningún trazado: el atlas no lo tiene. |

Se eliminaron los mocks, los datos y logros de prueba, el sendero sintético y el visor 3D.

## Stack

| Área | Elección | Motivo |
| --- | --- | --- |
| Base | Expo con dev client (prebuild), TypeScript estricto | Ruta recomendada por React Native; permite módulos nativos. Expo Go no sirve por los módulos nativos. |
| Plataformas | Android (referencia de pruebas y demo) e iOS (simulador) | Ver [distribución](DISTRIBUCION.md). |
| Navegación | expo-router | Rutas por archivo; pestañas y pila de fichas. |
| Datos remotos | TanStack Query con persistencia | Caché del catálogo y tolerancia a desconexión. |
| Datos locales | expo-sqlite | Borradores e IDs de observaciones enviadas; base para la futura cola de sincronización. |
| Preferencias | Almacenamiento clave-valor local | Confirmación de mayoría de edad, vista 2D/3D. |
| Imagen | expo-camera / expo-image-picker / expo-image-manipulator | Captura, galería y recodificación a JPEG sin EXIF. |
| Ubicación | expo-location, solo primer plano | Ubicación opcional por observación. |
| Mapa | MapLibre GL JS en un Expo DOM component | Única forma de tener 2D y 3D con el mismo motor abierto ([ADR 0002](adr/0002-atlas-con-maplibre-gl-js-en-dom-component.md)). |
| Visor 3D | three.js 0.186.1 en un Expo DOM component | Sin módulo nativo ni recompilar el dev client; mismo WebView que el mapa ([ADR 0003](adr/0003-visor-3d-con-three-js-en-dom-component.md)). |
| Contratos | `openapi-typescript` sobre el OpenAPI de FastAPI | Los contratos son una propuesta; un cambio se absorbe en `src/api/`. |
| Textos | Catálogo i18n, solo `es-CL` | Strings externalizados desde el inicio. |
| Pruebas | Jest (`jest-expo`) + React Native Testing Library (aún no instalada: hoy solo hay pruebas de lógica pura); Maestro manual | Ver [pruebas](PRUEBAS.md). |

No se usa telemetría ni crash reporting de terceros en el MVP. Los logs existen solo en desarrollo y nunca incluyen imágenes, coordenadas, notas ni cuerpos de respuesta. Se reconsidera antes de un despliegue público.

## Estructura

Árbol objetivo; lo marcado _(pendiente)_ todavía no existe.

```text
apps/mobile/
├── src/
│   ├── app/                  # rutas expo-router (nombres en inglés)
│   │   ├── _layout.tsx
│   │   ├── index.tsx         # redirige al catálogo
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx
│   │   │   ├── identify.tsx
│   │   │   ├── atlas.tsx
│   │   │   ├── species.tsx
│   │   │   └── journal.tsx
│   │   ├── species/[id].tsx  # ficha de especie
│   │   ├── about.tsx         # (pendiente)
│   │   └── settings.tsx      # (pendiente)
│   ├── api/                  # (pendiente) cliente HTTP, schema.gen.ts, mapeo a dominio, errores
│   ├── domain/               # tipos del glosario (Species, Observation, GuideEntry) y geo.ts, geometría WGS84 pura
│   ├── features/             # atlas, catalog, guide, journal; species-art compartido;
│   │                         # query-result.ts y memory-store.ts, comunes a los hooks de datos
│   ├── storage/              # (pendiente) SQLite de borradores y preferencias
│   ├── map/                  # DOM component MapLibre GL JS y su puente de props
│   ├── ui/                   # librería de diseño: tokens/, components/ e index.ts
│   └── i18n/es-CL.ts
├── assets/
├── docs/
├── app.json                  # pasa a app.config.ts si se necesita configuración dinámica
└── eas.json                 # (pendiente)
```

## Convenciones de nombres

**Todo nombre en el código va en inglés; todo texto visible para la persona va en español (`es-CL`).**

- **Rutas** (archivos y carpetas de `src/app/`) en inglés y `kebab-case`: `identify.tsx`, `species/[id].tsx`, `settings.tsx`. Las URLs y deep links (`bosquevivo://species/...`) heredan esos nombres. Los parámetros dinámicos también van en inglés (`[id]`, no `[especie]`).
- **Componentes y vistas** en inglés y `PascalCase`: `SpeciesDetailScreen`, `IdentifyScreen`, `StatusBanner`. Los archivos de componentes, hooks y utilidades fuera de `src/app/` van en `kebab-case` (`status-banner.tsx`, `use-species.ts`).
- **Carpetas, tipos, funciones, variables, hooks, claves de i18n, tablas y columnas de SQLite** en inglés.
- **Textos de la interfaz** (títulos de pestañas, encabezados, botones, mensajes, etiquetas de accesibilidad) en español, siempre desde el catálogo `src/i18n/es-CL.ts`; nunca se derivan del nombre de la ruta o del componente.
- La documentación y los mensajes de commit siguen en español; los identificadores citados en ella se escriben tal como están en el código.
- La traducción de cada término del dominio está en el [glosario](GLOSSARY.md) (línea _En código_). Si un término nuevo no está, se agrega ahí antes de usarlo en el código.

| Concepto (glosario) | En código |
| --- | --- |
| Especie / Catálogo | `Species` / `catalog` |
| Ficha de especie | `SpeciesDetailScreen`, ruta `species/[id]` |
| Identificación / Candidato / Abstención | `Identification` / `Candidate` / `Abstention` |
| Borrador de observación / Observación | `ObservationDraft` / `Observation` |
| Elevación del terreno / Altura de copa | `TerrainElevation` / `CanopyHeight` |
| Confirmación de mayoría de edad / de derechos | `AgeConfirmation` / `RightsConfirmation` |
| Acerca de / Ajustes | ruta `about` / ruta `settings` |

`apps/mobile` se agrega a los workspaces npm de la raíz con scripts propios (`lint`, `typecheck`, `test`). No se crea un paquete compartido con la web: OpenAPI sigue siendo el contrato.

**Estado (27-10-2026, scaffold):** creado con `create-expo-app` (Expo SDK 58, React Native 0.88, React 19.3.0) y su propio `package-lock.json`, **fuera** de los workspaces de la raíz. Motivo: la web fija React 19.3.1 y React Native exige la versión exacta de React que trae su renderer; en un workspace compartido se arriesga una copia duplicada de React. Pendiente decidir si se alinean versiones o se mantiene separado.

**Estado (27-10-2026, Atlas 2D y navegación):**

- Navegación de cuatro pestañas con las pestañas sin estilo de `expo-router/ui` (`Tabs`, `TabList`, `TabTrigger`) y una barra Material 3 propia (`src/ui/components/navigation-bar.tsx`). Las rutas viven en `src/app/(tabs)/` (`identify`, `species`, `atlas`, `observations`); la ficha `species/[id]` queda fuera del grupo para cubrir la barra. Identificar y Registro muestran el estado «No implementado» hasta que existan.
- Atlas 2D en `src/map/atlas-map.tsx` (DOM component con `@expo/dom-webview`, ver ADR 0002). **MapLibre GL JS 5.24.0**, no la 6.x que usa la web: la 6.x solo publica ESM y carga su worker como archivo aparte (`maplibre-gl-worker.mjs`, resuelto con `import.meta.url`), que Metro no empaqueta ni sirve dentro del WebView; la 5.x trae el worker embebido en su build UMD. Revisar al subir de versión.
- Mapa base: teselas raster del servicio estándar de OpenStreetMap, el mismo que la web, solo para la demo; la política de teselas de la OSMF no admite uso intensivo y el proveedor de producción sigue pendiente ([DATASET_LICENSES.md](../../../docs/DATASET_LICENSES.md)). La atribución está en «Sobre este mapa» (botón de información), con enlace a la página de copyright. Las teselas se tiñen con propiedades `raster-*` de MapLibre (solo render).
- El encuadre inicial es el mismo rango de coordenadas CONAF que usa la web ([SOURCES.md](../../../docs/SOURCES.md)); no se dibuja como límite.
- Observaciones **sintéticas** de demostración (`src/features/atlas/mock-observations.ts`) hasta conectar `GET /observations`: coordenadas elegidas a mano dentro del encuadre CONAF, no son registros de terreno ni indican presencia de especies. El chip del mapa, cada fila de la lista, la tarjeta de la observación y el banner las rotulan «sintética»; los puntos son círculos abiertos (sin verificar). Una observación sin ubicación aparece solo en la lista. El DOM component recibe los puntos y la selección como props y devuelve el punto tocado (`onSelect`). Los puntos son marcadores HTML de MapLibre y no una fuente GeoJSON: con una fuente GeoJSON el mapa no llegaba a `load` en el WebView de Android, probablemente porque esa fuente depende del Web Worker de MapLibre (hipótesis no confirmada). Revisar antes de dibujar muchas observaciones o capas vectoriales.
- En web con `output: "server"`, el DOM component se monta solo en el cliente (necesita `window`).

**Estado (28-10-2026, librería de diseño y estados de datos):**

- `src/ui/` es la librería de diseño de la app, sin paquete aparte: `tokens/` (color, tipografía, espaciado, elevación, movimiento), `art/` (acuarela y tinta generadas en código), `components/` (primitivas accesibles) y `hooks/`. Pantallas y features importan desde `@/ui`; dentro de `ui/` se importa por ruta directa. `ui/` no importa `features/` ni `i18n`: los textos llegan por props. El DOM component del mapa importa solo `@/ui/art/brush`, porque el índice carga React Native.
- (Reemplazado el 02-11-2026: el rediseño eliminó `ListItem`, `Divider` y `overline`) Los patrones repetidos en las features pasaron a `ui/components/`: `ListItem`, `TextButton`, `Divider`, `Chip`, `SearchField` y `LoadingState`, más la variante tipográfica `overline` (versalitas).
- (Reemplazado el 02-11-2026, ver abajo) `LeafPlate` y `speciesWash` vivían en `src/features/species-art/` porque los usaban el catálogo, el Atlas e Identificar; ninguna feature importa el interior de otra. Los hooks de datos de una feature (p. ej. `useSpecies` de `catalog/`) sí se usan desde otras: son su interfaz pública hasta que pasen a `src/api/`.
- `QueryResult` incluye `refetch`, igual que TanStack Query. Las pantallas distinguen la carga y el error de una lista vacía: el catálogo, la lista del Atlas y la ficha muestran «Cargando…» o un error con «Reintentar»; el mapa no dice «0 observaciones» mientras cargan o si fallaron. Con los mocks actuales esos estados no se ven; quedan listos para la API.
- ESLint (`eslint-config-expo`, `eslint.config.js`) y Jest (`jest-expo`) instalados con `expo install`; los resultados están en [pruebas](PRUEBAS.md).

**Estado (02-11-2026, rediseño visual):** reemplaza parte de las dos entradas anteriores; lo que no se menciona sigue vigente.

- Lenguaje visual nuevo según una referencia aportada por la persona responsable (ver [DESIGN.md](../DESIGN.md)): verde casi negro para mapa, navegación y cifras; fondo claro para leer; lima para lo activo; Figtree (`@expo-google-fonts/figtree`, OFL 1.1) en toda la app. Se eliminaron `ui/art/` (acuarela y tinta), `LeafPlate` y los componentes de cromo; `species-art/` conserva solo `SpeciesSilhouette`, la forma de la hoja en un color sólido. El DOM component del mapa ya no importa nada de `@/ui`.
- Pestañas: Identificar · Mapa (`atlas`) · Especies · Diario (`journal`, antes `observations`). El Registro de borradores y observaciones vivirá en el Diario.
- Mapa: teselas OSM oscurecidas con `raster-*` (lugar reservado para un satelital con licencia, pendiente). Sendero de demostración **sintético** (`features/atlas/demo-trail.ts`) dibujado como SVG sobre el mapa y reproyectado en cada movimiento, por la misma razón que los marcadores evitan GeoJSON; su largo y duración se calculan del trazado (3 km/h, estimación). Capas conmutables (especies, sendero, puntos de interés) y recorrido por paradas que mueve la cámara sin usar la ubicación. Las observaciones sintéticas se movieron junto al sendero.
- Diario: cifras, guía, recorridos e insignias. Las insignias se derivan (`features/journal/badges.ts`); los recorridos parten de un mock y completar el sendero en el Mapa suma uno en memoria. Las especies guardadas del catálogo también viven en memoria (`features/catalog/saved.ts`) y se pierden al cerrar la app: no hay almacenamiento local todavía.

**Estado (02-11-2026, limpieza de código):** sin cambios visibles salvo los marcados como corrección.

**Estado (02-11-2026, mapa satelital):**

- Mapa base por defecto: EOxCloudless 2025, mosaico Sentinel-2 sin nubes de EOX (WMTS `s2cloudless-2025_3857`, matriz `g`), solo para la demo y uso no comercial (CC BY-NC-SA 4.0; registro en [DATASET_LICENSES.md](../../../docs/DATASET_LICENSES.md)). Sin clave. La confirmación de Giuseppe sobre la regla RESTRICTED sigue pendiente ([PLAN.md](PLAN.md), bloqueo 3).
- Resolución nativa ~10 m: la fuente se declara con `maxzoom` 14 y MapLibre amplía esa tesela al acercarse, sin aparentar más detalle. No sirve para ver árboles individuales.
- Ambos mapas base viven en el mismo estilo; el chip «Satelital» solo cambia la visibilidad de las capas (una capa oculta no pide teselas) y la opacidad de la veladura. Los cambios esperan al evento `load` del estilo. La imagen satelital no se invierte como OSM.
- Realce de la imagen satelital: el bosque es muy oscuro (mediana ~6 % de brillo) y `raster-contrast` de MapLibre lo hunde en negro, porque contrasta alrededor del gris medio, mientras que `raster-brightness-*` no puede aclarar. Se usa un filtro CSS sobre el canvas (`brightness(1.7) contrast(1.25) saturate(1.1)`), solo con el satelital activo; no afecta marcadores ni sendero, que son DOM aparte. Las teselas se declaran de 128 px para que MapLibre pida un nivel más de detalle (hasta z14), más nítido en pantallas densas, con cuatro veces más peticiones a EOX. No se aplica enfoque por convolución: amplificaría artefactos JPEG de una imagen de 10 m y costaría por fotograma. Pendiente medir rendimiento del filtro en un Android de gama media.
- Dos botones de solo ícono, sin borde ni fondo, arriba a la derecha: capas (alterna satelital/OpenStreetMap) e información. La atribución ya no se superpone al mapa (decisión de José, 02-11-2026): «Sobre este mapa» muestra ambas fuentes, licencias, enlaces y fechas de consulta. Pendiente revisar si basta para EOX, cuya licencia pide atribución visible en el mapa.

- `src/domain/geo.ts` reúne `GeoPoint`, `GeoBounds`, `distanceKm`, `pathLengthKm` y `pathBounds`, antes repetidos en `demo-trail.ts`, `atlas-map.tsx` y la miniatura del sendero. Es TypeScript puro, sin React Native, para que también lo importe el DOM component del mapa. `demo-trail.ts` conserva solo el sendero sintético y `estimatedMinutes`.
- `src/features/memory-store.ts` (`createMemoryStore`) es el estado en memoria compartido por varias pantallas, sobre `useSyncExternalStore`; lo usan `catalog/saved.ts` y `journal/use-walks.ts`. Al llegar el almacenamiento local, cada store persiste por dentro sin cambiar a sus consumidores.
- `src/features/onboarding/` es la presentación del primer inicio: Wilo explica las cinco pestañas sobre la app ya cargada. Persiste en el dispositivo (`onboarding-seen.ts`, con `@react-native-async-storage/async-storage`; en web, `localStorage`); si el almacenamiento falla, la presentación reaparece en el siguiente inicio. Los ajustes del Perfil pueden volver a mostrarla.
- `src/features/profile/` es la pestaña Perfil, **sin autenticación**: no hay cuentas, servidor ni sincronización. El perfil (alias, frase, color del avatar y una de tres etiquetas) se valida en `profile.ts` y persiste solo en el dispositivo (`profile-store.ts`, clave `bosque-vivo/profile/v1`); un valor ausente o corrupto da el perfil por defecto y un fallo al escribir lo deja en memoria y lo dice. Nivel (`levels.ts`: Brote 0, Bronce 5, Plata 20, Oro 50 descubrimientos = especies del catálogo en la guía + recorridos) e historial (`activity.ts`) se derivan del Diario y no se guardan; la fecha de una insignia es la del dato que completó su meta. El historial suma además un logro de PRUEBA (`mock-achievements.ts`), rotulado «Prueba» en su fila, para ver el diseño hasta que existan logros reales. Rutas: `(tabs)/profile`, `profile/activity` y `profile/settings`.
- (Reemplazado el 04-11-2026, ver «catálogo desde la API») Especies tiene dos grupos (`Species.group`: `tree` | `fungus`) con rasgos propios: hoja y corteza para árboles; cuerpo fructífero y dónde crece para hongos. Los dos hongos (digüeñe y loyo) existen solo en el mock móvil (`catalog/mock-species.ts`); la API todavía no tiene hongos ni el campo de grupo.
- Piezas compartidas nuevas: `openSpecies(id)` (`catalog/open-species.ts`) para abrir la ficha; `SpeciesTags` (`catalog/species-tags.tsx`); `Grid` en `ui/components/` (cuadros del Diario e insignias); `stopIcons` y `AtlasMapLayers` con una sola definición.
- **Corrección:** las etiquetas «Provisional», la nota de estado taxonómico y «Validación: Pendiente» se derivan de `taxonomicStatus` y `provenance.status`; antes estaban fijas. Con el catálogo actual, todo provisional, se ven igual.
- **Corrección (web):** cada cuadro del Diario usa un id de gradiente único (`useId`); con el id repetido, todos los cuadros tomaban el velo del primero.
- Mapa: la cámara del recorrido sigue a `walkStep` desde un efecto, en lugar de moverse dentro de un updater de estado. `onSelect` debe seguir siendo estable: el mapa lo captura al crear los marcadores.
- Las siluetas de `species-art/` se calculan una vez por especie y se reutilizan. `useTheme()` devuelve una referencia estable. Colores sueltos pasaron a la paleta (`mapTint`, `scrim`, `limeTint`); se eliminaron íconos, tokens y claves de i18n sin uso.
- Verificado el 02-11-2026: `tsc --noEmit`, `expo lint` (0 avisos), `jest` (27 pruebas) y `expo export --platform web`. **No ejecutado:** prueba visual en dispositivo o navegador.

**Estado (02-11-2026, cámara de Identificar):**

- Identificar deja el estado «No implementado» y abre la cámara con `expo-camera` (`features/identify/identify-camera.tsx`): visor a pantalla completa, obturador, cambio de cámara delantera/trasera y estados de permiso (pedir, bloqueado → ajustes del sistema, cámara no disponible → Especies).
- **La foto no hace nada todavía:** en nativo se toma con `pictureRef: true` (queda en memoria, no crea archivo en caché) y se libera de inmediato; en web el data URI se descarta. Un aviso permanente y otro tras cada captura lo dicen. Sin confirmación de derechos ni de mayoría de edad, porque ninguna foto sale del dispositivo; ambas deben llegar antes de enviar una foto a `/identify`.
- La cámara solo se monta con la pestaña visible (`useIsFocused`): las pestañas inactivas siguen montadas y la mantendrían encendida.
- Plugin `expo-camera` en `app.json` con el texto del permiso de cámara y sin micrófono (`microphonePermission: false`, `recordAudioAndroid: false`). Requiere reconstruir el dev build.
- Verificado: `tsc --noEmit`, `expo lint`, `jest` (27 pruebas) y `expo export --platform web`. **No ejecutado:** prueba en dispositivo físico ni en navegador con cámara.

**Estado (04-11-2026, catálogo desde la API):** primera integración con el backend, solo lecturas públicas. Detalle por endpoint en `docs/api/migration/` (carpeta local, ignorada por git).

- `src/api/` existe: `client.ts` (`fetch` con tiempo límite de 15 s, `ApiError` con `kind`, `status`, `X-Correlation-ID` y `Retry-After`), `species.ts` (GET /species y GET /species/{id} → `Species` de dominio), `query-client.ts` y `schema.gen.ts`. Este último lo genera `npm run api:types` desde `docs/api/openapi.json` de la raíz, con `openapi-typescript` 7.13.0 por `npx`: su dependencia de pares pide TypeScript 5 y la app usa 6, por eso no se instala en el proyecto. El `openapi.json` del repo ya incluye los PRs #42/#43, que según el traspaso no están desplegados; el schema `Species` no cambió en ellos.
- TanStack Query 5.104.5 (`@tanstack/react-query`), con `QueryClientProvider` en `app/_layout.tsx`. Reintenta solo fallas pasajeras (red, tiempo agotado, 5xx salvo 501) y como mucho dos veces; las mutaciones no se reintentan. **Sin persistencia todavía:** el catálogo se pide de nuevo al abrir la app.
- URL de la API en `EXPO_PUBLIC_API_URL` (`.env.example` versionado; `.env.local` ignorado). Sin la variable, las lecturas fallan con `not_configured` y la pantalla lo dice; no hay URL por defecto en el código.
- `Species` (dominio) ahora refleja el schema de la API: `family`, `genus`, `acceptedName`, `synonyms`, `taxonomy` (GBIF), `morphology[]` con `traitSources` y `traitValidationStatus`, `nativeStatus`, `conservationStatus` y la procedencia completa (`redistribution`, `processing`). Desaparecen `group` y `traits`: la API no los tiene.
- Especies y su ficha muestran solo datos de la API. Se quitan los filtros Árboles/Hongos y la etiqueta de grupo; los hongos del mock dejan de aparecer. La ficha muestra los rasgos de `morphology` con sus fuentes enlazadas, una sección de Taxonomía (GBIF, sinónimos, origen y conservación sin dato) y la procedencia completa. La tarjeta usa el primer rasgo como resumen. Las fotos de referencia locales siguen igual (la API no entrega fotos).
- (Reemplazado el 04-11-2026, ver «ficha desde /taxa») La ficha usa `useSpeciesDetail` (GET /species/{id}) y muestra la versión del catálogo en caché mientras llega; un 404 se muestra como «no está en el catálogo», no como error. `useSpecies(id)` sigue buscando en el catálogo para los nombres del Mapa, Diario, Perfil y visor 3D, sin una petición por especie.
- Los errores se explican según la causa (`features/api-error-message.ts`): sin conexión, tiempo agotado, servidor caído, 429 con espera, URL sin configurar, con el código de soporte si vino. El Diario muestra el error del catálogo con «Reintentar», en vez de quedarse cargando; el Perfil todavía no (pendiente).
- CORS: el backend permite por defecto solo `http://localhost:3000`, así que en Expo web (`localhost:8081`) las lecturas fallarán como error de red hasta que backend agregue el origen. iOS/Android no se ven afectados.
- Identificar conserva su conversación de demostración: los rasgos de hoja, corteza y dónde mirar pasaron de `catalog/mock-species.ts` (eliminado) a `identify/demo-traits.ts`, rotulados como demostración. Los textos de hongos se conservan, pero hoy no se alcanzan, porque Identificar elige del catálogo de la API.
- `tsconfig.json` excluye `docs/`: los ejemplos del traspaso (`docs/api/ejemplos/*.ts`, locales) importan `firebase`, que no está instalado.
- Verificado el 04-11-2026: `tsc --noEmit`, `expo lint`, `jest` (87 pruebas, 12 suites; `fetch` simulado, sin red) y `expo export --platform web` (con `--max-workers 2`; con el valor por defecto el proceso murió por memoria en WSL). La URL de la API queda incrustada en el bundle. **No ejecutado:** petición real a producción desde la app, porque desde este equipo la conexión TLS a `api-bosquevivo.progarlabs.com` se corta durante el handshake; tampoco prueba visual en dispositivo ni navegador. La respuesta de `/species` se comprobó corriendo el backend en local con `TestClient`.

**Estado (04-11-2026, ficha desde /taxa):** la ficha de especie deja `GET /species/{id}` y usa `GET /taxa/{id}` y `GET /taxa/{id}/conservation`. La lista sigue con `GET /species`. Detalle en `docs/api/migration/GET_taxa_id.md` y `GET_taxa_id_conservation.md`.

- Nuevo dominio `Taxon` y `RegionalConservation` (`src/domain/taxon.ts`), con conversión en `src/api/taxa.ts`. Hooks `useTaxon` y `useTaxonConservation` en `features/catalog/use-taxon.ts`: dos consultas independientes, y si falla la conservación, solo esa sección lo dice. Un 404 sigue mostrándose como «no está en el catálogo». Se eliminaron `fetchSpecies` y `useSpeciesDetail`.
- La ficha (`features/catalog/species-detail.tsx`) recibe un `Taxon`. Muestra descripción, rasgos con su estado de validación, hábitat, distribución y ecología, presencia en Puyehue (evidencia CONAF a escala de parque, sin coordenadas), conservación RCE, taxonomía, fotos con crédito, fuentes por tipo, limitaciones y estado de identificación con foto. Cada bloque se omite sin dato, salvo Conservación, que dice lo que falta. Cabecera: etiqueta de grupo y, si la taxonomía no está contrastada, «Taxonomía en revisión».
- Fotos: la cabecera usa la primera foto remota de la API (Wikimedia o iNaturalist); si no hay o falla (`onError`), la local de referencia; si tampoco, la silueta. El crédito de cada foto es visible.
- Conservación: `conservationSummary` (`features/catalog/taxon.ts`) no elige una categoría única cuando Los Ríos y Los Lagos difieren (p. ej. la güiña: VU y NT); sin registro RCE no se dice «no amenazada». `rceCategory()` en el i18n nombra las categorías.
- `identify/demo-traits.ts`: se quitó «comestible» del digüeñe y el loyo, porque el backend declara que Bosque Vivo nunca ofrece consumo ni comestibilidad.
- Verificado el 04-11-2026: `tsc --noEmit`, `expo lint`, `jest` (97 pruebas, 14 suites) y `expo export --platform web --max-workers 2`. El mapeo se contrastó con las respuestas reales de los 20 taxones (`TestClient` sobre `services/api`), mediante una prueba temporal que no quedó en el repo. **No ejecutado:** prueba contra producción ni prueba visual en dispositivo.

## Capas y reglas

1. **`src/api/`** es el único lugar que conoce el JSON de la API. Expone funciones que devuelven tipos de `src/domain/` o un error tipado. La UI nunca importa `schema.gen.ts`.
2. **`src/domain/`** usa el lenguaje del [glosario](GLOSSARY.md), con los nombres en inglés de su línea _En código_. Un Candidato nunca se convierte por sí solo en la especie de una Observación: la persona la elige.
3. **`src/map/`** recibe datos ya resueltos como props serializables y devuelve eventos (p. ej. observación seleccionada). No hace peticiones HTTP propias, para evitar CORS dentro del WebView y no duplicar el cliente. Solo importa TypeScript puro (`@/domain/geo`) y tipos: nada que cargue React Native, ni `@/ui`.
4. **`src/ui/`** no importa `features/` ni `i18n`: los textos llegan por props. Los colores se toman de la paleta (`useTheme().color`), no se escriben en los componentes.
5. **Estado compartido en memoria** solo con `createMemoryStore`; los hooks de datos devuelven `QueryResult`, la misma forma que TanStack Query, para cambiar la fuente sin tocar las pantallas.
6. **Credenciales**: la capa `api/` reserva un punto para inyectar credenciales cuando BV-09 defina la autenticación. Ninguna clave de Meta ni de proveedor privado existe en la app; las variables `EXPO_PUBLIC_*` son públicas.

## Estados visibles

Cada vista distingue estos estados, con texto y no solo con color:

| Estado | Origen | Presentación |
| --- | --- | --- |
| Provisional | `taxonomic_status: provisional` | Etiqueta en ficha y lista. |
| Modo demostración | `provider: mock` en una identificación | Banner: imagen recibida sin inferencia; no hay evidencia de IA. |
| Abstención | `status: insufficient_evidence` | Sugerir otra toma; no se muestra como error. |
| Estimado | Altura de copa CHMv2 | Rótulo «estimada», unidad en metros, fuente y fecha; factor de exageración vertical si existe. |
| No configurado | 503 por falta de configuración, fuente `not_configured` | Explica qué falta; no simula datos. |
| No implementado | 501 | Explica que la capacidad está pendiente. |
| Sin conexión | Error de red | Muestra caché con su fecha o pide conexión; nunca se convierte en abstención. |
| Datos en caché | Catálogo persistido | Fecha de la última actualización. |

## Manejo de errores HTTP

| Respuesta | Interpretación en la app |
| --- | --- |
| 413 | La imagen supera 10 MiB tras recodificar: reducir y reintentar (no debería ocurrir). |
| 415 | Formato o contenido no coincide: mensaje sobre el formato. |
| 422 | Validación: confirmaciones faltantes, imagen inválida, `species_id` fuera del catálogo o geometría inválida. El cuerpo puede ser un texto (`HTTPException`) o una lista de errores de Pydantic; la capa `api/` normaliza ambos. |
| 501 | No implementado (Meta pendiente, CHMv2 sin raster). |
| 503 | No configurado o no disponible (Meta sin clave, PostGIS caído). |
| Red / timeout | Sin conexión; los borradores quedan intactos. |

Un error nunca se transforma en un resultado de identificación.

## Atlas 2D y 3D

- **2D** es la vista por defecto y siempre está disponible: mapa base vectorial, observaciones como puntos con atribución visible y lista textual equivalente.
- **3D** es un interruptor que activa el terreno (fuente `raster-dem`) e inclina la cámara. MapLibre usa una sola fuente de terreno, por lo que la superficie terreno + altura de copa (DSM) la compone el backend ([P-01](CONTRATOS_API.md)).
- **Cadena de degradación**: superficie terreno + copa → terreno + imagen satelital → 2D. Cada nivel indica qué fuentes usa.
- La altura de copa se representa como parte de la geometría 3D; si hay exageración vertical, se rotula el factor junto al mapa y en la leyenda con fuente, fecha y la aclaración de que es una estimación.
- El mapa no es una guía de rutas ni garantía de seguridad de senderos; ningún encuadre se presenta como límite oficial.

## Conectividad

La app **tolera desconexión**, no es offline-first:

- El catálogo se persiste y se muestra con su fecha.
- Los borradores viven en SQLite y se envían manualmente, con reintento.
- La identificación exige red y lo dice antes de capturar.
- **Stretch 1**: cola de sincronización automática de borradores y precarga del catálogo. Requiere una clave de idempotencia en la API para no duplicar observaciones (P-06).
- **Stretch 2** (solo documentado): mapa offline del área de Puyehue; depende de que la licencia del proveedor de teselas permita caché y de cómo se resuelva en el WebView.

## Diseño

El lenguaje visual vigente está en [DESIGN.md](../DESIGN.md) y se implementa con los tokens de `src/ui/tokens/` (color, tipografía, espaciado, radios, elevación, movimiento) y las primitivas de `src/ui/components/`. [DESIGN_PRINCIPLES.md](../../../docs/product/DESIGN_PRINCIPLES.md) y [DESIGN_SYSTEM.md](../../../docs/product/DESIGN_SYSTEM.md) son insumo, no decisión. Requisitos de accesibilidad no negociables: etiquetas accesibles, objetivos táctiles amplios, contraste suficiente, texto escalable, anuncios de carga y error para lectores de pantalla, respeto de movimiento reducido y alternativa textual al mapa.
