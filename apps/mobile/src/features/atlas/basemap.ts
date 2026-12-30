// Mapas base del Atlas (licencias y condiciones en docs/DATASET_LICENSES.md).
// Módulo de TypeScript puro: también lo importa el DOM component del mapa.

export type Basemap = 'satellite' | 'osm';

/** El Atlas abre con la imagen satelital. */
export const DEFAULT_BASEMAP: Basemap = 'satellite';

export const OSM_COPYRIGHT = 'https://www.openstreetmap.org/copyright';
// Fecha de consulta del registro de OpenStreetMap en docs/DATASET_LICENSES.md.
export const OSM_ACCESSED = '2026-10-27';

// Mosaico Sentinel-2 cloudless de EOX en Web Mercator (WMTS GoogleMapsCompatible, matriz `g`). Se usa la
// edición 2016-2017 porque es la única con licencia CC BY 4.0; las posteriores son CC BY-NC-SA y no
// permiten uso comercial. Resolución nativa ~10 m, que en la latitud de Puyehue equivale a z14; más cerca
// MapLibre amplía la tesela de z14 en vez de pedir otras.
export const EOX_TILES = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg';
export const EOX_MAX_ZOOM = 14;
export const EOX_LICENSE_URL = 'https://s2maps.eu';
// Fecha de consulta del registro de EOX en docs/DATASET_LICENSES.md.
export const EOX_ACCESSED = '2026-12-25';

/** Atribución que cada proveedor pide a la vista sobre el mapa. */
export const ATTRIBUTION: Record<Basemap, { text: string; url: string }> = {
  osm: { text: '© OpenStreetMap', url: OSM_COPYRIGHT },
  satellite: { text: 'Sentinel-2 cloudless – s2maps.eu by EOX (Copernicus Sentinel 2016 y 2017)', url: EOX_LICENSE_URL },
};
