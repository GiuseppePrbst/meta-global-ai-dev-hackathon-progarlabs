'use dom';

import 'maplibre-gl/dist/maplibre-gl.css';

import { type DOMImperativeFactory, type DOMProps, useDOMImperativeHandle } from 'expo/dom';
import type { JSONValue } from 'expo/build/dom/dom.types';
import type { Map as MapLibreMap, Marker, RasterLayerSpecification, StyleSpecification } from 'maplibre-gl';
import { useEffect, useRef } from 'react';

import { type GeoBounds, type GeoPoint, pointInPolygon } from '@/domain/geo';
import { type Basemap, EOX_MAX_ZOOM, EOX_TILES } from '@/features/atlas/basemap';

// MapLibre GL JS dentro de un Expo DOM component (ADR 0002). Recibe datos ya resueltos como props
// y no hace peticiones a la API; solo pide teselas del mapa base.
// El límite del parque no usa una fuente GeoJSON: se procesaría en el Web Worker de MapLibre y, si el
// worker no arranca dentro del WebView, el evento `load` nunca llega. Los marcadores son HTML y el
// límite es un SVG que se reproyecta cuando la cámara se mueve. Los senderos no se dibujan: el atlas no
// tiene su trazado, y uno inventado bajo un nombre real sería peligroso en terreno.
// Este archivo no importa `@/ui` ni nada que cargue React Native: el DOM component no puede; solo
// módulos de TypeScript puro como `@/domain/geo`, y tipos.

export type AtlasMapStatus = 'ready' | 'tile-error' | 'failed';

/** Etapa del Atlas: parques vistos de lejos, un parque abierto o la lista de sus senderos. */
export type AtlasStage = 'parks' | 'park' | 'trails';

export interface AtlasMapHandle extends DOMImperativeFactory {
  fitFrame(): void;
  /**
   * Encuadra la etapa dada: `(etapa, insetInferior, caja)`. El inset es el alto de la tarjeta recién
   * medida; la caja, la del parque que se encuadra, para no depender de que las props ya hayan llegado.
   */
  frame(...args: JSONValue[]): void;
}

export type AtlasMapColors = {
  ground: string;
  tint: string;
  accent: string;
  onAccent: string;
};

export type AtlasMapPark = { id: string; shortName: string; boundary: GeoPoint[]; bounds: GeoBounds; labelPoint: GeoPoint };

type AtlasMapProps = {
  ref: React.Ref<AtlasMapHandle>;
  colors: AtlasMapColors;
  reducedMotion: boolean;
  stage: AtlasStage;
  parks: AtlasMapPark[];
  /** Parque abierto en las etapas `park` y `trails`. */
  parkId: string | null;
  basemap: Basemap;
  /** Espacio que tapan la cabecera y la tarjeta inferior, para encuadrar lo que queda visible. */
  insets: { top: number; bottom: number };
  onStatus: (status: AtlasMapStatus) => void;
  /** Tocar un parque (polígono o etiqueta); `null` al tocar fuera del parque abierto. */
  onSelectPark: (id: string | null) => void;
  dom?: DOMProps;
};

// Encuadre del rango de coordenadas publicado por CONAF, no límites oficiales del parque (docs/SOURCES.md).
const PUYEHUE_FRAME: GeoBounds = [
  [-(72 + 20 / 60), -(40 + 57 / 60)],
  [-(71 + 50 / 60), -(40 + 25 / 60)],
];

// Vista de parques: de lejos, con lagos y volcanes del entorno como referencia. La entrada parte aún
// más lejos, sobre el sur de Chile, y vuela hasta ella.
const OVERVIEW_ZOOM = 7.7;
/** Grados alrededor del parque que muestra la vista de parques. */
const OVERVIEW_MARGIN = 0.45;
const OVERVIEW_MAX_ZOOM = 8.2;
const INTRO_CENTER: [number, number] = [-71.6, -39.2];
const INTRO_ZOOM = 4.6;

// Teselas OSM oscurecidas: se invierte el brillo y se devuelve el tono, y una veladura verde las
// lleva al bosque nocturno.
const osmPaint: NonNullable<RasterLayerSpecification['paint']> = {
  'raster-saturation': -0.6,
  'raster-contrast': 0.3,
  'raster-brightness-min': 0.72,
  'raster-brightness-max': 0.035,
  'raster-hue-rotate': 180,
};

