---
status: accepted
fecha: 2026-12-25
---

# La beta funciona completa en el teléfono, sin servicio en línea

La demostración pública con Meta terminó el 10-11-2026 y cada consulta tiene costo. En el bosque, además, no suele haber señal. La beta de Android resuelve todo en el dispositivo:

- **Atlas:** la app lleva una copia de lo que publica la API (`src/data/snapshot.json`, generada por `scripts/export_mobile_snapshot.py`; CI falla si se desactualiza).
- **Wilo:** un motor de reglas (`src/features/wilo/local-guide.ts`) reconoce la especie y el tema de la pregunta, responde con frases literales de la ficha y muestra la fuente. Si la ficha no lo dice, lo reconoce y no completa.
- **Identificar:** un clasificador con ONNX Runtime (`modules/tree-classifier`) que conoce los ocho árboles del catálogo y se abstiene ante la duda. Datos, medición y límites en [IDENTIFICADOR.md](../IDENTIFICADOR.md).

## Opciones consideradas

- **Reabrir el servicio de Meta:** conversación más natural y más especies posibles, pero con costo por uso, conexión obligatoria y fotos fuera del teléfono.
- **Un modelo de lenguaje en el teléfono:** varios GB y riesgo de respuestas inventadas, justo lo que Wilo promete no hacer.
- **Motor de reglas y clasificador propios (elegida):** sin costo por uso, privado y sin conexión.

## Consecuencias

- Wilo entiende preguntas sobre las fichas, no una conversación abierta.
- El modelo agrega unos 90 MB a la app.
- El servicio en línea no se elimina. `src/features/wilo/ask-wilo.ts` y `src/features/identify/use-identify.ts` son los únicos puntos que eligen entre el teléfono y la API, con `EXPO_PUBLIC_WILO_LIVE` y `EXPO_PUBLIC_IDENTIFY_LIVE`.
- El identificador solo está compilado para Android.
- Se retira el visor 3D ([ADR 0003](0003-visor-3d-con-three-js-en-dom-component.md)): solo mostraba un trofeo de prueba con licencia sin confirmar.
