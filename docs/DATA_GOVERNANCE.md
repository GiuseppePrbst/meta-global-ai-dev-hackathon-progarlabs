# Gobernanza de datos

Estado: 27 de octubre de 2026. Se aplica al código, fixtures, fotografías, coordenadas, máscaras, modelos, evaluaciones, capturas y logs. Giuseppe es el responsable funcional propuesto de validación científica; toda publicación requiere además comprobar derechos.

## Clasificación y límites

| Clase | Ejemplos | Tratamiento |
| --- | --- | --- |
| PUBLIC_VERIFIED | Datos con recurso, versión, licencia y atribución verificadas | Incorporar solo la porción necesaria, con manifiesto y límites científicos. |
| SYNTHETIC | Fixtures creados para pruebas | Rotular explícitamente; no presentarlos como observaciones, mediciones, rutas o predicciones reales. |
| PENDING | Especies candidatas, fotos o recursos sin validación completa | No redistribuir contenido de terceros ni usar como verdad de evaluación. Conservar referencias y estado pendiente. |
| RESTRICTED | Imágenes georreferenciadas, LiDAR, infraestructura y derivados de proyectos Hepta Insights | Fuera del repositorio **y de todos los worktrees**. No descargar, transferir, procesar externamente ni publicar sin autorización específica. |

La regla inicial del bootstrap no autorizaba datos Hepta. La excepción específica del
30-10-2026, descrita abajo, permite fotos/videos seleccionados en Meta Standard Mode.
Sigue prohibido subirlos a GitHub, incluirlos en datasets públicos o capturas, exponer
coordenadas de infraestructura, crear derivados publicables o publicar pesos derivados.
Una autorización de lectura no equivale a entrenamiento, redistribución o envío a terceros;
la excepción no amplía otros recursos ni proveedores.

## Admisión de un recurso

Para material RESTRICTED autorizado, conservar manifiestos, hashes, URLs y evidencia de
sesión **solo en almacenamiento privado**: no seguir la opción de manifiesto versionado.

Antes de descargar o integrar, registrar en `docs/DATASET_LICENSES.md` o en un manifiesto versionado junto al dataset:

1. Nombre e identificador, proveedor, URL y fecha de consulta/adquisición.
2. Versión/fecha del producto, licencia exacta y enlace a sus términos.
3. Atribución exigida y condiciones de redistribución/uso comercial.
4. Clasificación, área/periodo cubierto, resolución y limitaciones.
5. Procesamiento aplicado, sistema de coordenadas y hash del archivo cuando exista.
6. Responsable y estado de validación; evidencia de autorización si corresponde.

La disponibilidad pública de una web o API no concede automáticamente derechos sobre textos, fotografías o cada registro. Verificar cada licencia de GBIF/WFO y cada producto chileno; evitar CC BY-NC en un producto comercial sin permiso suficiente. No se copia contenido botánico descriptivo ni fotografía de terceros en el bootstrap.

## Fotografías y observaciones

El usuario debe tener derechos y consentir el procesamiento antes de una futura llamada real. Eliminar EXIF y datos personales innecesarios antes de salir del dispositivo; no inferir consentimiento de una carga local. Las coordenadas son opcionales y no deben incorporarse a logs. No almacenar archivos de fotografías ni enviar contenido a terceros en el modo mock. No diseñar la integración Meta para menores de 18 años.

Las observaciones de desarrollo deben distinguir procedencia, especie sugerida, validación humana y ubicación. Una sugerencia del modelo no confirma una especie; un punto sintético no confirma presencia en Puyehue. Antes de despliegue público deben definirse retención, borrado, autenticación, consentimiento y generalización de ubicaciones sensibles.

## Geoespacial y evaluación

CHMv2 estima altura de copa; no es una medición directa ni una tasa anual de crecimiento. Registrar versión, fechas de imágenes, unidades, CRS, nodata, cobertura y transformaciones. Procesar ventanas pequeñas de COG/STAC cuando corresponda; no descargar rasters globales durante el bootstrap. Separar muestras de entrenamiento, selección y evaluación, con derechos verificables.

## Publicación

