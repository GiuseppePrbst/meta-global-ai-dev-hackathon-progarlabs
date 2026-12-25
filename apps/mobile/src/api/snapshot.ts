import snapshot from '@/data/snapshot.json';

// Copia del Knowledge Atlas incluida en la app: las mismas respuestas de la API (ruta → cuerpo),
// generadas por scripts/export_mobile_snapshot.py. Con ella el catálogo, las fichas, el parque, los
// senderos y Wilo funcionan sin señal, que es lo normal dentro del parque.

const responses: Record<string, unknown> = snapshot;

/** Cuerpo de una respuesta incluida en la app; `undefined` si esa ruta no está. */
export function bundledResponse(path: string): unknown {
  return Object.hasOwn(responses, path) ? responses[path] : undefined;
}

const TAXON_PATH = /^\/taxa\/([^/]+)$/;

/** Ids de todos los taxones incluidos, también los que no están en el catálogo de árboles. */
export const bundledTaxonIds: string[] = Object.keys(responses).flatMap((path) => TAXON_PATH.exec(path)?.[1] ?? []);
