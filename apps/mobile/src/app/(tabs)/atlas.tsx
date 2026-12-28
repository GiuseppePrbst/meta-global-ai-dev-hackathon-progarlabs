import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { BackHandler, type LayoutChangeEvent, Linking, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, SlideInDown, useReducedMotion } from 'react-native-reanimated';

import {
  ATTRIBUTION, type Basemap, DEFAULT_BASEMAP, EOX_ACCESSED, EOX_LICENSE_URL, OSM_ACCESSED, OSM_COPYRIGHT,
} from '@/features/atlas/basemap';
import { MapHeader, MapLoading, MapNotices, MapUnavailable } from '@/features/atlas/map-chrome';
import { ParkCard, ParksHint, ParkTrailsCard, type TrailChoice } from '@/features/atlas/park-chrome';
import { getParkPhotos } from '@/features/atlas/park-content';
import { trailMeta, trailNote } from '@/features/atlas/park-facts';
import { getPark, PARK_BOUNDARY_SOURCE, parks } from '@/features/atlas/parks';
import { getTrailPhoto } from '@/features/atlas/trail-photos';
import { TrailInfo } from '@/features/atlas/trail-info';
import { usePark, useParkTrails } from '@/features/atlas/use-park';
import { useWalks } from '@/features/journal/use-walks';
import type { QueryResult } from '@/features/query-result';
import { formatDate, t } from '@/i18n/es-CL';
import AtlasMap, { type AtlasMapHandle, type AtlasMapStatus, type AtlasStage } from '@/map/atlas-map';
import { Button, DataRows, easeOutExpo, NAVIGATION_BAR_OVERLAP, Sheet, space, Text, TextButton, useLayoutMotion, useTheme } from '@/ui';

// El DOM component necesita `window`: en web con render de servidor se monta solo en el cliente.
const noSubscription = () => () => {};
const useIsClient = () => useSyncExternalStore(noSubscription, () => true, () => false);

// Etapa a la que vuelve «atrás» desde cada una.
const parentStage: Record<AtlasStage, AtlasStage | null> = { parks: null, park: 'parks', trails: 'park' };

/** Espacio inferior que tapa una tarjeta del alto dado, más la barra de navegación. */
const bottomInset = (cardHeight: number) => cardHeight + space.md + NAVIGATION_BAR_OVERLAP;

