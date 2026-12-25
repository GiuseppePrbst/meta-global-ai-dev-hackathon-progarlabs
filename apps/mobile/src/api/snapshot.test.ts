import { describe, expect, it } from '@jest/globals';

import { fetchPark, fetchParkTrails } from '@/api/parks';
import { bundledTaxonIds } from '@/api/snapshot';
import { fetchSpeciesCatalog } from '@/api/species';
import { fetchTaxon, fetchTaxonConservation } from '@/api/taxa';

// Sin EXPO_PUBLIC_API_URL todo sale de la copia incluida en la app: estas lecturas no usan la red.

describe('copia del atlas incluida en la app', () => {
  it('trae el catálogo, y cada especie tiene ficha y estado de conservación', async () => {
    const catalog = await fetchSpeciesCatalog();
    expect(catalog).toHaveLength(8);
    for (const { id, scientificName } of catalog) {
      expect((await fetchTaxon(id)).scientificName).toBe(scientificName);
      expect((await fetchTaxonConservation(id)).source.title).toBeTruthy();
    }
    expect(bundledTaxonIds).toEqual(expect.arrayContaining(catalog.map((species) => species.id)));
  });

  it('trae el parque y sus senderos, sin trazado', async () => {
    expect((await fetchPark('puyehue')).name).toContain('Puyehue');
    const trails = await fetchParkTrails('puyehue');
    expect(trails.length).toBeGreaterThan(0);
    expect(new Set(trails.map((trail) => trail.id)).size).toBe(trails.length);
  });

  it('lo que no está responde 404, como la API', async () => {
    await expect(fetchTaxon('no-existe')).rejects.toMatchObject({ kind: 'http', status: 404 });
    await expect(fetchTaxon('toString')).rejects.toMatchObject({ status: 404 });
  });
});
