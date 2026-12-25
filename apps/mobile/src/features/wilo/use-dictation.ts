import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useEffect, useState } from 'react';

// Dictado de la pregunta con el reconocimiento de voz del propio teléfono. Si el sistema tiene español
// instalado, se exige que reconozca sin red; si no, el servicio de voz del sistema (en Android suele ser
// el de Google) puede usar internet, y la app lo dice. La app no graba ni guarda el audio.

export type DictationError = 'denied' | 'unavailable' | 'nothing_heard';

const FALLBACK_LOCALE = 'es-CL';

const isSpanish = (locale: string) => /^es\b/i.test(locale);

/** Español instalado para reconocer sin red, prefiriendo el de Chile; `null` si no hay. */
async function offlineSpanish(): Promise<string | null> {
  if (!ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) return null;
  try {
    const { installedLocales } = await ExpoSpeechRecognitionModule.getSupportedLocales({});
    const spanish = installedLocales.filter(isSpanish);
    return spanish.find((locale) => locale.toLowerCase() === FALLBACK_LOCALE.toLowerCase()) ?? spanish[0] ?? null;
  } catch {
    return null;
  }
}

/** `onText` recibe la frase final para revisarla: nunca se envía sola. */
export function useDictation(onText: (text: string) => void) {
  const [available] = useState(() => ExpoSpeechRecognitionModule.isRecognitionAvailable());
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<DictationError | null>(null);

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('nomatch', () => setError('nothing_heard'));
  useSpeechRecognitionEvent('result', ({ isFinal, results }) => {
    const text = results[0]?.transcript.trim();
    if (isFinal && text) onText(text);
  });
  useSpeechRecognitionEvent('error', ({ error: code }) => {
    setListening(false);
    if (code === 'aborted') return;
    setError(code === 'no-speech' || code === 'speech-timeout' ? 'nothing_heard' : code === 'not-allowed' ? 'denied' : 'unavailable');
  });

  // Al salir de la pantalla no se sigue escuchando.
  useEffect(() => () => ExpoSpeechRecognitionModule.abort(), []);

  const toggle = async () => {
    if (listening) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }
    setError(null);
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setError('denied');
        return;
      }
      const offline = await offlineSpanish();
      ExpoSpeechRecognitionModule.start({
        lang: offline ?? FALLBACK_LOCALE,
        requiresOnDeviceRecognition: offline !== null,
        interimResults: false,
        maxAlternatives: 1,
      });
    } catch {
      setListening(false);
      setError('unavailable');
    }
  };

  return { available, listening, error, toggle };
}
