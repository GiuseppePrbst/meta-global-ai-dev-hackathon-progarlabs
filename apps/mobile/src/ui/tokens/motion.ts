import { Easing, useReducedMotion } from 'react-native-reanimated';

// Curvas compartidas; las coreografías propias de una pieza se quedan junto a ella. El mapa HTML
// (src/map/atlas-map.tsx) repite esta curva en CSS porque no puede importar Reanimated.

export const easeOutExpo = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Animaciones de entrada y salida, solo con movimiento normal: `entering={motion(FadeIn)}`. Con el
 * movimiento reducido del sistema, Reanimated a veces deja invisible la vista que entra; sin animación
 * aparece siempre.
 */
export function useLayoutMotion() {
  const reducedMotion = useReducedMotion();
  return <T,>(animation: T): T | undefined => (reducedMotion ? undefined : animation);
}
