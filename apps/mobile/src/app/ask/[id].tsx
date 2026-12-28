import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';

import { useSpecies } from '@/features/catalog/use-species';
import { IdentifyResult } from '@/features/identify/identify-result';
import { t } from '@/i18n/es-CL';
import { EmptyState, InfoIcon, LoadingState, SystemNavigationBar, useTheme } from '@/ui';

/** Conversación con Wilo sobre una especie, abierta desde su ficha. */
export default function AskWiloScreen() {
  const { color } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: species, isPending } = useSpecies(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/species'));
  if (species) {
    return (
      <>
        <StatusBar style="light" />
        <SystemNavigationBar on="surface" />
        <IdentifyResult species={species} onBack={back} />
      </>
    );
  }
  return (
    <View style={[styles.screen, { backgroundColor: color.dark }]}>
      {isPending ? <LoadingState on="dark" label={t.species.loading} /> : (
        <EmptyState on="dark" icon={InfoIcon} title={t.detail.notFoundTitle} body={t.detail.notFoundBody}
          action={{ label: t.detail.back, onPress: back }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, justifyContent: 'center' } });