Revisar archivos staged antes de **cada** commit/push: nombres, contenido, diffs, secretos y datos restringidos. Los controles automáticos reducen errores pero no reemplazan la revisión. Nunca incluir `.env`, claves ni resultados privados en logs de CI. Si se encuentra material restringido, detener la publicación, limitar el acceso y avisar al titular; no reescribir historia pública sin coordinar respuesta al incidente.

Fuentes y estado de licencias: [DATASET_LICENSES.md](DATASET_LICENSES.md). Política operativa: [SECURITY.md](SECURITY.md). Ningún manifiesto equivale a una autorización nueva.

## Excepción limitada comunicada el 27-10-2026

El usuario autorizó durante la sesión procesamiento local de fotografías Hepta, sin
publicación. El permiso no cambia la clasificación RESTRICTED, no autoriza transferencia
a Meta/otros proveedores, entrenamiento ni redistribución de fotos/metadatos/derivados.
Cualquier copia permitida debe permanecer fuera del repositorio y de sus worktrees.
Se comprobó acceso de lectura a esquema con Azure/OneLake; no se descargaron fotos.
Antes de ampliar uso se requiere autorización específica del titular. La declaración
del usuario queda como evidencia de sesión, no como una licencia pública del dataset.

## Alcance comunicado para esta misión de contexto

El usuario confirmó autorización de procesamiento y entrenamiento LOCAL con fotos Hepta,
sin publicación ni envío a Meta. Pesos, anotaciones y derivados permanecen privados fuera
de repositorios/worktrees; no se amplía a otros datos. No se accedió a Fabric/Hepta ni se
entrenó durante este incremento. No hay conjunto humano etiquetado. Los libros/PPTX no
se redistribuyen ni se convierten en dataset; imágenes externas requieren permiso específico.

## Demo del 29-10-2026

Observaciones en modo demo privadas por identidad: solo propietario puede leer/borrar;
heredadas sin dueño no se publican. Se omiten después de 30 días configurables; purga física
debe operarse explícitamente. Rollback de propiedad bloqueado si queda información privada.
La precisión es declarada, opcional y no se infiere de EXIF. No hay almacenamiento de fotos.
Recibos públicos contienen solo hashes/conteos/estadísticas de fuentes autorizadas, no
geometrías fuente con redistribución pendiente, fotos, credenciales ni atributos de infraestructura.
Prueba Meta nueva autorizada: solo dibujo sintético, dos llamadas, máximo USD 1.

## Expediciones y voz, 29-10-2026

La autorización histórica de USD 1 no habilita llamadas nuevas. Este incremento no envía
material real a Meta ni accede a Hepta/Fabric. No se descargan fotografías, video, LiDAR ni
checkpoints; datos privados y derivados permanecen fuera del checkout/worktrees.

Capturas/evidencia son privadas por identidad. Coordenada opcional con consentimiento,
ninguna salida pública, incluso para especies cuya conservación esté pendiente. Las fotos
se re-encodean en memoria sin metadata; el resultado textual se retiene hasta 30 días
configurables. Audio WAV validado y limpiado es efímero; el framework puede usar spool
temporal, que se cierra al terminar. No se persiste audio/transcripción/historial del guía.
DELETE propio elimina captura/observación y evidencia; hay eliminación de evidencia sin
captura. La purga física exige mantenimiento explícito. [Política exacta](CAPTURE_DOMAIN.md).

El guía requiere permiso explícito de procesamiento externo. Solo transmite la pregunta y
contexto permitido resumido; no recibe geometrías, coordenadas ni atributos crudos. Progreso
personal se resume a conteos. Fuentes de rutas/observaciones públicas ausentes no se inventan.
Los resúmenes morfológicos son hechos breves con referencias, sin fotos ni textos extensos
de terceros; `source_checked` no acredita revisión de campo. [Derechos](DATASET_LICENSES.md).

## Excepción específica — SAM API Visual Lab, 30-10-2026

