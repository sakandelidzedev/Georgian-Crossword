import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { ThemeId } from '../theme';

interface AppState {
  isSmartKeyboard: boolean;
  toggleSmartKeyboard: () => void;

  soundEnabled: boolean;
  toggleSound: () => void;

  currentTheme: ThemeId;
  unlockedThemes: ThemeId[];
  setTheme: (theme: ThemeId) => void;
  unlockTheme: (theme: ThemeId) => void;
  
  _hasHydrated: boolean;
  setHydrated: () => void;
  language: 'ka' | 'en';
  setLanguage: (lang: 'ka' | 'en') => void;
}

export const useAppStore = create<AppState>()((set, get) => ({
  isSmartKeyboard: false,
  toggleSmartKeyboard: () => {
    const newVal = !get().isSmartKeyboard;
    set({ isSmartKeyboard: newVal });
    AsyncStorage.setItem('@crossword_smart_keyboard', JSON.stringify(newVal)).catch(() => {});
  },

  soundEnabled: true,
  toggleSound: () => {
    const newVal = !get().soundEnabled;
    set({ soundEnabled: newVal });
    AsyncStorage.setItem('@crossword_sound_enabled', JSON.stringify(newVal)).catch(() => {});
  },

  currentTheme: 'default',
  unlockedThemes: ['default'],
  _hasHydrated: false,
  setHydrated: () => set({ _hasHydrated: true }),
  language: 'ka',
  setLanguage: (lang) => set({ language: lang }),

  setTheme: (theme) => {
    set({ currentTheme: theme });
    AsyncStorage.setItem('@crossword_current_theme', theme).catch(() => {});
  },
  
  unlockTheme: (theme) => {
    const { unlockedThemes } = get();
    if (!unlockedThemes.includes(theme)) {
      const newUnlocked = [...unlockedThemes, theme];
      set({ unlockedThemes: newUnlocked });
      AsyncStorage.setItem('@crossword_unlocked_themes', JSON.stringify(newUnlocked)).catch(() => {});
    }
  },
}));

export const loadSettings = async () => {
  try {
    const theme = await AsyncStorage.getItem('@crossword_current_theme');
    const unlocked = await AsyncStorage.getItem('@crossword_unlocked_themes');
    const smartKbd = await AsyncStorage.getItem('@crossword_smart_keyboard');
    const soundEnabled = await AsyncStorage.getItem('@crossword_sound_enabled');
    
    if (theme) {
      useAppStore.setState({ currentTheme: theme as ThemeId });
    }
    if (unlocked) {
      useAppStore.setState({ unlockedThemes: JSON.parse(unlocked) });
    }
    if (smartKbd !== null) {
      useAppStore.setState({ isSmartKeyboard: JSON.parse(smartKbd) });
    }
    if (soundEnabled !== null) {
      useAppStore.setState({ soundEnabled: JSON.parse(soundEnabled) });
    }
    
    useAppStore.setState({ _hasHydrated: true });
  } catch (e) {
    console.error("Failed to load settings", e);
  }
};
