import AsyncStorage from '@react-native-async-storage/async-storage';

const UNLOCKED_LEVELS_KEY = '@crossword_unlocked_levels';
const LEVEL_STARS_KEY = '@crossword_level_stars';

export const getUnlockedLevels = async (): Promise<string[]> => {
  try {
    const jsonValue = await AsyncStorage.getItem(UNLOCKED_LEVELS_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : ['level-1']; // Level 1 is always unlocked
  } catch (e) {
    console.error("Error reading unlocked levels", e);
    return ['level-1'];
  }
};

export const unlockLevel = async (levelId: string): Promise<void> => {
  try {
    const unlocked = await getUnlockedLevels();
    if (!unlocked.includes(levelId)) {
      unlocked.push(levelId);
      await AsyncStorage.setItem(UNLOCKED_LEVELS_KEY, JSON.stringify(unlocked));
    }
  } catch (e) {
    console.error("Error saving unlocked level", e);
  }
};

export const setUnlockedLevelsStorage = async (levels: string[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(UNLOCKED_LEVELS_KEY, JSON.stringify(levels));
  } catch (e) {
    console.error("Error setting unlocked levels", e);
  }
};

export const getLevelStars = async (): Promise<Record<string, number>> => {
  try {
    const jsonValue = await AsyncStorage.getItem(LEVEL_STARS_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : {};
  } catch (e) {
    console.error("Error reading stars", e);
    return {};
  }
};

export const saveLevelStars = async (levelId: string, stars: number): Promise<void> => {
  try {
    const currentStars = await getLevelStars();
    if (!currentStars[levelId] || stars > currentStars[levelId]) {
      currentStars[levelId] = stars;
      await AsyncStorage.setItem(LEVEL_STARS_KEY, JSON.stringify(currentStars));
    }
  } catch (e) {
    console.error("Error saving stars", e);
  }
};

const COINS_KEY = '@crossword_coins';
const INITIAL_COINS = 50;

export const getCoins = async (): Promise<number> => {
  try {
    const jsonValue = await AsyncStorage.getItem(COINS_KEY);
    return jsonValue != null ? parseInt(jsonValue) : INITIAL_COINS;
  } catch (e) {
    console.error("Error reading coins", e);
    return INITIAL_COINS;
  }
};

export const setCoins = async (coins: number) => {
  try {
    await AsyncStorage.setItem(COINS_KEY, coins.toString());
  } catch (error) {
    console.error('Error saving coins', error);
  }
};

const LAST_LOGIN_KEY = '@crossword_last_login';

export const getLastLoginDate = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(LAST_LOGIN_KEY);
  } catch (error) {
    console.error('Error getting last login', error);
    return null;
  }
};

export const setLastLoginDate = async (dateStr: string) => {
  try {
    await AsyncStorage.setItem(LAST_LOGIN_KEY, dateStr);
  } catch (error) {
    console.error('Error setting last login', error);
  }
};

const BOARD_STATE_PREFIX = '@crossword_board_v2_';

export const getSavedBoardState = async (levelId: string): Promise<Record<string, string>> => {
  try {
    const jsonValue = await AsyncStorage.getItem(`${BOARD_STATE_PREFIX}${levelId}`);
    return jsonValue != null ? JSON.parse(jsonValue) : {};
  } catch (e) {
    console.error("Error reading board state", e);
    return {};
  }
};

export const saveBoardState = async (levelId: string, state: Record<string, string>): Promise<void> => {
  try {
    await AsyncStorage.setItem(`${BOARD_STATE_PREFIX}${levelId}`, JSON.stringify(state));
  } catch (e) {
    console.error("Error saving board state", e);
  }
};

const STATS_KEY = '@crossword_stats';

export const clearAllProgress = async (): Promise<void> => {
  try {
    // Explicitly remove known non-dynamic keys
    await AsyncStorage.removeItem(UNLOCKED_LEVELS_KEY);
    await AsyncStorage.removeItem(LEVEL_STARS_KEY);
    await AsyncStorage.removeItem(COINS_KEY);
    await AsyncStorage.removeItem(STATS_KEY);
    await AsyncStorage.removeItem(LAST_LOGIN_KEY);
    
    // Attempt to remove dynamic ones (like quests, spins, board state)
    const keys = await AsyncStorage.getAllKeys();
    if (keys && keys.length > 0) {
      const keysToRemove = keys.filter(key => 
        key.startsWith('@crossword_') && 
        !['@crossword_smart_keyboard', '@crossword_sound_enabled', '@crossword_current_theme', '@crossword_unlocked_themes'].includes(key)
      );
      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
      }
    }
  } catch (e) {
    console.error("Error clearing progress", e);
  }
};

const TIME_STATE_PREFIX = '@crossword_time_';

export const getSavedTime = async (levelId: string): Promise<number> => {
  try {
    const jsonValue = await AsyncStorage.getItem(`${TIME_STATE_PREFIX}${levelId}`);
    return jsonValue != null ? parseInt(jsonValue, 10) : 0;
  } catch (e) {
    console.error("Error reading time state", e);
    return 0;
  }
};

export const saveTime = async (levelId: string, timeSeconds: number): Promise<void> => {
  try {
    await AsyncStorage.setItem(`${TIME_STATE_PREFIX}${levelId}`, timeSeconds.toString());
  } catch (e) {
    console.error("Error saving time state", e);
  }
};

export interface AppStats {
  wordsGuessed: number;
  levelsCompleted: number;
  currentStreak: number;
  totalPlayTime: number;
}

const defaultStats: AppStats = {
  wordsGuessed: 0,
  levelsCompleted: 0,
  currentStreak: 0,
  totalPlayTime: 0,
};

export const getStats = async (): Promise<AppStats> => {
  try {
    const jsonValue = await AsyncStorage.getItem(STATS_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : defaultStats;
  } catch (e) {
    return defaultStats;
  }
};

export const updateStats = async (updates: Partial<AppStats>): Promise<void> => {
  try {
    const current = await getStats();
    const newStats = { ...current };
    if (updates.wordsGuessed) newStats.wordsGuessed += updates.wordsGuessed;
    if (updates.levelsCompleted) newStats.levelsCompleted += updates.levelsCompleted;
    if (updates.totalPlayTime) newStats.totalPlayTime += updates.totalPlayTime;
    if (updates.currentStreak !== undefined) newStats.currentStreak = updates.currentStreak;
    
    await AsyncStorage.setItem(STATS_KEY, JSON.stringify(newStats));
  } catch (e) {
    console.error("Error updating stats", e);
  }
};
