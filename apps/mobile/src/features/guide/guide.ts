import type { GuideEntry } from '@/domain/guide';
import type { Species } from '@/domain/species';
import { isIsoDate } from '@/features/local-date';

// Lógica pura sobre la guía personal y el catálogo ya cargados.

/**
 * Especies del catálogo que ya están en la guía. Una entrada cuya especie no está en el catálogo no
 * cuenta: el avance nunca supera el total.
 */
export function collectedCount(catalog: Species[], entries: GuideEntry[]): number {
  const added = new Set(entries.map((entry) => entry.speciesId));
  return catalog.filter((species) => added.has(species.id)).length;
}

/** La guía con una entrada más. Una especie se suma una sola vez: se conserva la primera fecha. */
export function addEntry(entries: GuideEntry[], entry: GuideEntry): GuideEntry[] {
  return entries.some((known) => known.speciesId === entry.speciesId) ? entries : [...entries, entry];
}

export function removeEntry(entries: GuideEntry[], speciesId: string): GuideEntry[] {
  return entries.filter((entry) => entry.speciesId !== speciesId);
}

/** Guía leída del almacenamiento: conserva solo las entradas bien formadas. */
export function parseGuide(stored: unknown): GuideEntry[] {
  if (!Array.isArray(stored)) return [];
  return stored.reduce<GuideEntry[]>((entries, item: Partial<GuideEntry> | null) => (
    typeof item?.speciesId === 'string' && isIsoDate(item.addedAt)
      ? addEntry(entries, { speciesId: item.speciesId, addedAt: item.addedAt })
      : entries
  ), []);
}
