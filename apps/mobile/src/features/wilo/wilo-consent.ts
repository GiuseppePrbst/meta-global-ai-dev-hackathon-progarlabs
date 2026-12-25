import { NO_CONSENTS, type WiloConsents } from '@/domain/wilo';
import { createMemoryStore } from '@/features/memory-store';

// Consentimientos para enviar una pregunta o una foto a un servicio en línea, válidos mientras la app
// siga abierta. Solo se piden con el modo en línea encendido: por defecto nada sale del teléfono. Empiezan sin marcar y solo cambian por una acción de la persona en la hoja de
// consentimiento (docs/PUBLIC_DEMO.md).

export const PRIVACY_URL = 'https://progarlabs.com/privacidad#bosque-vivo';

export const wiloConsentStore = createMemoryStore<WiloConsents>(NO_CONSENTS);

/** Qué se envía: texto o foto. La foto pide además los derechos de uso. */
export type ConsentNeed = 'text' | 'photo';

export function needsRights(need: ConsentNeed): boolean {
  return need === 'photo';
}

/** ¿Faltan declaraciones para este tipo de envío? */
export function missingConsents(consents: WiloConsents, need: ConsentNeed): boolean {
  if (!consents.adult || !consents.externalProcessing) return true;
  return needsRights(need) && !consents.rights;
}
