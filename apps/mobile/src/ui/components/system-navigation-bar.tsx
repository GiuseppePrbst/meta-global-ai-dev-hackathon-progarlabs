import { NavigationBar } from 'expo-navigation-bar';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/ui/tokens/theme';

// Los botones de Android (atrás, inicio, recientes) van claros en toda la app, sobre bosque nocturno: la
// barra de pestañas ya lo pone, y las pantallas claras sin pestañas suman `SystemNavigationBackdrop`.
// Oscurecer los botones en esas pantallas no sirve en todos los teléfonos: el Redmi 13C lo ignora.

/** Botones claros; se monta una vez, en la raíz. */
export function SystemNavigationBar() {
  return <NavigationBar style="light" />;
}

/** Franja oscura bajo los botones de Android, para pantallas claras. Va al final, sobre el contenido. */
export function SystemNavigationBackdrop() {
  const { color } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return <View pointerEvents="none" style={[styles.backdrop, { height: bottom, backgroundColor: color.dark }]} />;
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
