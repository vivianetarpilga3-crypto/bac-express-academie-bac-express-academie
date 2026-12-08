// Brand fonts loaded with expo-font. One file per weight declared in tokens.FONTS.
// If loading fails or takes too long, the app renders with system fonts (never blocks).
import { useEffect, useState } from 'react';
import { useFonts } from 'expo-font';
import { Unbounded_700Bold } from '@expo-google-fonts/unbounded/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';

export const FONT_FILES = { Unbounded_700Bold, Inter_400Regular, Inter_600SemiBold, Inter_700Bold, JetBrainsMono_500Medium };
export const FONT_TIMEOUT = 2500;

/** @returns {{ready:boolean, brand:boolean}} ready = render the app; brand = brand fonts usable. */
export function useBrandFonts() {
  const [loaded, error] = useFonts(FONT_FILES);
  const [expired, setExpired] = useState(false);
  useEffect(() => { const id = setTimeout(() => setExpired(true), FONT_TIMEOUT); return () => clearTimeout(id); }, []);
  return { ready: loaded || !!error || expired, brand: loaded && !error };
}
