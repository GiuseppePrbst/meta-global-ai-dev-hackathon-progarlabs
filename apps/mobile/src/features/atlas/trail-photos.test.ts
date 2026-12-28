import { expect, test } from '@jest/globals';

import { bundledResponse } from '@/api/snapshot';
import { getTrailPhoto } from '@/features/atlas/trail-photos';

test('cada sendero publicado tiene su propia portada', () => {
  const trails = JSON.stringify(bundledResponse('/parks/puyehue/trails?include_secondary=true'));
  const ids = [...new Set([...trails.matchAll(/"id":"(puyehue-[^"]+)"/g)].map((match) => match[1]))];
  expect(ids.length).toBeGreaterThan(1);
  expect(new Set(ids.map((id) => getTrailPhoto(id).url)).size).toBe(ids.length);
});

test('un sendero desconocido siempre recibe la misma portada', () => {
  expect(getTrailPhoto('otro-sendero')).toBe(getTrailPhoto('otro-sendero'));
});
