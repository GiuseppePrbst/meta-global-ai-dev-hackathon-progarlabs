import { type Preprocessing, treeClassifier } from '../../../modules/tree-classifier';

import type { CapturedPhoto, IdentifyOutcome } from '@/domain/identification';
import { t } from '@/i18n/es-CL';

import model from '../../../modules/tree-classifier/model.json';

// Identificar sin conexión: el modelo corre en el teléfono (modules/tree-classifier) y aquí se decide si
// lo que devuelve alcanza para sugerir una especie. Solo conoce los árboles del catálogo, así que ante la
// duda se abstiene. Cómo se entrenó y cuánto acierta: docs/IDENTIFICADOR.md.

export type ModelConfig = {
  preprocessing: Preprocessing;
  /** Una por salida del modelo: id de una especie del catálogo, u `OTHER`. */
  labels: string[];
  /** Mínimo para sugerir la especie más parecida. */
  acceptAt: number;
  /** Mínimo para mencionar otra especie que tampoco se descarta. */
  alternativeAt: number;
};

/** Clase «cualquier otra cosa»: otras plantas, animales u objetos. */
export const OTHER = 'other';

export async function identifyLocally(photo: CapturedPhoto): Promise<IdentifyOutcome> {
  if (!treeClassifier) throw new Error('El identificador no está compilado en esta plataforma');
  return decide(await treeClassifier.classify(photo.uri, model.preprocessing), model);
}

/** Salidas crudas del modelo → sugerencia o abstención. El puntaje no se muestra: no es una certeza. */
export function decide(logits: readonly number[], { labels, acceptAt, alternativeAt }: Omit<ModelConfig, 'preprocessing'>): IdentifyOutcome {
  if (logits.length !== labels.length || !logits.every(Number.isFinite)) throw new Error('Salida inesperada del identificador');
  const scores = softmax(logits);
  const trees = labels
    .map((id, i) => ({ id, score: scores[i] }))
    .filter(({ id }) => id !== OTHER)
    .sort((a, b) => b.score - a.score);
  const common = { simulated: false, message: '', limitations: [], correlationId: null };
  const [best, ...rest] = trees;
  if (best.score < acceptAt) {
    const unlikeAnyTree = scores[labels.indexOf(OTHER)] > best.score;
    return {
      ...common,
      message: t.identify.notSure,
      kind: 'insufficient',
      reason: unlikeAnyTree ? 'out_of_catalog' : 'insufficient_evidence',
      nextPhoto: unlikeAnyTree ? null : 'closer_view',
      missingTraits: [],
    };
  }
  return {
    ...common,
    kind: 'candidate',
    speciesId: best.id,
    accepted: false,
    evidence: t.identify.localEvidence,
    contradictoryEvidence: [],
    observedTraits: [],
    alternatives: rest.filter(({ score }) => score >= alternativeAt).slice(0, 2).map(({ id }) => id),
  };
}

function softmax(logits: readonly number[]): number[] {
  const highest = Math.max(...logits);
  const weights = logits.map((logit) => Math.exp(logit - highest));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => weight / total);
}
