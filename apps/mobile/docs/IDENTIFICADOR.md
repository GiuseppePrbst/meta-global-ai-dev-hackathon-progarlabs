# Identificador de árboles del teléfono

Versión 25-12-2026. Clasifica una foto sin conexión, sin enviarla a ninguna parte. Conoce los ocho árboles del catálogo: coigüe, coigüe de Magallanes, lenga, ulmo, olivillo, tineo, tepa y mañío de hojas cortas. Su resultado es siempre una **sugerencia sin confirmar**, y la app lo dice.

## Cuánto acierta

Medido con 4.682 fotos de 396 autores, con la misma preparación de imagen y el mismo modelo de 8 bits que usa el teléfono. Cada foto la evalúa una versión que no vio ninguna foto de ese autor.

| Al fotografiar… | Resultado |
| --- | --- |
| Uno de los ocho árboles (2.050 fotos) | Acierta 58 %, se abstiene 41 %, sugiere otro árbol 1,4 % |
| Otra planta, hongo o animal (2.632 fotos) | Lo rechaza 98,2 %; en 1,8 % sugiere por error un árbol del catálogo |
| Cuando sí sugiere un árbol | Es el correcto 94 % de las veces, con esta mezcla de fotos |

| Árbol | Fotos | Acierta | Sugiere otro | Se abstiene |
| --- | --- | --- | --- | --- |
| Mañío de hojas cortas | 79 | 70 % | 0 % | 30 % |
| Tineo | 164 | 68 % | 0 % | 32 % |
| Olivillo | 296 | 67 % | 0,3 % | 33 % |
| Lenga | 527 | 65 % | 0,9 % | 34 % |
| Tepa | 110 | 56 % | 0 % | 44 % |
| Ulmo | 173 | 55 % | 1,7 % | 43 % |
| Coigüe de Magallanes | 344 | 53 % | 3,8 % | 44 % |
| Coigüe | 357 | 39 % | 1,7 % | 60 % |

Los errores se concentran en parientes parecidos que la app no conoce: laurel (19 % de sus fotos), coigüe de Chiloé (17 %), roble (9 %) y ñirre (9 %). El detalle está en [`metrics.json`](../modules/tree-classifier/training/metrics.json).

**Límites.** Las fotos y sus nombres vienen de iNaturalist: son de aficionados y especialistas, no una verificación propia en terreno. El umbral de aceptación (0,8) se eligió mirando esta misma medición. No se ha probado con fotos tomadas para este fin en Puyehue, ni en plántulas o árboles sin hojas. El puntaje interno no es una probabilidad calibrada y por eso no se muestra.

## Cómo funciona

1. `PhotoTensor.kt` endereza la foto, recorta el centro y la reduce a 224 × 224.
2. La red base [BioCLIP](https://huggingface.co/imageomics/bioclip) (MIT), convertida a 8 bits, la resume en 512 números.
3. Una capa lineal entrenada aquí la compara con 46 grupos: los ocho árboles y 38 más, entre especies que conviven o se confunden con ellos, plantaciones, aves, insectos, hongos y musgos. Los 38 se suman como «otra cosa».
4. `local-identifier.ts` sugiere el árbol solo si supera el umbral de `model.json`; si no, se abstiene. Menciona otros que tampoco se descartan.

## Datos

[`photos.csv`](../modules/tree-classifier/training/photos.csv) registra especie, autor, licencia y enlace de cada foto. Son observaciones de iNaturalist obtenidas mediante GBIF el 25-12-2026, solo CC0 1.0 o CC BY 4.0. El repositorio no contiene las fotos ni los pesos de la red base, y ningún dato de Hepta se usó.

## Reproducir

```bash
cd modules/tree-classifier/training
pip install --extra-index-url https://download.pytorch.org/whl/cpu -r requirements-train.txt
python train.py CARPETA_DE_CACHE   # descarga, mide y escribe head.npz y metrics.json (~10 min en 4 núcleos)
python build_model.py              # genera el modelo que lleva la app
```

Para sumar un árbol al catálogo: agregar sus fotos a `photos.csv`, su id a `labels` en `model.json` antes de `other`, y volver a entrenar.
