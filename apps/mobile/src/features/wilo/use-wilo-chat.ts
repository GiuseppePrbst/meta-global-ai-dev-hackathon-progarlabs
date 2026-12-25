import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { apiBaseUrl } from '@/api/client';
import { fetchDemoStatus } from '@/api/demo-status';
import { WILO_LIVE } from '@/api/wilo';
import type { Species } from '@/domain/species';
import type { WiloConsents, WiloReply } from '@/domain/wilo';
import { aiErrorMessage, canRetryAi } from '@/features/api-error-message';
import { askWilo } from '@/features/wilo/ask-wilo';
import { suggestedQuestions } from '@/features/wilo/local-guide';
import { type DictationError, useDictation } from '@/features/wilo/use-dictation';
import { missingConsents, wiloConsentStore } from '@/features/wilo/wilo-consent';
import { t } from '@/i18n/es-CL';

// Conversación con Wilo sobre una especie. Tres entradas y un solo destino: una pregunta sugerida, el
// texto escrito o el dictado terminan en `askWilo`. El dictado deja el texto en el campo para revisarlo.
// Con el modelo en línea se piden consentimientos y nada se reintenta solo: cada envío cuesta.

export type ChatMessage =
  | { id: number; from: 'you'; text: string }
  | { id: number; from: 'wilo'; text: string; reply?: WiloReply }
  /** `retryQuestion`: se puede reintentar a mano; 403 y 410 no lo traen. */
  | { id: number; from: 'error'; text: string; retryQuestion?: string };

/** Un mensaje sin `id`: lo asigna `push`. Distributivo sobre la unión. */
type NewMessage = ChatMessage extends infer M ? (M extends ChatMessage ? Omit<M, 'id'> : never) : never;

const DEMO_STATUS_STALE_MS = 60_000;

function isAbort(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function useWiloChat(species: Species, greeting: string) {
  const questions = useMemo(() => suggestedQuestions(species.id), [species.id]);
  const consents = wiloConsentStore.useValue();

  const [messages, setMessages] = useState<ChatMessage[]>(() => [{ id: 0, from: 'wilo', text: greeting }]);
  const [draft, setDraft] = useState('');
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [pending, setPending] = useState<((consents: WiloConsents) => void) | null>(null);
  const nextId = useRef(1);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  const dictation = useDictation((text) => {
    setDraft(text);
    setDraftNote(t.identify.transcriptReview);
  });

  const { data: status } = useQuery({
    queryKey: ['wilo', 'demo-status'],
    queryFn: ({ signal }) => fetchDemoStatus(fetch, apiBaseUrl(), signal),
    staleTime: DEMO_STATUS_STALE_MS,
    enabled: WILO_LIVE,
  });

  const query = useMutation({
    mutationFn: ({ question, given, signal }: { question: string; given: WiloConsents; signal: AbortSignal }) =>
      askWilo(question, species, given, signal),
  });

  const push = (message: NewMessage) => {
    setMessages((current) => [...current, { ...message, id: nextId.current++ } as ChatMessage]);
  };

  const runQuery = (question: string, given: WiloConsents, echo = true) => {
    if (echo) push({ from: 'you', text: question });
    controller.current?.abort();
    controller.current = new AbortController();
    query.mutate({ question, given, signal: controller.current.signal }, {
      onSuccess: (reply) => {
        push({ from: 'wilo', text: reply.text, reply });
        AccessibilityInfo.announceForAccessibility(`${t.identify.wilo}: ${reply.text}`);
      },
      onError: (error) => {
        if (isAbort(error)) return;
        push({ from: 'error', text: aiErrorMessage(error), retryQuestion: canRetryAi(error) ? question : undefined });
      },
    });
  };

  /** Ejecuta `run`. En línea, antes exige los consentimientos: si faltan, abre la hoja y lo deja pendiente. */
  const withConsent = (run: (given: WiloConsents) => void) => {
    if (WILO_LIVE && missingConsents(consents, 'text')) setPending(() => run);
    else run(consents);
  };

  const closedReason = !status ? null
    : !status.active ? t.identify.unavailable
      : status.features.includes('guide') ? null : t.identify.featureClosed;
  const busy = query.isPending;

  const ask = (question: string) => {
    if (!question || busy || closedReason) return;
    withConsent((given) => {
      setDraft('');
      setDraftNote(null);
      runQuery(question, given);
    });
  };

  return {
    messages,
    questions,
    /** Las sugerencias solo se ofrecen al principio: desaparecen con la primera consulta, sea cual sea. */
    showSuggestions: !messages.some((m) => m.from === 'you'),
    busy,
    closedReason,
    draft,
    setDraft: (text: string) => {
      setDraft(text);
      if (!text) setDraftNote(null);
    },
    draftNote,
    sendDraft: () => ask(draft.trim()),
    ask,
    /** Reintento manual de una pregunta que falló, sin repetir la burbuja de la persona. */
    retry: (question: string) => {
      if (!busy) runQuery(question, wiloConsentStore.get(), false);
    },
    mic: {
      available: dictation.available,
      listening: dictation.listening,
      error: dictationMessage(dictation.error),
      toggle: dictation.toggle,
    },
    consent: {
      visible: pending !== null,
      notice: status?.notice ?? null,
      accept: (given: WiloConsents) => {
        wiloConsentStore.set(() => given);
        setPending(null);
        pending?.(given);
      },
      dismiss: () => setPending(null),
    },
  };
}

function dictationMessage(error: DictationError | null): string | null {
  switch (error) {
    case 'denied': return t.identify.micDenied;
    case 'unavailable': return t.identify.micUnavailable;
    case 'nothing_heard': return t.identify.micNothingHeard;
    default: return null;
  }
}
