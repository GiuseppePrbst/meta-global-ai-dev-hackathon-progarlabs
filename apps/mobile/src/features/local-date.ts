/** Fecha local AAAA-MM-DD (no UTC: lo que pasa de noche no se anota al día siguiente). */
export function localIsoDate(date: Date): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

/** ¿Es una fecha AAAA-MM-DD? Para validar lo que se lee del almacenamiento. */
export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value);
}
