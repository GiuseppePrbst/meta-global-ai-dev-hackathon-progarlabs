import Constants from 'expo-constants';
import { type ImageURISource, Platform } from 'react-native';

// Wikimedia responde 403 al agente de usuario genérico de Android (`okhttp/…`): pide uno que nombre la
// app. Los navegadores no dejan cambiarlo, así que en web la foto se pide tal cual.
const userAgent = `WiloQuest/${Constants.expoConfig?.version ?? '1'} (${Platform.OS})`;

/** Origen de una foto remota del atlas, identificando a la app ante el servidor que la entrega. */
export function remotePhoto(url: string): ImageURISource {
  return Platform.OS === 'web' ? { uri: url } : { uri: url, headers: { 'User-Agent': userAgent } };
}
