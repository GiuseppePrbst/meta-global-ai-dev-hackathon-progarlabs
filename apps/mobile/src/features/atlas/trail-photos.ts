import type { ImageSourcePropType } from 'react-native';

import { getParkPhotos, type ParkPhoto } from '@/features/atlas/park-content';

// Foto de portada de cada sendero, siempre la misma para el mismo sendero. Ninguna muestra el sendero:
// son fotos de referencia con licencia de Wikimedia Commons (ver assets/images/reference/ATTRIBUTION.md).
// Las del parque fueron tomadas en el PN Puyehue; las demás son fotos de especies del catálogo,
// reutilizadas como portada, y no prueban presencia de la especie en el sendero.

export type TrailPhoto = {
  source: ImageSourcePropType;
  /** Descripción accesible: qué muestra y que no es el sendero. */
  a11y: string;
  /** Autor, licencia y origen, para «Sobre este mapa». */
  credit: string;
  url: string;
};

const fromPark = ({ source, caption, author, license, url }: ParkPhoto): TrailPhoto => ({
  source,
  a11y: `Foto de referencia, Parque Nacional Puyehue: ${caption}. No muestra el sendero.`,
  credit: `${caption}, PN Puyehue. ${author}, ${license}, Wikimedia Commons. Referencia del entorno, no del sendero`,
  url,
});

const trailPhotos: TrailPhoto[] = [
  ...getParkPhotos('puyehue').map(fromPark),
  {
    source: require('../../../assets/images/reference/nothofagus-dombeyi.jpg'),
    a11y: 'Foto de referencia de un coigüe. No fue tomada en el sendero.',
    credit: 'Coigüe (Nothofagus dombeyi). Warren Bohmwald, CC0 1.0, Wikimedia Commons. No fue tomada en el sendero',
    url: 'https://commons.wikimedia.org/wiki/File:Nothofagus_dombeyi_-_Warren_Bohmwald_-_458885887.jpeg',
  },
  {
    source: require('../../../assets/images/reference/laureliopsis-philippiana.jpg'),
    a11y: 'Foto de referencia de un tepa. No fue tomada en el sendero.',
    credit: 'Tepa (Laureliopsis philippiana), Valdivia. Cristian Riquelme, CC BY 4.0, Wikimedia Commons. No fue tomada en el sendero',
    url: 'https://commons.wikimedia.org/wiki/File:Laureliopsis_philippiana,_Valdivia,_Los_R%C3%ADos,_Chile_62188473.jpg',
  },
  {
    source: require('../../../assets/images/reference/nothofagus-pumilio.jpg'),
    a11y: 'Foto de referencia de hojas de lenga. No fue tomada en el sendero.',
    credit: 'Lenga (Nothofagus pumilio), hojas. Mlwiki, CC BY-SA 4.0, Wikimedia Commons. No fue tomada en el sendero',
    url: 'https://commons.wikimedia.org/wiki/File:Nothofagus_pumilio,_leaves.jpg',
  },
];

// Orden de portadas de los senderos publicados, para que dos de una misma lista no repitan foto.
const trailIds = [
  'puyehue-anticura-catrue', 'puyehue-el-indio', 'puyehue-salto-del-pudu', 'puyehue-la-princesa', 'puyehue-repucura',
  'puyehue-rio-anticura', 'puyehue-volcan-puyehue', 'puyehue-antillanca-ruta', 'puyehue-crater-raihuen-casablanca',
];

/** Portada del sendero `trailId`; uno que no está en la lista la elige por la suma de los caracteres de su id. */
export function getTrailPhoto(trailId: string): TrailPhoto {
  const known = trailIds.indexOf(trailId);
  const index = known >= 0 ? known : [...trailId].reduce((total, char) => total + char.charCodeAt(0), 0);
  return trailPhotos[index % trailPhotos.length];
}