// El bosque de Puyehue en Sentinel-2 es muy oscuro (mediana ~6 % de brillo). `raster-contrast` estira
// alrededor del gris medio y lo hunde en negro, y `raster-brightness-*` no puede aclarar; por eso la
// imagen satelital se realza con un filtro CSS sobre el canvas: primero aclara y después contrasta.
// Valores elegidos comparando teselas reales del parque (02-11-2026).
const SATELLITE_FILTER = 'brightness(1.7) contrast(1.25) saturate(1.1)';

// Teselas de 256 px declaradas como 128: MapLibre pide un nivel más de detalle (hasta EOX_MAX_ZOOM) y
// las muestra a la mitad, más nítidas en pantallas de alta densidad, a cambio de cuatro veces más teselas.
const SATELLITE_TILE_SIZE = 128;

// Veladura verde sobre cada mapa base: fuerte sobre OSM, apenas un tono sobre la imagen satelital.
const tintOpacity: Record<Basemap, number> = { osm: 0.3, satellite: 0.12 };

/** Aire bajo el encuadre: la atribución del mapa flota sobre la tarjeta y no debe tapar el parque. */
const ATTRIBUTION_CLEARANCE = 52;

const visibility = (on: boolean) => (on ? 'visible' : 'none');

// Ambos mapas base viven en el estilo y el interruptor solo cambia su visibilidad; una capa oculta no
// pide teselas.
function mapStyle(colors: AtlasMapColors, basemap: Basemap): StyleSpecification {
  return {
    version: 8,
    sources: {
      osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19 },
      satellite: { type: 'raster', tiles: [EOX_TILES], tileSize: SATELLITE_TILE_SIZE, maxzoom: EOX_MAX_ZOOM },
    },
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': colors.ground } },
      { id: 'osm', type: 'raster', source: 'osm', paint: osmPaint, layout: { visibility: visibility(basemap === 'osm') } },
      { id: 'satellite', type: 'raster', source: 'satellite', layout: { visibility: visibility(basemap === 'satellite') } },
      { id: 'tint', type: 'background', paint: { 'background-color': colors.tint, 'background-opacity': tintOpacity[basemap] } },
    ],
  };
}

const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';

// La etiqueta del parque aparece cuando su límite termina de dibujarse.
const LABEL_INTRO_DELAY = 1500;
const LABEL_DELAY = 120;
const SVG_NS = 'http://www.w3.org/2000/svg';
const ICON = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';

// Montaña con árbol: el mismo trazo que el ícono de la app (src/ui/components/icons.tsx).
const PARK_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" ${ICON} aria-hidden="true"><path d="M3 19l6.5-11 4 6.5"/><path d="M11.5 19l4.5-7.5 5 7.5z"/><path d="M3 19h18"/></svg>`;

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

type ParkShape = { id: string; paths: SVGPathElement[] };

