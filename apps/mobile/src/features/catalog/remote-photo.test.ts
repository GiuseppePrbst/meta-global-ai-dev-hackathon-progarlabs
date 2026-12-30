import { expect, test } from '@jest/globals';

import { bundledResponse, bundledTaxonIds } from '@/api/snapshot';
import { remotePhoto } from '@/features/catalog/remote-photo';

test('la foto remota se pide con un agente de usuario propio', () => {
  expect(remotePhoto('https://example.org/a.jpg')).toEqual({
    uri: 'https://example.org/a.jpg',
    headers: { 'User-Agent': expect.stringMatching(/^WiloQuest\/\S+ \(\w+\)$/) },
  });
});

// Wikimedia solo entrega miniaturas de anchos fijos: 640 px responde 400.
test('las miniaturas de Wikimedia usan un ancho admitido', () => {
  const taxa = JSON.stringify(bundledTaxonIds.map((id) => bundledResponse(`/taxa/${id}`)));
  const widths = [...taxa.matchAll(/wikimedia\.org\/[^"]+\/(\d+)px-/g)].map((match) => Number(match[1]));
  expect(widths.length).toBeGreaterThan(0);
  for (const width of widths) expect([250, 330, 500, 960, 1280]).toContain(width);
});
