import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { IdentifyCamera } from '@/features/identify/identify-camera';

export default function IdentifyScreen() {
  const focused = useIsFocused();
  return (
    <>
      {focused ? <StatusBar style="light" /> : null}
      <IdentifyCamera />
    </>
  );
}
