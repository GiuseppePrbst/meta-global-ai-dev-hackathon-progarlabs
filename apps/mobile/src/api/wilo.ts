import { AI_TIMEOUT_MS, apiBaseUrl, type FetchLike, requestJson } from '@/api/client';
import type { components } from '@/api/schema.gen';
import type { WiloConsents, WiloReply, WiloSource } from '@/domain/wilo';

// Wilo en línea: POST /guide/query. Contrato: docs/api/openapi.json. APAGADO por defecto: la app
// responde en el teléfono (src/features/wilo/local-guide.ts). Se enciende con
// `EXPO_PUBLIC_WILO_LIVE=true` y `EXPO_PUBLIC_API_URL`: envía la pregunta fuera del teléfono, pide
// consentimiento y consume presupuesto real del servicio.

export type GuideQuery = components['schemas']['GuideQuery'];
export type GuideAnswer = components['schemas']['GuideAnswer'];

/** `true` solo si `.env.local` lo pide de forma literal. */
export const WILO_LIVE = process.env.EXPO_PUBLIC_WILO_LIVE === 'true';

const MAX_QUESTION = 2000;

/**
 * Antepone el contexto (de qué especie se habla) a la pregunta. `GuideQuery` no tiene un campo para
 * eso (extra="forbid"), así que va en el texto; la burbuja de la persona muestra solo su pregunta.
 * Se recorta la pregunta para no pasar del máximo de 2000 caracteres del backend.
 */
export function questionWithContext(question: string, context?: string): string {
  if (!context) return question;
  const prefix = `Contexto: ${context}\nPregunta: `;
  return prefix + question.slice(0, Math.max(0, MAX_QUESTION - prefix.length));
}

/** Body exacto de POST /guide/query. Exportado para las pruebas. */
export function guideQueryBody(question: string, consents: WiloConsents, context?: string): GuideQuery {
  return {
    question: questionWithContext(question, context),
    adult_confirmed: consents.adult,
    external_processing_confirmed: consents.externalProcessing,
    capture_id: null,
  };
}

export async function postGuideQuery(
  send: FetchLike,
  question: string,
  consents: WiloConsents,
  signal?: AbortSignal,
  context?: string,
): Promise<WiloReply> {
  const answer = await requestJson<GuideAnswer>(apiBaseUrl(), '/guide/query', {
    method: 'POST',
    body: guideQueryBody(question, consents, context),
    signal,
    timeoutMs: AI_TIMEOUT_MS,
    fetchImpl: send,
  });
  return toWiloReply(answer);
}

/** Una fuente de la API, que llega como registro libre; sin título legible no se muestra. */
function toSource(source: Record<string, unknown>): WiloSource[] {
  const { title, url } = source;
  return typeof title === 'string' && title ? [{ title, url: typeof url === 'string' ? url : null }] : [];
}

export function toWiloReply(answer: GuideAnswer): WiloReply {
  return {
    text: answer.answer,
    simulated: answer.provider === 'mock',
    insufficientEvidence: answer.insufficient_evidence ?? true,
    limitations: answer.limitations ?? [],
    sources: (answer.sources ?? []).flatMap(toSource),
    correlationId: answer.correlation_id ?? null,
  };
}
