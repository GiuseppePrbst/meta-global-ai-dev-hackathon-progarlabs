import { useState } from 'react';
import { AccessibilityInfo, Linking, StyleSheet, View } from 'react-native';

import type { ParkTrail } from '@/domain/park';
import { sourceLabel, trailRows, walkedKm } from '@/features/atlas/park-facts';
import { getTrailPhoto } from '@/features/atlas/trail-photos';
import { recordWalk, undoTodaysWalk, useWalks } from '@/features/journal/use-walks';
import { localIsoDate } from '@/features/local-date';
import { t } from '@/i18n/es-CL';
import { Button, DataRows, StatusBanner, Text, TextButton } from '@/ui';

/** Ficha del sendero con lo que trae el atlas, y el paso para anotarlo en el diario. */
export function TrailInfo({ trail }: { trail: ParkTrail }) {
  const { data: walks } = useWalks();
  const [memoryOnly, setMemoryOnly] = useState(false);
  const source = trail.sources[0];
  const photo = getTrailPhoto(trail.id);
  const walkedToday = walks?.some((walk) => walk.trailId === trail.id && walk.completedAt === localIsoDate(new Date())) ?? false;

  const record = async () => {
    const saved = await recordWalk({ trailId: trail.id, trailName: trail.name, km: walkedKm(trail) });
    setMemoryOnly(!saved);
    AccessibilityInfo.announceForAccessibility(t.trail.recorded);
  };

  return (
    <>
      <StatusBanner on="dark" message={t.trail.notNavigation} />
      <DataRows on="dark" rows={trailRows(trail)} />
      {trail.limitations.length ? (
        <View style={styles.limitations}>
          <Text variant="labelMedium" tone="onDarkVariant">{t.parks.limitations}</Text>
          {trail.limitations.map((limitation) => (
            <Text key={limitation} variant="labelSmall" tone="onDarkVariant">{`· ${limitation}`}</Text>
          ))}
        </View>
      ) : null}
      {source?.url ? (
        <TextButton label={`${t.trail.openSource}: ${sourceLabel(source)}`} role="link" tone="onDark"
          onPress={() => Linking.openURL(source.url!)} />
      ) : null}
      <TextButton label={`${t.trail.photo}: ${photo.credit}`} role="link" tone="onDark" onPress={() => Linking.openURL(photo.url)} />
      {walkedToday ? (
        <>
          <Text variant="titleSmall" tone="lime" accessibilityLiveRegion="polite">{t.trail.recorded}</Text>
          <Button label={t.trail.undoRecord} tone="ghost" onPress={() => void undoTodaysWalk(trail.id)} />
        </>
      ) : (
        <Button label={t.trail.record} onPress={() => void record()} />
      )}
      <Text variant="labelSmall" tone="onDarkVariant">{memoryOnly ? t.common.memoryOnly : t.trail.recordNote}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  limitations: { gap: 2 },
});
