import { NavigationBar } from 'expo-navigation-bar';

import { useTheme } from '@/ui/tokens/theme';

/**
 * Botones de Android (atrás, inicio, recientes) legibles sobre el fondo de la pantalla: claros sobre
 * bosque nocturno (`dark`), que es lo que hay bajo las pestañas, u oscuros sobre una hoja clara
 * (`surface`), salvo en modo oscuro. Manda la última pantalla montada, igual que con `StatusBar`.
 */
export function SystemNavigationBar({ on }: { on: 'dark' | 'surface' }) {
  const { scheme } = useTheme();
  return <NavigationBar style={on === 'dark' || scheme === 'dark' ? 'light' : 'dark'} />;
}
