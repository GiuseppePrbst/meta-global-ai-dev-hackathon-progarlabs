import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { getTrailPhoto } from '@/features/atlas/trail-photos';
import { DISTANCE_GOAL_KM } from '@/features/journal/badges';
import { JourneyCard } from '@/features/journal/journey-card';
import type { Walk } from '@/features/journal/walks';
import { formatDecimal, formatStampDate, t } from '@/i18n/es-CL';
import { CoverImage, FootprintsIcon, radius, space, StarIcon, Text, useTheme } from '@/ui';

// Senderos como pasaporte: cada recorrido es una estampa con la foto de referencia del sendero y un
// sello con la fecha que cae al aparecer. Arriba, Wilo nada por un camino ondulado hasta la insignia de
// 10 km (JourneyCard). Con movimiento reducido, todo aparece en su estado final.

const subtleIn = (index: number) => FadeInDown
  .withInitialValues({ opacity: 0, transform: [{ translateY: 6 }] })
  .duration(280).delay(index * 35).easing(Easing.out(Easing.cubic));

// ——— Tu camino ———

/** Avance acumulado hacia la insignia de distancia, con Wilo nadando hasta donde vas. */
export function TrailJourney({ km }: { km: number }) {
  const done = km >= DISTANCE_GOAL_KM;
  const left = done ? null : formatDecimal(DISTANCE_GOAL_KM - km);
  return (
    <JourneyCard share={km / DISTANCE_GOAL_KM} value={formatDecimal(km)} unit={t.journal.journeyLabel}
      message={done ? t.journal.journeyGoalDone : t.journal.journeyToGoal(left ?? '')}
      accessibilityLabel={t.journal.journeyA11y(formatDecimal(km), left)}
      startLabel={t.journal.journeyStart} goalLabel={t.journal.journeyGoal} goalIcon={StarIcon}
      wilo={{ pose: 'swim', width: 66, height: 26 }} />
  );
}

// ——— Estampas ———

/** Sendero recorrido como estampa del pasaporte; tocarla vuelve a estampar el sello. */
export function WalkStamp({ walk, outing, index }: { walk: Walk; outing: number; index: number }) {
  const { color } = useTheme();
  const reducedMotion = useReducedMotion();
  const km = walk.km === null ? null : formatDecimal(walk.km);
  const date = formatStampDate(walk.completedAt);
  const stamp = useSharedValue(reducedMotion ? 1 : 0);

  const play = (delay: number) => {
    if (reducedMotion) return;
    stamp.set(0);
    // Baja grande y se asienta con un golpe seco.
    stamp.set(withDelay(delay, withSequence(withTiming(0.001, { duration: 0 }), withSpring(1, { damping: 11, stiffness: 260, mass: 0.7 }))));
  };

  useEffect(() => {
    play(360 + index * 120);
    // Solo al montar: tocar la estampa la repite.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stampStyle = useAnimatedStyle(() => {
    const v = stamp.get();
    return {
      opacity: interpolate(v, [0, 0.15], [0, 1], 'clamp'),
      transform: [{ rotate: '-12deg' }, { scale: interpolate(v, [0, 1], [1.7, 1]) }],
    };
  });

  return (
    <Animated.View entering={reducedMotion ? undefined : subtleIn(index)}>
      <Pressable onPress={() => play(0)} accessibilityLabel={t.journal.walkA11y(walk.trailName, walk.completedAt, km)}
        accessibilityHint={reducedMotion ? undefined : t.journal.walkReplayHint}
        android_ripple={{ color: color.onDarkRipple, foreground: true }}
        style={({ pressed }) => [styles.stampCard, { backgroundColor: color.dark, opacity: pressed ? 0.94 : 1 }]}>
        <View style={styles.photo}><CoverImage source={getTrailPhoto(walk.trailId).source} /></View>

        <View style={styles.stampText}>
          <Text variant="labelMedium" tone="onDarkVariant">{t.journal.walkOuting(outing)}</Text>
          <Text variant="titleMedium" tone="onDark" numberOfLines={2}>{walk.trailName}</Text>
          {km === null ? (
            <Text variant="labelMedium" tone="onDarkVariant">{t.journal.walkNoDistance}</Text>
          ) : (
            <View style={styles.km}>
              <FootprintsIcon color={color.lime} size={18} />
              <Text variant="number" tone="onDark">{km}</Text>
              <Text variant="labelMedium" tone="onDarkVariant">km</Text>
            </View>
          )}
        </View>

        {/* Sello de fecha: lima sobre el bosque, como una estampa de tinta. */}
        <Animated.View pointerEvents="none" style={[styles.stamp, { borderColor: color.lime }, stampStyle]}>
          <View style={[styles.stampInner, { borderColor: color.lime }]}>
            <Text variant="titleMedium" tone="lime" style={styles.stampDay}>{date.day}</Text>
            <Text variant="tag" tone="lime">{date.month}</Text>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stampCard: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, paddingRight: space.lg, borderRadius: radius.lg, overflow: 'hidden' },
  photo: { width: 104, height: 104, borderRadius: radius.md, overflow: 'hidden' },
  stampText: { flex: 1, gap: space.xxs, paddingRight: 56 },
  km: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs, marginTop: space.xs },
  stamp: { position: 'absolute', top: space.md, right: space.md, width: 58, height: 58, borderRadius: 29, borderWidth: 2, padding: 3 },
  stampInner: { flex: 1, borderRadius: 26, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  stampDay: { lineHeight: 19 },
});
