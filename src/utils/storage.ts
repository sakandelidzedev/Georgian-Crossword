import AsyncStorage from '@react-native-async-storage/async-storage';

const UNLOCKED_LEVELS_KEY = '@crossword_unlocked_levels';
const LEVEL_STARS_KEY = '@crossword_level_stars';

export const getUnlockedLevels = async (): Promise<string[]> => {
  try {
    const jsonValue = await AsyncStorage.getItem(UNLOCKED_LEVELS_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : ['easy-1']; // Level 1 is always unlocked
  } catch (e) {
    console.error("Error reading unlocked levels", e);
    return ['easy-1'];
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
  fastWins: number; // Completed under 60 seconds
  flawlessWins: number; // Completed with 0 errors
}

const defaultStats: AppStats = {
  wordsGuessed: 0,
  levelsCompleted: 0,
  currentStreak: 0,
  totalPlayTime: 0,
  fastWins: 0,
  flawlessWins: 0,
};

export const getStats = async (): Promise<AppStats> => {
  try {
    const jsonValue = await AsyncStorage.getItem(STATS_KEY);
    return jsonValue != null ? { ...defaultStats, ...JSON.parse(jsonValue) } : defaultStats;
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
    if (updates.fastWins) newStats.fastWins = (newStats.fastWins || 0) + updates.fastWins;
    if (updates.flawlessWins) newStats.flawlessWins = (newStats.flawlessWins || 0) + updates.flawlessWins;
    if (updates.currentStreak !== undefined) newStats.currentStreak = updates.currentStreak;
    
    await AsyncStorage.setItem(STATS_KEY, JSON.stringify(newStats));
  } catch (e) {
    console.error("Error updating stats", e);
  }
};

const STREAK_KEY = '@crossword_streak_v2';
const STREAK_FREEZES_KEY = '@crossword_streak_freezes_v1';

export const getStreakFreezes = async (): Promise<number> => {
  try {
    const val = await AsyncStorage.getItem(STREAK_FREEZES_KEY);
    return val != null ? parseInt(val, 10) : 0;
  } catch (e) {
    return 0;
  }
};

export const setStreakFreezes = async (count: number): Promise<void> => {
  try {
    await AsyncStorage.setItem(STREAK_FREEZES_KEY, Math.max(0, Math.min(count, 2)).toString());
  } catch (e) {
    console.error('Error saving streak freezes', e);
  }
};

export interface StreakData {
  currentStreak: number;
  bestStreak: number;
  lastLoginDate: string;
}

export const getStreakData = async (): Promise<StreakData> => {
  try {
    const jsonValue = await AsyncStorage.getItem(STREAK_KEY);
    if (jsonValue) {
      return JSON.parse(jsonValue);
    }
    return { currentStreak: 1, bestStreak: 1, lastLoginDate: '' };
  } catch (e) {
    return { currentStreak: 1, bestStreak: 1, lastLoginDate: '' };
  }
};

export const checkAndUpdateDailyStreak = async (): Promise<{
  streak: number;
  isNewDay: boolean;
  rewardCoins: number;
  rewardSpins: number;
  freezeUsed: boolean;
}> => {
  try {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    const current = await getStreakData();
    if (current.lastLoginDate === todayStr) {
      return { streak: current.currentStreak, isNewDay: false, rewardCoins: 0, rewardSpins: 0, freezeUsed: false };
    }

    let newStreak = 1;
    let freezeUsed = false;
    if (current.lastLoginDate) {
      const [ly, lm, ld] = current.lastLoginDate.split('-').map(Number);
      const lastMidnight = new Date(ly, lm - 1, ld).getTime();
      const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
      const diffDays = Math.round((todayMidnight - lastMidnight) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        newStreak = current.currentStreak + 1;
      } else if (diffDays <= 0) {
        newStreak = current.currentStreak;
      } else if (diffDays === 2) {
        const freezes = await getStreakFreezes();
        if (freezes > 0) {
          await setStreakFreezes(freezes - 1);
          newStreak = current.currentStreak + 1;
          freezeUsed = true;
        } else {
          newStreak = 1;
        }
      } else {
        newStreak = 1; // Streak broken
      }
    }

    const bestStreak = Math.max(current.bestStreak || 1, newStreak);
    const updatedData: StreakData = {
      currentStreak: newStreak,
      bestStreak,
      lastLoginDate: todayStr,
    };

    await AsyncStorage.setItem(STREAK_KEY, JSON.stringify(updatedData));
    await updateStats({ currentStreak: newStreak });

    // Calculate milestone rewards
    let rewardCoins = 20 + Math.min(newStreak * 5, 50); // Scale up to 70 coins per day
    let rewardSpins = 0;

    if (newStreak === 3) { rewardCoins += 30; rewardSpins += 1; }
    else if (newStreak === 7) { rewardCoins += 100; rewardSpins += 2; }
    else if (newStreak === 14) { rewardCoins += 200; rewardSpins += 3; }
    else if (newStreak === 30) { rewardCoins += 500; rewardSpins += 5; }

    return {
      streak: newStreak,
      isNewDay: true,
      rewardCoins,
      rewardSpins,
      freezeUsed,
    };
  } catch (e) {
    return { streak: 1, isNewDay: false, rewardCoins: 20, rewardSpins: 0, freezeUsed: false };
  }
};

const WORDLE_STATE_PREFIX = '@wordle_state_';
const WORDLE_STATS_KEY = '@wordle_stats_v1';

export interface WordleState {
  guesses: string[];
  isWon: boolean;
  isOver: boolean;
  date: string;
}

export interface WordleStats {
  played: number;
  won: number;
  currentStreak: number;
  maxStreak: number;
  guessDistribution: Record<number, number>;
}

const defaultWordleStats: WordleStats = {
  played: 0,
  won: 0,
  currentStreak: 0,
  maxStreak: 0,
  guessDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
};

export const getWordleState = async (dateStr: string): Promise<WordleState | null> => {
  try {
    const val = await AsyncStorage.getItem(`${WORDLE_STATE_PREFIX}${dateStr}`);
    return val ? JSON.parse(val) : null;
  } catch (e) {
    return null;
  }
};

export const saveWordleState = async (dateStr: string, state: WordleState): Promise<void> => {
  try {
    await AsyncStorage.setItem(`${WORDLE_STATE_PREFIX}${dateStr}`, JSON.stringify(state));
  } catch (e) {
    console.error("Error saving wordle state", e);
  }
};

export const getWordleStats = async (): Promise<WordleStats> => {
  try {
    const val = await AsyncStorage.getItem(WORDLE_STATS_KEY);
    return val ? { ...defaultWordleStats, ...JSON.parse(val) } : defaultWordleStats;
  } catch (e) {
    return defaultWordleStats;
  }
};

export const updateWordleStats = async (won: boolean, attempts: number): Promise<WordleStats> => {
  try {
    const stats = await getWordleStats();
    stats.played += 1;
    if (won) {
      stats.won += 1;
      stats.currentStreak += 1;
      stats.maxStreak = Math.max(stats.maxStreak, stats.currentStreak);
      stats.guessDistribution[attempts] = (stats.guessDistribution[attempts] || 0) + 1;
    } else {
      stats.currentStreak = 0;
    }
    await AsyncStorage.setItem(WORDLE_STATS_KEY, JSON.stringify(stats));
    return stats;
  } catch (e) {
    return defaultWordleStats;
  }
};

const MYSTERY_CHEST_KEY = '@crossword_last_mystery_chest_v1';
const CHEST_COOLDOWN_MS = 4 * 60 * 60 * 1000; // 4 hours

export const getMysteryChestStatus = async (): Promise<{ canClaim: boolean; remainingSeconds: number }> => {
  try {
    const val = await AsyncStorage.getItem(MYSTERY_CHEST_KEY);
    if (!val) {
      return { canClaim: true, remainingSeconds: 0 };
    }
    const lastTime = parseInt(val, 10);
    const now = Date.now();
    const diff = now - lastTime;
    if (diff >= CHEST_COOLDOWN_MS) {
      return { canClaim: true, remainingSeconds: 0 };
    }
    return {
      canClaim: false,
      remainingSeconds: Math.ceil((CHEST_COOLDOWN_MS - diff) / 1000),
    };
  } catch (e) {
    return { canClaim: true, remainingSeconds: 0 };
  }
};

export const claimMysteryChest = async (): Promise<{ coins: number; spins: number }> => {
  try {
    const coinsReward = Math.floor(Math.random() * 40) + 25; // 25 to 65 coins
    const spinsReward = Math.random() > 0.4 ? 1 : 0; // 60% chance of ticket

    const currentCoins = await getCoins();
    await setCoins(currentCoins + coinsReward);
    await AsyncStorage.setItem(MYSTERY_CHEST_KEY, Date.now().toString());

    return { coins: coinsReward, spins: spinsReward };
  } catch (e) {
    return { coins: 30, spins: 0 };
  }
};

const ANAGRAM_HIGH_SCORE_KEY = '@anagram_high_score_v1';
const ANAGRAM_TOTAL_SOLVED_KEY = '@anagram_total_solved_v1';

export const getAnagramStats = async (): Promise<{ highScore: number; totalSolved: number }> => {
  try {
    const hs = await AsyncStorage.getItem(ANAGRAM_HIGH_SCORE_KEY);
    const ts = await AsyncStorage.getItem(ANAGRAM_TOTAL_SOLVED_KEY);
    return {
      highScore: hs ? parseInt(hs, 10) : 0,
      totalSolved: ts ? parseInt(ts, 10) : 0,
    };
  } catch (e) {
    return { highScore: 0, totalSolved: 0 };
  }
};

export const saveAnagramResult = async (score: number, solvedInGame: number): Promise<{ highScore: number; totalSolved: number; isNewRecord: boolean }> => {
  try {
    const current = await getAnagramStats();
    const isNewRecord = score > current.highScore;
    const newHigh = Math.max(current.highScore, score);
    const newTotal = current.totalSolved + solvedInGame;

    await AsyncStorage.setItem(ANAGRAM_HIGH_SCORE_KEY, newHigh.toString());
    await AsyncStorage.setItem(ANAGRAM_TOTAL_SOLVED_KEY, newTotal.toString());
    return { highScore: newHigh, totalSolved: newTotal, isNewRecord };
  } catch (e) {
    return { highScore: score, totalSolved: solvedInGame, isNewRecord: false };
  }
};

// Word of the Day (WOTD)
const WOTD_CLAIMED_DATE_KEY = '@crossword_wotd_claimed_date_v1';

export const isWordOfTheDayClaimed = async (dateStr: string): Promise<boolean> => {
  try {
    const val = await AsyncStorage.getItem(WOTD_CLAIMED_DATE_KEY);
    return val === dateStr;
  } catch (e) {
    return false;
  }
};

export const claimWordOfTheDayBonus = async (dateStr: string): Promise<number> => {
  try {
    const currentCoins = await getCoins();
    const reward = 5;
    await setCoins(currentCoins + reward);
    await AsyncStorage.setItem(WOTD_CLAIMED_DATE_KEY, dateStr);
    return reward;
  } catch (e) {
    return 0;
  }
};

// Word Search Mode Progress
const WORD_SEARCH_COMPLETED_KEY = '@crossword_word_search_completed_v1';

export const getWordSearchCompletedThemes = async (): Promise<string[]> => {
  try {
    const val = await AsyncStorage.getItem(WORD_SEARCH_COMPLETED_KEY);
    return val ? JSON.parse(val) : [];
  } catch (e) {
    return [];
  }
};

export const markWordSearchThemeCompleted = async (themeId: string): Promise<void> => {
  try {
    const list = await getWordSearchCompletedThemes();
    if (!list.includes(themeId)) {
      list.push(themeId);
      await AsyncStorage.setItem(WORD_SEARCH_COMPLETED_KEY, JSON.stringify(list));
    }
  } catch (e) {
    console.error(e);
  }
};

// Proverbs Mode Progress
const PROVERBS_COMPLETED_KEY = '@crossword_proverbs_completed_v1';

export const getProverbsCompleted = async (): Promise<string[]> => {
  try {
    const val = await AsyncStorage.getItem(PROVERBS_COMPLETED_KEY);
    return val ? JSON.parse(val) : [];
  } catch (e) {
    return [];
  }
};

export const markProverbCompleted = async (proverbId: string): Promise<void> => {
  try {
    const list = await getProverbsCompleted();
    if (!list.includes(proverbId)) {
      list.push(proverbId);
      await AsyncStorage.setItem(PROVERBS_COMPLETED_KEY, JSON.stringify(list));
    }
  } catch (e) {
    console.error(e);
  }
};

// Skip Passes Booster
const SKIP_PASSES_KEY = '@crossword_skip_passes_v1';

export const getSkipPasses = async (): Promise<number> => {
  try {
    const val = await AsyncStorage.getItem(SKIP_PASSES_KEY);
    return val ? parseInt(val, 10) : 0;
  } catch (e) {
    return 0;
  }
};

export const setSkipPasses = async (count: number): Promise<void> => {
  try {
    await AsyncStorage.setItem(SKIP_PASSES_KEY, Math.max(0, count).toString());
  } catch (e) {
    console.error(e);
  }
};

// Heritage Collectible Cards
const UNLOCKED_CARDS_KEY = '@crossword_unlocked_cards_v1';

export const getUnlockedCards = async (): Promise<string[]> => {
  try {
    const val = await AsyncStorage.getItem(UNLOCKED_CARDS_KEY);
    // Starter cards: 'card-qvevri' and 'card-vardzia' are unlocked by default for new players
    return val ? JSON.parse(val) : ['card-qvevri', 'card-vardzia'];
  } catch (e) {
    return ['card-qvevri', 'card-vardzia'];
  }
};

export const unlockCard = async (cardId: string): Promise<boolean> => {
  try {
    const unlocked = await getUnlockedCards();
    if (!unlocked.includes(cardId)) {
      unlocked.push(cardId);
      await AsyncStorage.setItem(UNLOCKED_CARDS_KEY, JSON.stringify(unlocked));
      return true; // Newly unlocked
    }
    return false; // Already had it
  } catch (e) {
    console.error('Error unlocking card', e);
    return false;
  }
};

