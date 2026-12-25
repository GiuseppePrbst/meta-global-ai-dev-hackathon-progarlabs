import { parseWalks, removeLastWalk, type Walk } from '@/features/journal/walks';
import { localIsoDate } from '@/features/local-date';
import { createPersistentStore } from '@/features/persistent-store';
import { fromStore, type QueryResult } from '@/features/query-result';

// Senderos recorridos, guardados en el dispositivo. Los registra la persona desde la ficha del sendero.

const walks = createPersistentStore<Walk[]>({ key: 'bosque-vivo/walks/v1', initial: [], parse: parseWalks });

/** Registra un recorrido hecho hoy. */
export function recordWalk(walk: Omit<Walk, 'completedAt'>, today = new Date()): Promise<boolean> {
  return walks.update((current) => [...current, { ...walk, completedAt: localIsoDate(today) }]);
}

/** Deshace el último registro de hoy de ese sendero. */
export function undoTodaysWalk(trailId: string, today = new Date()): Promise<boolean> {
  return walks.update((current) => removeLastWalk(current, trailId, localIsoDate(today)));
}

/** Recorridos, del más antiguo al más reciente. */
export function useWalks(): QueryResult<Walk[]> {
  return fromStore(walks.useValue());
}
