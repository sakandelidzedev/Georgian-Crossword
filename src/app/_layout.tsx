import 'react-native-reanimated';
import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';
import { useEffect } from 'react';
import { useFonts, NotoSansGeorgian_400Regular, NotoSansGeorgian_700Bold, NotoSansGeorgian_800ExtraBold } from '@expo-google-fonts/noto-sans-georgian';
import { initializeAds } from '../utils/ads';
import { loadSettings } from '../store/useAppStore';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { initAudio } from '../utils/audio';
import { setupDailyNotification } from '../utils/notifications';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    NotoSansGeorgian_400Regular,
    NotoSansGeorgian_700Bold,
    NotoSansGeorgian_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
      
      // Safely initialize native SDKs after React mounts
      try {
        loadSettings();
        initializeAds();
        initAudio();
        setupDailyNotification();
      } catch (e) {
        console.error("Error initializing app services", e);
      }
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ErrorBoundary>
        <Stack screenOptions={{ headerShown: false }} />
      </ErrorBoundary>
    </ThemeProvider>
  );
}
