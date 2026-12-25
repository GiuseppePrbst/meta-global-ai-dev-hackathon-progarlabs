import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { createPersistentStore } from '@/features/persistent-store';

const mockStored = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

const getItem = jest.mocked(AsyncStorage.getItem);
const setItem = jest.mocked(AsyncStorage.setItem);

const makeStore = () => createPersistentStore<string[]>({
  key: 'prueba',
  initial: [],
  parse: (stored) => (Array.isArray(stored) ? stored.filter((item): item is string => typeof item === 'string') : []),
});

beforeEach(() => {
  mockStored.clear();
  getItem.mockReset().mockImplementation(async (key: string) => mockStored.get(key) ?? null);
  setItem.mockReset().mockImplementation(async (key: string, value: string) => {
    mockStored.set(key, value);
  });
});

describe('createPersistentStore', () => {
  it('conserva los cambios al volver a abrir la app', async () => {
    const first = makeStore();
    await first.update((items) => [...items, 'a']);
    // Un store nuevo sobre el mismo almacenamiento equivale a reiniciar la app.
    await makeStore().update((items) => [...items, 'b']);
    expect(JSON.parse(mockStored.get('prueba')!)).toEqual(['a', 'b']);
  });

  it('dos cambios seguidos se guardan los dos y en orden', async () => {
    const store = makeStore();
    await Promise.all([store.update((items) => [...items, 'a']), store.update((items) => [...items, 'b'])]);
    expect(JSON.parse(mockStored.get('prueba')!)).toEqual(['a', 'b']);
  });

  it('un contenido roto no impide abrir: parte vacío', async () => {
    mockStored.set('prueba', '{no es json');
    await makeStore().update((items) => [...items, 'a']);
    expect(JSON.parse(mockStored.get('prueba')!)).toEqual(['a']);
  });

  it('si no se pudo leer, no pisa lo guardado y lo avisa', async () => {
    mockStored.set('prueba', '["antiguo"]');
    getItem.mockRejectedValue(new Error('sin acceso'));
    expect(await makeStore().update((items) => [...items, 'a'])).toBe(false);
    expect(mockStored.get('prueba')).toBe('["antiguo"]');
  });

  it('avisa si no se pudo escribir', async () => {
    setItem.mockRejectedValue(new Error('lleno'));
    expect(await makeStore().update((items) => [...items, 'a'])).toBe(false);
  });
});