export default function AtlasMap({
  ref, colors, reducedMotion, stage, parks, parkId, basemap, insets, onStatus, onSelectPark,
}: AtlasMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markers = useRef<Map<string, Marker>>(new Map());
  const MarkerClass = useRef<typeof Marker | null>(null);
  const parkShapes = useRef<ParkShape[]>([]);
  // Los listeners de MapLibre se registran una vez: leen los datos vigentes desde aquí.
  const currentStage = useRef(stage);
  currentStage.current = stage;
  const currentParks = useRef(parks);
  currentParks.current = parks;
  const currentParkId = useRef(parkId);
  currentParkId.current = parkId;
  // Mapa base vigente y si el estilo ya cargó: antes MapLibre no acepta cambios de capa.
  const currentBasemap = useRef(basemap);
  const styleReady = useRef(false);
  // La entrada larga de la etiqueta ocurre una sola vez, al abrir el mapa.
  const introDone = useRef(false);
  const animate = !reducedMotion;

  /** Márgenes para encuadrar; el inferior se recorta para que siempre quede mapa visible. */
  const padding = (bottom = insets.bottom) => {
    const height = container.current?.clientHeight ?? 800;
    const top = insets.top + 24;
    return { top, bottom: Math.max(24, Math.min(bottom + ATTRIBUTION_CLEARANCE, height - top - 140)), left: 32, right: 32 };
  };

  const openPark = () => currentParks.current.find((park) => park.id === currentParkId.current) ?? currentParks.current[0];

  /**
   * Lleva la cámara al encuadre de cada etapa. `given` es la caja que manda la pantalla junto con la
   * orden: en nativo la orden imperativa y las props cruzan el puente por separado y la orden puede
   * llegar antes que el parque nuevo; sin ella se encuadraría el anterior.
   */
  function frameStage(instance: MapLibreMap, target: AtlasStage, bottom: number, duration = 1200, given?: GeoBounds) {
    const park = openPark();
    if (!park && !given) return;
    const parkBounds = given ?? park!.bounds;
    if (target === 'parks') {
      // fitBounds, no flyTo con `padding`: easeTo/flyTo dejan ese margen fijo en la cámara y los
      // encuadres siguientes lo sumarían al suyo hasta no caber.
      const [[west, south], [east, north]] = parkBounds;
      instance.fitBounds([[west - OVERVIEW_MARGIN, south - OVERVIEW_MARGIN], [east + OVERVIEW_MARGIN, north + OVERVIEW_MARGIN]], {
        padding: padding(bottom), maxZoom: OVERVIEW_MAX_ZOOM, animate, duration: duration * 1.3, linear: false, curve: 1.6,
      });
      return;
    }
    instance.fitBounds(parkBounds, { padding: padding(bottom), animate, duration });
  }

  /** Caja `[[oeste, sur], [este, norte]]` que llega por el puente como JSON; `undefined` si no es válida. */
  const asBounds = (value: JSONValue | undefined): GeoBounds | undefined => {
    if (!Array.isArray(value) || value.length !== 2) return undefined;
    const [sw, ne] = value;
    if (!Array.isArray(sw) || !Array.isArray(ne) || ![...sw, ...ne].every((n) => typeof n === 'number')) return undefined;
    return [[sw[0] as number, sw[1] as number], [ne[0] as number, ne[1] as number]];
  };

  useDOMImperativeHandle(
    ref,
    () => ({
      fitFrame: () => {
        map.current?.fitBounds(PUYEHUE_FRAME, { padding: padding(), animate, duration: 900 });
      },
      frame: (target, bottom, bounds) => {
        const instance = map.current;
        if (!instance || !styleReady.current) return;
        if (target !== 'parks' && target !== 'park' && target !== 'trails') return;
        frameStage(instance, target, typeof bottom === 'number' ? bottom : insets.bottom, 1200, asBounds(bounds));
      },
    }),
    [animate, insets.top, insets.bottom],
  );

  useEffect(() => {
    const markerMap = markers.current;
    let disposed = false;
    let reportedTileError = false;
    let styleLoaded = false;
    import('maplibre-gl')
      .then(({ Map, Marker }) => {
        if (disposed || !container.current) return;
        const park = openPark();
        const instance = new Map({
          container: container.current,
          style: mapStyle(colors, currentBasemap.current),
          // La cámara llega desde lejos hasta los parques: ubica antes de mostrar detalle.
          ...(animate || !park
            ? { center: INTRO_CENTER, zoom: INTRO_ZOOM }
            : { center: [park.labelPoint.longitude, park.labelPoint.latitude] as [number, number], zoom: OVERVIEW_ZOOM }),
          // La atribución la muestra la app sobre la tarjeta inferior, donde nada la tapa.
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          minZoom: 3,
        });
        instance.touchZoomRotate.disableRotation();
        mountOverlay(instance);
        const start = () => {
          if (disposed || styleReady.current) return;
          styleReady.current = true;
          // Por si el interruptor cambió mientras cargaba el estilo.
          applyBasemap(instance);
          frameStage(instance, currentStage.current, insets.bottom, 1800);
          container.current?.classList.add('is-ready');
          onStatus('ready');
        };
        // `load` espera a las teselas, que sin conexión no llegan nunca. Con el primer error basta el
        // estilo: el límite del parque y las tarjetas no necesitan el fondo.
        instance.once('load', start);
        instance.once('style.load', () => {
          styleLoaded = true;
          if (reportedTileError) start();
        });
        instance.on('move', () => drawOverlay(instance));
        instance.on('resize', () => drawOverlay(instance));
        instance.on('error', () => {
          if (reportedTileError) return;
          reportedTileError = true;
          onStatus('tile-error');
          if (styleLoaded) start();
        });
        instance.on('webglcontextlost', () => onStatus('failed'));
        instance.on('click', ({ originalEvent, lngLat }) => {
          if ((originalEvent.target as Element | null)?.closest?.('.marker')) return;
          // De lejos, o con un parque abierto, tocar dentro de su límite lo abre; tocar fuera cierra.
          const current = currentStage.current;
          if (current === 'trails') return;
          const point = { longitude: lngLat.lng, latitude: lngLat.lat };
          const hit = currentParks.current.find((candidate) => pointInPolygon(point, candidate.boundary));
          if (hit) onSelectPark(hit.id);
          else if (current === 'park') onSelectPark(null);
        });
        // En web el cursor avisa que el parque se puede tocar.
        instance.on('mousemove', ({ lngLat }) => {
          const over = currentStage.current === 'parks'
            && currentParks.current.some((candidate) => pointInPolygon({ longitude: lngLat.lng, latitude: lngLat.lat }, candidate.boundary));
          container.current?.classList.toggle('is-over-park', over);
        });
        map.current = instance;
        MarkerClass.current = Marker;
        syncMarkers();
      })
      .catch(() => onStatus('failed'));
    return () => {
      disposed = true;
      styleReady.current = false;
      markerMap.clear();
      map.current?.remove();
      map.current = null;
    };
    // El mapa se crea una vez; capas, etapa y selección se aplican abajo sin recrearlo. Los callbacks y
    // colores que captura llegan estables desde la pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function svgPath(className: string, parent: Element) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('class', className);
    path.setAttribute('pathLength', '1');
    parent.appendChild(path);
    return path;
  }

  function svgGroup(className: string, parent: Element) {
    const group = document.createElementNS(SVG_NS, 'g');
    group.setAttribute('class', className);
    parent.appendChild(group);
    return group;
  }

  /** Capa SVG bajo los marcadores: el límite de cada parque (relleno, halo y borde). */
  function mountOverlay(instance: MapLibreMap) {
    const canvasContainer = instance.getCanvasContainer();
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'overlay');
    svg.setAttribute('aria-hidden', 'true');
    const parksGroup = svgGroup('parks', svg);
    parkShapes.current = currentParks.current.map(({ id }) => {
      const group = svgGroup('park', parksGroup);
      group.setAttribute('data-id', id);
      return { id, paths: ['park-fill', 'park-glow', 'park-line'].map((name) => svgPath(name, group)) };
    });
    canvasContainer.insertBefore(svg, canvasContainer.firstChild?.nextSibling ?? null);
    drawOverlay(instance);
  }

  function project(instance: MapLibreMap, points: GeoPoint[]) {
    const d = points
      .map(({ longitude, latitude }, i) => {
        const { x, y } = instance.project([longitude, latitude]);
        return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return `${d} Z`;
  }

  function drawOverlay(instance: MapLibreMap) {
    parkShapes.current.forEach(({ id, paths }) => {
      const park = currentParks.current.find((candidate) => candidate.id === id);
      if (!park) return;
      const d = project(instance, park.boundary);
      paths.forEach((path) => path.setAttribute('d', d));
    });
  }

  /** Las etiquetas de los parques: solo se ven en la etapa de parques. El estilo vive en CSS. */
  function syncMarkers() {
    const instance = map.current;
    const MarkerCtor = MarkerClass.current;
    if (!instance || !MarkerCtor) return;
    const delay = introDone.current ? LABEL_DELAY : LABEL_INTRO_DELAY;
    introDone.current = true;
    if (stage !== 'parks') {
      markers.current.forEach((marker) => marker.remove());
      markers.current.clear();
      return;
    }
    parks.forEach(({ id, shortName, labelPoint }) => {
      if (markers.current.has(id)) return;
      const element = document.createElement('div');
      element.className = 'marker park-label is-entering';
      element.style.setProperty('--delay', `${delay}ms`);
      element.innerHTML = `<span class="park-pulse"></span><span class="park-pill">${PARK_ICON}<span>${escapeHtml(shortName)}</span></span>`;
      // Tras entrar, deja de tener animación: un cambio de estilo no la repite.
      element.addEventListener('animationend', (event) => {
        if (event.target === element.querySelector('.park-pill')) element.classList.remove('is-entering');
      });
      // Lo accesible son las tarjetas: el marcador no entra al árbol de accesibilidad.
      element.setAttribute('aria-hidden', 'true');
      element.addEventListener('click', () => onSelectPark(id));
      markers.current.set(id, new MarkerCtor({ element }).setLngLat([labelPoint.longitude, labelPoint.latitude]).addTo(instance));
    });
  }

  useEffect(() => {
    syncMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  function applyBasemap(instance: MapLibreMap) {
    const next = currentBasemap.current;
    instance.setLayoutProperty('osm', 'visibility', visibility(next === 'osm'));
    instance.setLayoutProperty('satellite', 'visibility', visibility(next === 'satellite'));
    instance.setPaintProperty('tint', 'background-opacity', tintOpacity[next]);
  }

  useEffect(() => {
    currentBasemap.current = basemap;
    // Antes de `load` no hay nada que cambiar: el mapa se crea, o termina de cargar, con el vigente.
    if (map.current && styleReady.current) applyBasemap(map.current);
  }, [basemap]);

  useEffect(() => {
    parkShapes.current.forEach(({ id, paths }) => paths[0].parentElement?.classList.toggle('is-open', id === parkId));
  }, [parkId, stage]);

  const accent = colors.accent;
  return (
    <>
      <style>{`
        html, body { margin: 0; height: 100%; background: ${colors.ground}; overscroll-behavior: none; }
        .maplibregl-canvas { filter: ${basemap === 'satellite' ? SATELLITE_FILTER : 'none'}; }
        .maplibregl-canvas:focus-visible { outline: 2px solid ${accent}; outline-offset: -2px; }
        .atlas-map.is-over-park .maplibregl-canvas-container { cursor: pointer; }
        .overlay { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
        .overlay path { fill: none; stroke-linecap: round; stroke-linejoin: round; }

        /* Parque: relleno lima translúcido, halo difuso y borde. Cada etapa le da otra intensidad. */
        .park path { transition: fill-opacity 600ms ${EASE_OUT_EXPO}, stroke-opacity 600ms ${EASE_OUT_EXPO}, stroke-width 600ms ${EASE_OUT_EXPO}; }
        .overlay .park-fill { fill: ${accent}; fill-opacity: 0.16; stroke: none; }
        .park-glow { stroke: ${accent}; stroke-opacity: 0.35; stroke-width: 12; filter: blur(5px); }
        .park-line { stroke: ${accent}; stroke-width: 2.5; stroke-dasharray: 1; stroke-dashoffset: 0; }
        .park.is-open .park-fill { fill-opacity: 0.1; }
        .park.is-open .park-line { stroke-width: 3; }
        [data-stage="trails"] .park-fill { fill-opacity: 0.05; }
        [data-stage="trails"] .park-glow { stroke-opacity: 0; }

        /* Etiqueta del parque: píldora lima con un pulso que invita a tocarla. */
        .marker { cursor: pointer; -webkit-tap-highlight-color: transparent; }
        .park-label { width: max-content; height: auto; display: grid; place-items: center; }
        .park-pill { position: relative; display: flex; align-items: center; gap: 6px; padding: 8px 14px 8px 10px;
          border-radius: 999px; background: ${accent}; color: ${colors.onAccent}; white-space: nowrap;
          font: 700 14px/18px Figtree, system-ui, sans-serif; letter-spacing: -0.1px;
          box-shadow: 0 6px 18px rgba(0,0,0,0.45); transition: transform 220ms ${EASE_OUT_EXPO}; }
        .park-label:hover .park-pill { transform: scale(1.05); }
        .park-label:active .park-pill { transform: scale(0.96); }
        .park-pulse { position: absolute; inset: 0; border-radius: 999px; border: 2px solid ${accent}; opacity: 0; }

        ${animate ? `
        /* Al abrir, el límite del parque se traza y se rellena; después respira despacio. */
        .atlas-map.is-ready .park-line { animation: draw 1800ms ${EASE_OUT_EXPO} 300ms backwards; }
        .atlas-map:not(.is-ready) .park-line { stroke-dashoffset: 1; }
        .atlas-map.is-ready .park-fill { animation: fade-in 1200ms ease-out 900ms backwards; }
        .atlas-map.is-ready[data-stage="parks"] .park-glow { animation: fade-in 1200ms ease-out 900ms backwards, breathe 3200ms ease-in-out 2100ms infinite; }
        [data-stage="parks"] .park-pulse { animation: pulse 2400ms ${EASE_OUT_EXPO} 2000ms infinite; }
        .is-entering .park-pill { animation: pill-rise 520ms ${EASE_OUT_EXPO} var(--delay) backwards; }
        .atlas-map:not(.is-ready) .park-pill { animation-play-state: paused; }
        @keyframes draw { from { stroke-dashoffset: 1; } }
        @keyframes fade-in { from { fill-opacity: 0; stroke-opacity: 0; } }
        @keyframes breathe { 50% { stroke-opacity: 0.12; } }
        @keyframes pulse { from { opacity: 0.7; transform: scale(1); } to { opacity: 0; transform: scale(1.35, 1.9); } }
        @keyframes pill-rise { from { transform: translateY(10px) scale(0.8); opacity: 0; } }
        ` : ''}
      `}</style>
      {/* Absoluto: llena el WebView en nativo y el contenedor del mapa en web, donde no hay WebView. */}
      <div ref={container} className="atlas-map" data-stage={stage} style={{ position: 'absolute', inset: 0, isolation: 'isolate' }} />
    </>
  );
}
