import type { GuideEntry } from '@/domain/guide';
import { addEntry, parseGuide, removeEntry } from '@/features/guide/guide';
import { localIsoDate } from '@/features/local-date';
import { createPersistentStore } from '@/features/persistent-store';
import { fromStore, type QueryResult } from '@/features/query-result';

// Guía de campo personal: las especies que la persona decidió sumar, guardadas en el dispositivo.

const guide = createPersistentStore<GuideEntry[]>({ key: 'bosque-vivo/guide/v1', initial: [], parse: parseGuide });

/** Especies de la guía personal, en el orden en que se sumaron. */
export function useGuide(): QueryResult<GuideEntry[]> {
  return fromStore(guide.useValue());
}

/** La entrada de la guía de una especie, si la persona ya la sumó. */
export function useGuideEntry(speciesId: string): GuideEntry | undefined {
  return useGuide().data?.find((entry) => entry.speciesId === speciesId);
}

/** Suma una especie con la fecha de hoy; si ya estaba, conserva su primera fecha. */
export function addToGuide(speciesId: string, today = new Date()): Promise<boolean> {
  return guide.update((entries) => addEntry(entries, { speciesId, addedAt: localIsoDate(today) }));
}

export function removeFromGuide(speciesId: string): Promise<boolean> {
  return guide.update((entries) => removeEntry(entries, speciesId));
}
