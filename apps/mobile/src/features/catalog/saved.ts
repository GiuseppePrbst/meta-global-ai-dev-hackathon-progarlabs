import { createPersistentStore } from '@/features/persistent-store';

// Especies guardadas con el marcador de la lista, en el dispositivo.

const NONE: ReadonlySet<string> = new Set();

const saved = createPersistentStore<ReadonlySet<string>>({
  key: 'bosque-vivo/saved-species/v1',
  initial: NONE,
  parse: (stored) => new Set(Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : []),
  serialize: (ids) => [...ids],
});

/** Agrega o quita una especie de las guardadas. */
export function toggleSaved(speciesId: string) {
  void saved.update((current) => {
    const next = new Set(current);
    if (!next.delete(speciesId)) next.add(speciesId);
    return next;
  });
}

/** Ids de las especies guardadas; cambia de referencia solo cuando cambian. */
export function useSaved(): ReadonlySet<string> {
  return saved.useValue() ?? NONE;
}
