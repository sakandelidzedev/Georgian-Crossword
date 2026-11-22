import 'react-native-reanimated';
import { Stack, usePathname } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import { AppState, Platform, useColorScheme } from 'react-native';
import { useEffect } from 'react';
import { useFonts, NotoSansGeorgian_400Regular, NotoSansGeorgian_700Bold, NotoSansGeorgian_800ExtraBold } from '@expo-google-fonts/noto-sans-georgian';
import { initializeAds } from '../utils/ads';
import { loadSettings } from '../store/useAppStore';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { initAudio } from '../utils/audio';
import { setupDailyNotification } from '../utils/notifications';
import { updateQuestProgress } from '../utils/quests';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const pathname = usePathname();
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

  // Keep clean Georgian browser tab title on web
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const titles: Record<string, string> = {
      '/': 'ქართული კროსვორდი',
      '/wordle': 'Wordle • ქართული კროსვორდი',
      '/mini': '5×5 მინი • ქართული კროსვორდი',
      '/marathon': 'მარათონი • ქართული კროსვორდი',
      '/wordsearch': 'სიტყვების ძიება • ქართული კროსვორდი',
      '/proverbs': 'ანდაზები • ქართული კროსვორდი',
      '/anagram': 'ანაგრამა • ქართული კროსვორდი',
      '/album': 'საგანძური • ქართული კროსვორდი',
      '/wheel': 'ბორბალი და მისიები • ქართული კროსვორდი',
      '/shop': 'მაღაზია • ქართული კროსვორდი',
      '/stats': 'სტატისტიკა • ქართული კროსვორდი',
      '/settings': 'პარამეტრები • ქართული კროსვორდი',
    };
    document.title = titles[pathname] || 'ქართული კროსვორდი';
  }, [pathname]);

  // Global active play-time tracker for daily 'time' missions across all game modes
  useEffect(() => {
    if (!fontsLoaded) return;
    let isActive = AppState.currentState === 'active';
    const sub = AppState.addEventListener('change', (nextState) => {
      isActive = nextState === 'active';
    });

    const interval = setInterval(() => {
      const visibleOnWeb = Platform.OS !== 'web' || (typeof document !== 'undefined' && document.visibilityState === 'visible');
      if (isActive && visibleOnWeb) {
        updateQuestProgress('time', 15).catch(() => {});
      }
    }, 15000);

    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ErrorBoundary>
        <Stack screenOptions={{ headerShown: false, title: 'ქართული კროსვორდი' }} />
      </ErrorBoundary>
    </ThemeProvider>
  );
}