export default function MapScreen() {
  const motion = useLayoutMotion();
  const { color } = useTheme();
  const reducedMotion = useReducedMotion();
  const focused = useIsFocused();
  const [status, setStatus] = useState<'loading' | AtlasMapStatus>('loading');
  const [tileError, setTileError] = useState(false);
  const [basemap, setBasemap] = useState<Basemap>(DEFAULT_BASEMAP);
  const [showInfo, setShowInfo] = useState(false);
  const [stage, setStage] = useState<AtlasStage>('parks');
  const [parkId, setParkId] = useState<string | null>(null);
  const park = parkId ? getPark(parkId) : undefined;
  const parkProfile = usePark(parkId);
  // Se piden al abrir el parque, para que la lista esté lista al tocar «Visitar».
  const parkTrails = useParkTrails(parkId);
  const { data: walks } = useWalks();
  const trailChoices = useMemo((): QueryResult<TrailChoice[]> => ({
    data: parkTrails.data?.map((trail) => ({
      id: trail.id, name: trail.name, photo: getTrailPhoto(trail.id).source, ...trailMeta(trail), note: trailNote(trail),
      walked: walks?.filter((walk) => walk.trailId === trail.id).length ?? 0,
    })),
    isPending: parkTrails.isPending,
    error: parkTrails.error,
    refetch: parkTrails.refetch,
  }), [parkTrails.data, parkTrails.isPending, parkTrails.error, parkTrails.refetch, walks]);
  const [trailId, setTrailId] = useState<string | null>(null);
  const trail = parkTrails.data?.find((candidate) => candidate.id === trailId);
  const [headerHeight, setHeaderHeight] = useState(100);
  const [screenHeight, setScreenHeight] = useState(0);
  const [cardHeight, setCardHeight] = useState(190);
  const map = useRef<AtlasMapHandle>(null);
  const mounted = useIsClient();

  const onStatus = useCallback((next: AtlasMapStatus) => {
    if (next === 'tile-error') setTileError(true);
    else setStatus(next);
  }, []);

  const insets = useMemo(() => ({ top: headerHeight, bottom: bottomInset(cardHeight) }), [headerHeight, cardHeight]);

  // Al cambiar de etapa la cámara espera a que la tarjeta nueva mida su alto, para encuadrar lo que
  // queda visible sobre ella. La primera etapa la encuadra la carga del mapa.
  const pendingFrame = useRef<AtlasStage | null>(null);
  const goTo = useCallback((next: AtlasStage) => {
    pendingFrame.current = next;
    setStage(next);
  }, []);
  const onStageCardLayout = (event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    // La tarjeta del parque anima su alto al deslizar: no se reenvía cada cuadro al mapa.
    const target = pendingFrame.current;
    if (stage !== 'park' || target !== null) setCardHeight(height);
    if (target === null) return;
    // La caja viaja con la orden: en nativo puede llegar al mapa antes que las props nuevas.
    map.current?.frame(target, bottomInset(height), (getPark(parkId ?? '') ?? parks[0]).bounds);
    pendingFrame.current = null;
  };

  // Estable: el mapa la captura al crear sus marcadores.
  const openPark = useCallback((id: string | null) => {
    if (!id) {
      goTo('parks');
      return;
    }
    setParkId(id);
    goTo('park');
  }, [goTo]);

  const goBack = useCallback(() => {
    const parent = parentStage[stage];
    if (!parent) return false;
    goTo(parent);
    return true;
  }, [stage, goTo]);

  // Atrás del sistema sube una etapa antes de salir de la pestaña.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => subscription.remove();
  }, [goBack]);

  const attribution = ATTRIBUTION[basemap];

  return (
    <View style={[styles.screen, { backgroundColor: color.dark }]}
      onLayout={(event) => setScreenHeight(event.nativeEvent.layout.height)}>
      {focused ? <StatusBar style="light" /> : null}
      {mounted && status !== 'failed' ? (
        <AtlasMap
          ref={map}
          colors={{
            ground: color.dark,
            tint: color.mapTint,
            accent: color.lime,
            onAccent: color.onLime,
          }}
          reducedMotion={reducedMotion}
          stage={stage}
          parks={parks}
          parkId={parkId}
          basemap={basemap}
          insets={insets}
          onStatus={onStatus}
          onSelectPark={openPark}
          dom={{ style: { flex: 1, backgroundColor: color.dark }, accessibilityLabel: t.map.mapA11y }}
        />
      ) : null}

      {status === 'loading' ? <MapLoading /> : null}
      {status === 'failed' ? <MapUnavailable /> : null}

      <MapHeader title={stage === 'parks' || !park ? t.parks.title : park.shortName}
        onBack={stage === 'parks' ? undefined : goBack}
        backA11y={t.parks.backA11y(parentStage[stage] === 'parks' || !park ? t.parks.title : park.shortName)}
        basemap={basemap}
        onToggleBasemap={() => setBasemap((current) => (current === 'satellite' ? 'osm' : 'satellite'))}
        onOpenInfo={() => setShowInfo(true)}
        onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)} />
      <View style={[styles.noticesSlot, { top: headerHeight - space.md }]} pointerEvents="box-none">
        <MapNotices tileError={tileError && status !== 'failed'} />
      </View>

      {/* Las tarjetas no esperan al mapa: sin señal, el parque y sus senderos se leen igual. */}
      <View style={styles.bottom} pointerEvents="box-none">
        {status === 'ready' ? (
          <Text variant="labelSmall" tone="onDark" accessibilityRole="link" style={[styles.attribution, { backgroundColor: color.darkScrim }]}
            onPress={() => Linking.openURL(attribution.url)}>
            {attribution.text}
          </Text>
        ) : null}
        <View onLayout={(event) => stage !== 'park' && setCardHeight(event.nativeEvent.layout.height)}>
          {stage === 'parks' ? (
            <Animated.View key="parks" entering={motion(FadeInDown.duration(420).easing(easeOutExpo))} exiting={motion(FadeOutDown.duration(160))}>
              <View onLayout={onStageCardLayout}>
                <ParksHint parks={parks} onOpen={openPark} />
              </View>
            </Animated.View>
          ) : stage === 'park' && park ? (
            <Animated.View key="park" entering={motion(SlideInDown.duration(560).easing(easeOutExpo))}
              exiting={motion(FadeOutDown.duration(180))}>
              <View onLayout={onStageCardLayout}>
                <ParkCard park={park} photos={getParkPhotos(park.id)} profile={parkProfile} onVisit={() => goTo('trails')}
                  onClose={() => goTo('parks')}
                  grownMaxHeight={screenHeight - (headerHeight - space.xl) - space.md - NAVIGATION_BAR_OVERLAP - space.sm} />
              </View>
            </Animated.View>
          ) : park ? (
            <Animated.View key="trails" entering={motion(FadeInDown.duration(380).easing(easeOutExpo))} exiting={motion(FadeOutDown.duration(160))}>
              <View onLayout={onStageCardLayout}>
                <ParkTrailsCard parkName={park.name} trails={trailChoices} onPick={setTrailId} />
              </View>
            </Animated.View>
          ) : null}
        </View>
      </View>

      <Sheet visible={showInfo} title={t.mapInfo.title} closeLabel={t.mapInfo.close} onClose={() => setShowInfo(false)}>
        <Text variant="bodyMedium" tone="onDark">{t.mapInfo.disclaimer}</Text>
        <DataRows on="dark" rows={[
          [t.mapInfo.satellite, t.mapInfo.satelliteValue],
          [t.mapInfo.satelliteLicense, t.mapInfo.satelliteLicenseValue],
          [t.mapInfo.basemap, t.mapInfo.basemapValue],
          [t.mapInfo.license, t.mapInfo.licenseValue],
          [t.mapInfo.parkBoundary, t.mapInfo.parkBoundaryValue(PARK_BOUNDARY_SOURCE.osmVersion, formatDate(PARK_BOUNDARY_SOURCE.accessed))],
          [t.mapInfo.framing, t.mapInfo.framingValue],
          [t.mapInfo.accessed, `EOX ${formatDate(EOX_ACCESSED)} · OSM ${formatDate(OSM_ACCESSED)}`],
        ]} />
        <TextButton label={t.mapInfo.satelliteCopyright} role="link" tone="onDark" onPress={() => Linking.openURL(EOX_LICENSE_URL)} />
        <TextButton label={t.mapInfo.copyright} role="link" tone="onDark" onPress={() => Linking.openURL(OSM_COPYRIGHT)} />
        <TextButton label={t.mapInfo.parkBoundarySource} role="link" tone="onDark"
          onPress={() => Linking.openURL(PARK_BOUNDARY_SOURCE.url)} />
        <Button label={t.mapInfo.showFrame} tone="ghost" onPress={() => {
          setShowInfo(false);
          map.current?.fitFrame();
        }} />
      </Sheet>

      <Sheet visible={trail !== undefined} title={trail?.name ?? t.trail.details} closeLabel={t.mapInfo.close} onClose={() => setTrailId(null)}>
        {trail ? <TrailInfo trail={trail} /> : null}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  noticesSlot: { position: 'absolute', left: 0, right: 0 },
  bottom: { position: 'absolute', left: space.md, right: space.md, bottom: space.md + NAVIGATION_BAR_OVERLAP, gap: space.xs },
  attribution: { alignSelf: 'flex-end', paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: space.xs, overflow: 'hidden' },
});
