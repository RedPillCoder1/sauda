import { useSyncExternalStore } from 'react';
import { voice } from './engine';

export function useVoice() {
  return useSyncExternalStore(voice.subscribe, voice.getSnapshot);
}
