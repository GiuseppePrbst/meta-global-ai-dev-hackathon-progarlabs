import { Platform } from 'react-native';

import { AI_TIMEOUT_MS, apiBaseUrl, type FetchLike, requestJson } from '@/api/client';
import { appendFile } from '@/api/form-file';
import type { components } from '@/api/schema.gen';
import type { CapturedPhoto, IdentifyOutcome } from '@/domain/identification';
import type { WiloConsents } from '@/domain/wilo';

// Identificar en línea: POST /identify, con UNA sola foto y sin segmentación. Contrato:
// docs/api/openapi.json. APAGADO por defecto: la foto se analiza en el teléfono
// (src/features/identify/local-identifier.ts). Se enciende con `EXPO_PUBLIC_IDENTIFY_LIVE=true` y
// `EXPO_PUBLIC_API_URL`: la foto se envía fuera del teléfono y consume presupuesto real.

export type Identification = components['schemas']['Identification'];
export type Candidate = components['schemas']['Candidate'];

/** `true` solo si `.env.local` lo pide de forma literal. */
export const IDENTIFY_LIVE = process.env.EXPO_PUBLIC_IDENTIFY_LIVE === 'true';

/** Límite de la API por imagen. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/**
 * `FormData` exacto de POST /identify en modo público: una foto y los tres consentimientos. Sin
 * `additional_files`, `views` ni `use_segmentation` (con ellos la API pública responde 422).
 */
export function identifyForm(photo: CapturedPhoto, consents: WiloConsents, file?: Blob): FormData {
  const form = new FormData();
  appendFile(form, 'file', { uri: photo.uri, name: photo.fileName, type: photo.mimeType }, file);
  form.append('adult_confirmed', String(consents.adult));
  form.append('rights_confirmed', String(consents.rights));
  form.append('external_processing_confirmed', String(consents.externalProcessing));
  return form;
}

export async function postIdentify(
  send: FetchLike,
  photo: CapturedPhoto,
  consents: WiloConsents,
  signal?: AbortSignal,
): Promise<IdentifyOutcome> {
  // En web la foto es un data URI y el FormData necesita el Blob en sí.
  const file = Platform.OS === 'web' ? await (await fetch(photo.uri)).blob() : undefined;
  const result = await requestJson<Identification>(apiBaseUrl(), '/identify', {
    method: 'POST',
    body: identifyForm(photo, consents, file),
    signal,
    timeoutMs: AI_TIMEOUT_MS,
    fetchImpl: send,
  });
  return toOutcome(result);
}

/**
 * `Identification` → resultado de dominio. Hay candidata solo con `status: "candidates"` y al menos
 * un candidato; manda `accepted_species_id` si vino. Todo lo demás es «no se pudo decidir».
 */
export function toOutcome(api: Identification): IdentifyOutcome {
  const common = {
    simulated: api.provider === 'mock',
    message: api.message,
    limitations: api.limitations ?? [],
    correlationId: api.correlation_id ?? null,
  };
  const candidates = api.candidates ?? [];
  const top = candidates.find((c) => c.species_id === api.accepted_species_id) ?? candidates[0];
  if (api.status === 'candidates' && top) {
    return {
      ...common,
      kind: 'candidate',
      speciesId: top.species_id,
      accepted: api.acceptance === 'accepted',
      evidence: top.evidence,
      contradictoryEvidence: top.contradictory_evidence ?? [],
      observedTraits: api.observed_traits ?? [],
      alternatives: candidates.filter((c) => c !== top).map((c) => c.species_id),
    };
  }
  return {
    ...common,
    kind: 'insufficient',
    reason: api.catalog_assessment === 'out_of_catalog_suspected'
      ? 'out_of_catalog'
      : api.catalog_assessment === 'non_diagnostic_photo' ? 'non_diagnostic' : 'insufficient_evidence',
    nextPhoto: api.recommended_next_photo ?? null,
    missingTraits: api.missing_traits ?? [],
  };
}
