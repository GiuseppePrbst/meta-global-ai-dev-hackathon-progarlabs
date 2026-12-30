// Wilo, el guía conversacional (local o POST /guide/query). No confundir con
// `domain/guide.ts`, que es la guía de campo personal.

/**
 * Declaraciones que hace la persona antes de enviar contenido. Nunca vienen marcadas por defecto:
 * sin ellas el backend responde 422 (docs/PUBLIC_DEMO.md, «Consentimientos»).
 */
export type WiloConsents = {
  /** Mayor de 18 años. */
  adult: boolean;
  /** Acepta que el texto o la foto se procesen fuera del teléfono (Meta Model API). */
  externalProcessing: boolean;
  /** La foto es suya o tiene derecho a usarla. */
  rights: boolean;
};

export const NO_CONSENTS: WiloConsents = { adult: false, externalProcessing: false, rights: false };

export type WiloSource = { title: string; url: string | null };

/** Respuesta de Wilo, venga del teléfono (local-guide.ts) o de `GuideAnswer`. */
export type WiloReply = {
  text: string;
  /** `provider: "mock"` de un backend de desarrollo: la UI la rotula como de prueba. */
  simulated: boolean;
  /** Wilo reconoce que no tiene evidencia suficiente; no es un fallo. */
  insufficientEvidence: boolean;
  limitations: string[];
  sources: WiloSource[];
  correlationId: string | null;
};

/** Estado de la demo pública (GET /demo/status). */
export type DemoAvailability = {
  active: boolean;
  /** Funciones abiertas ahora: `guide`, `transcribe`, `identify`, `voice`. */
  features: string[];
  notice: string;
  expiresAt: string;
  territoryEligible: boolean | null;
};