El usuario autorizó expresamente descargar, preparar y enviar las fotos/videos
seleccionados a Meta Model API en Standard Mode, y almacenar resultados privados.
Actualiza la restricción anterior solo para esta misión. No autoriza publicación,
entrenamiento, LiDAR ni proveedores adicionales. Medios, máscaras, hashes vinculables,
URLs, file_id, atributos, logs y reportes detallados quedan fuera de Git/worktrees/CI.
El consentimiento de sesión no crea licencia pública ni sustituye contratos del titular.

Nuevo presupuesto máximo USD 1 confirmado en sesión; ledger acumulado persistente,
sin reembolsos ni nuevas llamadas después de agotar reservas. Files con TTL de una hora
más DELETE en finally: tres uploads, tres acuses de eliminación. Standard no equivale a
ZDR; no se garantiza un plazo universal de retención operativa. Informe publicable solo
agregado y código genérico: [SAM API research](META_SAM_API_RESEARCH.md).

## Inspección visual directa y campaña Meta USD 50 — 30-10-2026

El propietario del proyecto autorizó expresamente que Claude Opus 5.5 y los demás agentes
locales de ProGarLabs abran, visualicen e inspeccionen las fotos y videos Hepta de esta
investigación, con procesamiento multimodal Claude/Anthropic. Esto sustituye la regla de
la misión previa que impedía al agente ver los medios y le exigía usar descripciones de
Muse. Quedan cubiertos: descarga desde Hepta Insights/Fabric/OneLake, preparación, recortes,
overlays, selección de objetos y anotaciones asistidas (registrando quién revisó), y
procesamiento con Meta Model API (Standard Mode, Files con expiración y DELETE) dentro del
presupuesto acumulado de USD 50.

Se mantiene sin cambios: no hay publicación ni versionado de medios, frames, máscaras,
overlays ni derivados Hepta; no se usan en CI; no se exponen credenciales, URLs firmadas,
IDs de cliente ni coordenadas de infraestructura; no se entrenan modelos; no hay Contributor
Mode. Las anotaciones de un agente se etiquetan como tales y no equivalen a validación de un
especialista humano. No se infieren distancias a conductores desde RGB. Limitación externa
que no depende del proyecto: lo que el agente visualiza se procesa en la infraestructura de
Anthropic, igual que lo enviado a Meta se procesa en la de Meta, según sus términos.

## Ecosistema, RCE y piloto Puyehue — 31-10-2026

Reglas que añade la [visión de ecosistema](PRODUCT_VISION_ECOSYSTEM.md):

- **Nómina RCE.** El XLSX oficial (SHA-256 `1a1dadba…607d`) se guarda fuera de Git: el
  portal no publica condiciones de redistribución. Un extracto mínimo solo se versiona con
  autorización registrada ([RCE](RCE_CONSERVATION_2026.md#gobernanza)).
- **Conversiones prohibidas:**
  - una categoría RCE no se convierte en observación;
  - una distribución regional no se convierte en coordenada;
  - una especie predominante en un polígono no se convierte en árbol individual;
  - una predicción de IA no se convierte en verificación;
  - una captura privada no se convierte en registro público.
- **Fauna sensible.** Sin ubicaciones precisas públicas de nidos, madrigueras ni especies
  vulnerables.
- **Hongos.** Sin consumo, comestibilidad ni recolección.
- **Senderos.** Sin rutas no oficiales ni recomendaciones de ingreso a zonas restringidas.
- **Hepta y Puyehue.** El material Hepta no se asocia al Parque Nacional Puyehue ni
  demuestra origen en él, y su uso en investigación no autoriza vuelos de dron en el parque
  (prohibidos sin autorización de CONAF).
- **Imagen conceptual de UX.** Aportada en el encargo, no se versiona sin revisar sus
  derechos.

## Entrenamiento con fotos y videos Hepta — 30-12-2026

La dirección del proyecto pidió retirar la prohibición de entrenar modelos con las fotos y
videos Hepta autorizados. Reemplaza solo esa frase en las secciones del 30-10-2026. El
entrenamiento es privado: medios, anotaciones, derivados y pesos quedan fuera de Git,
worktrees y CI, y no se publican. No se amplía a LiDAR ni a imágenes aéreas de terceros.
Las evaluaciones siguen separando los datos de entrenamiento de los de prueba.
