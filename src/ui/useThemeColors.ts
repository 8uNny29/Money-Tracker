import { useColorScheme } from 'react-native';
import { darkPalette, palette } from './tokens';

export function useThemeColors() {
  return useColorScheme() === 'dark' ? darkPalette : palette;
}
