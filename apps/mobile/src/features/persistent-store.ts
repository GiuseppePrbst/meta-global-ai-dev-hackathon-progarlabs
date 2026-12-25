import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';

import { createMemoryStore } from '@/features/memory-store';

// Estado que varias pantallas leen y cambian, guardado en el dispositivo (AsyncStorage; en web,
// localStorage). No sale del teléfono.

export type PersistentStore<T> = {
  /** Valor actual como hook; `undefined` mientras se lee del dispositivo. */
  useValue: () => T | undefined;
  /** Cambia el valor y lo guarda. Resuelve `false` si no se pudo escribir (queda solo en memoria). */
  update: (change: (current: T) => T) => Promise<boolean>;
};

type Options<T> = {
  key: string;
  initial: T;
  /** Valida lo leído; lo que no reconoce se descarta, para que un dato roto nunca impida abrir la app. */
  parse: (stored: unknown) => T;
  /** Convierte el valor a algo que `JSON.stringify` conserve (p. ej. un `Set` a una lista). */
  serialize?: (value: T) => unknown;
};

export function createPersistentStore<T>({ key, initial, parse, serialize = (value) => value }: Options<T>): PersistentStore<T> {
  const store = createMemoryStore<T | undefined>(undefined);
  let loading: Promise<void> | undefined;
  let readable = true;
  // Las escrituras van en fila: dos cambios seguidos nunca se guardan en el orden inverso.
  let writing: Promise<unknown> = Promise.resolve();

  const load = () => {
    loading ??= AsyncStorage.getItem(key)
      .then((raw) => {
        if (raw === null) return initial;
        try {
          return parse(JSON.parse(raw));
        } catch {
          return initial;
        }
      })
      .catch(() => {
        // No se pudo leer: se sigue en memoria sin escribir, para no pisar lo que haya guardado.
        readable = false;
        return initial;
      })
      .then((value) => store.set(() => value));
    return loading;
  };

  return {
    useValue: () => {
      useEffect(() => {
        void load();
      }, []);
      return store.useValue();
    },
    update: async (change) => {
      await load();
      store.set((current) => change(current ?? initial));
      if (!readable) return false;
      const payload = JSON.stringify(serialize(store.get() ?? initial));
      const write = writing.then(() => AsyncStorage.setItem(key, payload));
      writing = write.catch(() => {});
      return write.then(() => true, () => false);
    },
  };
}
