import { isApiError } from '@/api/client';

// Forma del resultado de los hooks de datos, la misma que entrega TanStack Query (`data`,
// `isPending`, `error`, `refetch`): las pantallas no saben si detrás hay una consulta o un store local.

export type QueryResult<T> = {
  data: T | undefined;
  isPending: boolean;
  error: Error | null;
  /** Vuelve a pedir los datos, p. ej. desde el botón «Reintentar» de un error. */
  refetch: () => void;
};

const noRefetch = () => {};

/** Resultado de un store del dispositivo: está pendiente hasta que se lee, y nunca falla. */
export function fromStore<T>(data: T | undefined): QueryResult<T> {
  return { data, isPending: data === undefined, error: null, refetch: noRefetch };
}

/**
 * Un 404 de la API no es un error para la pantalla: el recurso no existe y se muestra así. Sin `id`
 * (consulta desactivada) no hay nada que esperar.
 */
export function withoutNotFound<T>(
  id: string | null | undefined,
  result: Omit<QueryResult<T>, 'refetch'> & { refetch: () => unknown },
): QueryResult<T> {
  const notFound = isApiError(result.error) && result.error.status === 404;
  return {
    data: notFound ? undefined : result.data,
    isPending: Boolean(id) && result.isPending,
    error: notFound ? null : result.error,
    refetch: result.refetch,
  };
}
