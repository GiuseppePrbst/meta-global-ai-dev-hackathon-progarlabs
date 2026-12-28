import { useEffect } from 'react';
import { type ImageSourcePropType, type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeOut, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { Basemap } from '@/features/atlas/basemap';
import { t } from '@/i18n/es-CL';
import {
  ChevronIcon, ChevronLeftIcon, CoverImage, EmptyState, IconButton, InfoIcon, LayersIcon, MapIcon, radius, space, StatusBanner, Text,
  useLayoutMotion, useTheme,
} from '@/ui';

// Piezas que flotan sobre el mapa oscuro, o lo tapan mientras no puede mostrarse.

type MapHeaderProps = {
  title: string;
  /** Sube una etapa (senderos → parque → parques); sin él no hay botón. */
  onBack?: () => void;
  backA11y?: string;
  basemap: Basemap;
  onToggleBasemap: () => void;
  onOpenInfo: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
};

/** Título y acciones sobre un velo que oscurece el borde superior del mapa. */
export function MapHeader({ title, onBack, backA11y, basemap, onToggleBasemap, onOpenInfo, onLayout }: MapHeaderProps) {
  const motion = useLayoutMotion();
  const satellite = basemap === 'satellite';
  const { color } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.header} pointerEvents="box-none" onLayout={onLayout}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" pointerEvents="none">
        <Defs>
          <LinearGradient id="veil" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color.dark} stopOpacity={0.92} />
            <Stop offset="0.6" stopColor={color.dark} stopOpacity={0.55} />
            <Stop offset="1" stopColor={color.dark} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#veil)" />
      </Svg>
      <View style={[styles.titleRow, { paddingTop: insets.top + space.sm }]} pointerEvents="box-none">
        {onBack ? (
          <Animated.View entering={motion(FadeIn.duration(220))} exiting={motion(FadeOut.duration(120))} style={styles.back}>
            <IconButton label={backA11y ?? t.parks.back} onPress={onBack} look="plain">
              <ChevronLeftIcon color={color.onDark} size={24} />
            </IconButton>
          </Animated.View>
        ) : null}
        {/* El título cambia con la etapa: entra con un fundido corto. */}
        <Animated.View key={title} entering={motion(FadeIn.duration(260))} style={styles.title}>
          <Text variant="headline" tone="onDark" accessibilityRole="header" numberOfLines={1}>{title}</Text>
        </Animated.View>
        {/* Alterna el mapa base: satelital u OpenStreetMap. */}
        <IconButton label={t.map.basemapA11y(satellite)} onPress={onToggleBasemap} look="plain">
          <LayersIcon color={color.onDark} size={22} />
        </IconButton>
        <IconButton label={t.map.openInfo} onPress={onOpenInfo} look="plain">
          <InfoIcon color={color.onDark} size={22} />
        </IconButton>
      </View>
    </View>
  );
}

/** Contenedor oscuro de las tarjetas inferiores del mapa. */
type MapCardProps = {
  children: React.ReactNode;
  onLayout?: (event: LayoutChangeEvent) => void;
  /** Acepta estilos animados: la tarjeta del parque anima su alto máximo. */
  style?: React.ComponentProps<typeof Animated.View>['style'];
};

export function MapCard({ children, onLayout, style }: MapCardProps) {
  const { color } = useTheme();
  return (
    <Animated.View onLayout={onLayout}
      style={[styles.card, { backgroundColor: color.darkSurface, borderColor: color.darkOutline, shadowColor: '#000' }, style]}>
      {children}
    </Animated.View>
  );
}

export function ArrowBubble() {
  const { color } = useTheme();
  return (
    <View style={[styles.arrow, { backgroundColor: color.onLime }]}>
      <ChevronIcon color={color.lime} size={18} />
    </View>
  );
}

type TrailOptionProps = {
  name: string;
  photo: ImageSourcePropType;
  meta: string;
  metaA11y: string;
  /** Línea secundaria: cierre publicado o tipo de fuente. */
  note?: string;
  /** Veces que la persona anotó haberlo recorrido. */
  walked: number;
  onPress: () => void;
};

