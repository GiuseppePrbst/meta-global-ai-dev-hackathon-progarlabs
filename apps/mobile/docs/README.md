# App móvil Bosque Vivo Chile: documentación

Estado 25-12-2026: **beta para Android**. La app funciona completa en el teléfono: atlas incluido, Wilo con respuestas citadas, identificador de ocho árboles sin conexión y diario que se conserva ([ADR 0004](adr/0004-inteligencia-en-el-telefono.md)). Donde un documento anterior a esa fecha la contradiga, vale el ADR 0004.

| Documento | Contenido |
| --- | --- |
| [../PRODUCT.md](../PRODUCT.md) | Registro de producto para trabajo de diseño: usuarios, propósito, restricciones, marca y accesibilidad |
| [PLAN.md](PLAN.md) | Objetivo, alcance por prioridad, cronograma 28-oct → 4-nov, bloqueos y riesgos |
| [ARQUITECTURA.md](ARQUITECTURA.md) | Stack, estructura, convenciones de nombres, capas, estados visibles, errores, Atlas 2D/3D y conectividad |
| [CONTRATOS_API.md](CONTRATOS_API.md) | Endpoints consumidos, mapeo a dominio y brechas/propuestas de contrato |
| [PRIVACIDAD_Y_CONSENTIMIENTO.md](PRIVACIDAD_Y_CONSENTIMIENTO.md) | Confirmaciones, fotografías, ubicación, datos locales y terceros |
| [IDENTIFICADOR.md](IDENTIFICADOR.md) | Cómo se entrenó el identificador del teléfono, cuánto acierta y sus límites |
| [DISTRIBUCION.md](DISTRIBUCION.md) | Cómo se genera, prueba y firma el APK, y qué implica distribuirlo |
| [PRUEBAS.md](PRUEBAS.md) | Niveles de prueba, casos mínimos y registro de ejecución |
| [OPCIONAL_INTERACCION_POR_VOZ.md](OPCIONAL_INTERACCION_POR_VOZ.md) | Funcionalidad opcional fuera de la demo, con recomendación |
| [GLOSSARY.md](GLOSSARY.md) | Lenguaje del dominio; propuesto para promoverse a la raíz |
| [adr/](adr/) | Decisiones difíciles de revertir |

## Decisiones clave

- La app Expo es el cliente de la demo competitiva; la web queda como banco de pruebas ([ADR 0001](adr/0001-app-movil-como-cliente-de-la-demo.md)).
- El Atlas usa MapLibre GL JS en un Expo DOM component para tener 2D siempre y 3D opcional ([ADR 0002](adr/0002-atlas-con-maplibre-gl-js-en-dom-component.md)).
- La foto se analiza en el teléfono y se borra; la app no usa la ubicación ([privacidad](PRIVACIDAD_Y_CONSENTIMIENTO.md)).
- Rutas, componentes, vistas y demás identificadores del código van en inglés; los textos de la interfaz, en español desde `src/i18n/es-CL.ts` ([convenciones de nombres](ARQUITECTURA.md#convenciones-de-nombres)).
- Todo menos el fondo del mapa funciona sin conexión; sin cuentas ni telemetría de terceros.

## Responsables

José lidera la responsabilidad funcional de la app; Giuseppe la de API, GIS y modelos. Todas las personas pueden colaborar en cualquier módulo.
