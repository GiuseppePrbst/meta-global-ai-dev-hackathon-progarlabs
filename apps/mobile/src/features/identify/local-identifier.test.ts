import { describe, expect, it } from '@jest/globals';

import { fetchSpeciesCatalog } from '@/api/species';
import { decide, OTHER } from '@/features/identify/local-identifier';

import model from '../../../modules/tree-classifier/model.json';

// Salidas SINTÉTICAS: prueban la decisión, no la calidad del modelo (docs/IDENTIFICADOR.md).

const config = { labels: ['a', 'b', 'c', OTHER], acceptAt: 0.6, alternativeAt: 0.1 };
const logits = (...scores: number[]) => scores.map(Math.log);

describe('decide', () => {
  it('sugiere la más parecida y menciona las que no se descartan', () => {
    expect(decide(logits(0.05, 0.75, 0.15, 0.05), config)).toMatchObject({
      kind: 'candidate', speciesId: 'b', alternatives: ['c'], accepted: false, simulated: false,
    });
  });

  it('se abstiene si ninguna llega al mínimo', () => {
    expect(decide(logits(0.45, 0.4, 0.05, 0.1), config)).toMatchObject({
      kind: 'insufficient', reason: 'insufficient_evidence', nextPhoto: 'closer_view',
    });
  });

  it('dice que está fuera del catálogo si se parece más a otra cosa', () => {
    expect(decide(logits(0.2, 0.1, 0.1, 0.6), config)).toMatchObject({ kind: 'insufficient', reason: 'out_of_catalog' });
  });

  it('una salida rota del modelo es un error, no una especie', () => {
    expect(() => decide([1, 2], config)).toThrow();
    expect(() => decide([1, NaN, 0, 0], config)).toThrow();
  });
});

describe('model.json', () => {
  it('conoce exactamente los árboles del catálogo, más «otra cosa»', async () => {
    const catalog = await fetchSpeciesCatalog();
    expect([...model.labels].sort()).toEqual([...catalog.map((species) => species.id), OTHER].sort());
  });

  it('nunca acepta con menos de la mitad del puntaje', () => {
    expect(model.acceptAt).toBeGreaterThanOrEqual(0.5);
    expect(model.alternativeAt).toBeLessThan(1 - model.acceptAt + 1e-9);
  });
});