/** Fila de la lista de senderos: miniatura de referencia, nombre y datos; tocarla abre su ficha. */
export function TrailOption({ name, photo, meta, metaA11y, note, walked, onPress }: TrailOptionProps) {
  const { color } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={[name, metaA11y, note, walked ? t.trail.walked(walked) : null].filter(Boolean).join('. ')}
      accessibilityHint={t.trail.chooseA11y} android_ripple={{ color: color.onDarkRipple }}
      style={({ pressed }) => [styles.trailOption, { backgroundColor: color.darkSurfaceHigh, opacity: pressed ? 0.85 : 1 }]}>
      <View style={styles.trailOptionPhoto}>
        <CoverImage source={photo} />
      </View>
      <View style={styles.cardText}>
        <Text variant="titleSmall" tone="onDark" numberOfLines={1}>{name}</Text>
        <Text variant="titleSmall" tone="lime" numberOfLines={2}>{meta}</Text>
        {note ? <Text variant="labelSmall" tone="onDarkVariant" numberOfLines={2}>{note}</Text> : null}
        {walked ? <Text variant="labelSmall" tone="onDark">{t.trail.walked(walked)}</Text> : null}
      </View>
      <ChevronIcon color={color.onDarkVariant} size={20} />
    </Pressable>
  );
}

/** Aviso de que el mapa base no cargó del todo; las fichas no dependen de él. */
export function MapNotices({ tileError }: { tileError: boolean }) {
  const motion = useLayoutMotion();
  if (!tileError) return null;
  return (
    <Animated.View entering={motion(FadeIn.duration(240))} style={styles.notices} accessibilityLiveRegion="polite">
      <StatusBanner on="dark" message={t.map.tileError} />
    </Animated.View>
  );
}

/** Telón mientras carga el mapa base; se retira con un fundido. */
export function MapLoading() {
  const motion = useLayoutMotion();
  const { color } = useTheme();
  const reducedMotion = useReducedMotion();
  const first = useSharedValue(0);
  const second = useSharedValue(0);

  // Dos ondas tipo sonar, desfasadas, salen del ícono mientras carga; con movimiento reducido el ícono queda quieto.
  useEffect(() => {
    if (reducedMotion) return;
    const wave = () => withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false);
    first.set(wave());
    second.set(withDelay(800, wave()));
  }, [first, second, reducedMotion]);

  return (
    <Animated.View exiting={motion(FadeOut.duration(480))} style={[styles.curtain, { backgroundColor: color.dark }]}
      accessibilityLiveRegion="polite" accessible accessibilityLabel={t.map.loading}>
      <View style={styles.loadingMark}>
        {reducedMotion ? null : (
          <>
            <LoadingWave progress={first} color={color.lime} />
            <LoadingWave progress={second} color={color.lime} />
          </>
        )}
        <View style={[styles.loadingIcon, { backgroundColor: color.darkSurfaceHigh }]}>
          <MapIcon color={color.lime} size={28} />
        </View>
      </View>
      <Text variant="bodyMedium" tone="onDarkVariant">{t.map.loading}</Text>
    </Animated.View>
  );
}

function LoadingWave({ progress, color }: { progress: SharedValue<number>; color: string }) {
  const style = useAnimatedStyle(() => ({
    opacity: 0.6 * (1 - progress.get()),
    transform: [{ scale: 1 + 0.9 * progress.get() }],
  }));
  return <Animated.View style={[styles.loadingWave, { borderColor: color }, style]} />;
}

/** Telón cuando el mapa no puede funcionar en el dispositivo: las tarjetas del parque siguen encima. */
export function MapUnavailable() {
  const { color } = useTheme();
  return (
    <View style={[styles.curtain, { backgroundColor: color.dark }]}>
      <EmptyState on="dark" icon={MapIcon} accessibilityLiveRegion="assertive" title={t.map.failedTitle} body={t.map.failedBody} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { position: 'absolute', top: 0, left: 0, right: 0, paddingBottom: space.xl },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg },
  title: { flex: 1 },
  back: { marginLeft: -space.md, marginRight: -space.xs },
  notices: { position: 'absolute', left: space.lg, right: space.lg, gap: space.sm },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.md,
    paddingTop: space.md + 2,
    gap: space.md,
    elevation: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
  },
  cardText: { flex: 1, gap: 3 },
  trailOption: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, paddingRight: space.md, borderRadius: radius.lg, overflow: 'hidden' },
  trailOptionPhoto: { width: 64, height: 64, borderRadius: radius.md, overflow: 'hidden' },
  arrow: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  loadingMark: { width: 112, height: 112, alignItems: 'center', justifyContent: 'center' },
  loadingIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  loadingWave: { position: 'absolute', width: 56, height: 56, borderRadius: 28, borderWidth: 2 },
  curtain: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl },
});
