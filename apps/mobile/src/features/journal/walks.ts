import { isIsoDate } from '@/features/local-date';

/**
 * Sendero que la persona dice haber recorrido. La app no sigue la ubicación: `km` es la distancia que
 * publica la fuente del sendero, no una medición, y es `null` cuando no hay distancia publicada. El
 * nombre se guarda con el recorrido para que el Diario no dependa del atlas.
 */
export type Walk = { trailId: string; trailName: string; completedAt: string; km: number | null };

/** El diario sin el último registro de ese sendero en esa fecha, para deshacer un toque equivocado. */
export function removeLastWalk(walks: Walk[], trailId: string, date: string): Walk[] {
  const index = walks.findLastIndex((walk) => walk.trailId === trailId && walk.completedAt === date);
  return index < 0 ? walks : walks.toSpliced(index, 1);
}

/** Recorridos leídos del almacenamiento: conserva solo los bien formados. */
export function parseWalks(stored: unknown): Walk[] {
  if (!Array.isArray(stored)) return [];
  return stored.flatMap((item: Partial<Walk> | null) => {
    if (typeof item?.trailId !== 'string' || typeof item.trailName !== 'string' || !isIsoDate(item.completedAt)) return [];
    const km = typeof item.km === 'number' && Number.isFinite(item.km) && item.km >= 0 ? item.km : null;
    return [{ trailId: item.trailId, trailName: item.trailName, completedAt: item.completedAt, km }];
  });
}
