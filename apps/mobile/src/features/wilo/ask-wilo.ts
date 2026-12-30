import { postGuideQuery, WILO_LIVE } from '@/api/wilo';
import type { Species } from '@/domain/species';
import type { WiloConsents, WiloReply } from '@/domain/wilo';
import { answerLocally } from '@/features/wilo/local-guide';
import { t } from '@/i18n/es-CL';

// Punto único por donde la conversación obtiene una respuesta. Por defecto contesta el propio teléfono
// (local-guide.ts); con EXPO_PUBLIC_WILO_LIVE=true, el modelo en línea (POST /guide/query). La pantalla y
// el tipo de respuesta son los mismos.

/** Pausa breve antes de una respuesta local: da tiempo a leer la pregunta en el hilo. */
const LOCAL_PAUSE_MS = 350;

export async function askWilo(question: string, species: Species, consents: WiloConsents, signal: AbortSignal): Promise<WiloReply> {
  if (WILO_LIVE) {
    return postGuideQuery(fetch, question, consents, signal, t.identify.queryContext(species.commonName, species.scientificName));
  }
  await new Promise((resolve) => setTimeout(resolve, LOCAL_PAUSE_MS));
  if (signal.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
  return answerLocally(question, species.id);
}
