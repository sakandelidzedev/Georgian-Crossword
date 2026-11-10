import AsyncStorage from '@react-native-async-storage/async-storage';
import { getStats, getLevelStars, getWordleStats, getAnagramStats, getStreakData, getCoins, setCoins as updateCoinsStorage, getWordSearchCompletedThemes, getProverbsCompleted } from './storage';

const CLAIMED_ACHIEVEMENTS_KEY = '@crossword_claimed_achievements_v1';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  rewardCoins: number;
  target: number;
  current: number;
  isUnlocked: boolean;
  isClaimed: boolean;
}

export interface AchievementConfig {
  id: string;
  title: string;
  description: string;
  icon: string;
  rewardCoins: number;
  target: number;
  getProgress: (data: {
    levelsCompleted: number;
    wordsGuessed: number;
    fastWins: number;
    flawlessWins: number;
    totalStars: number;
    streak: number;
    wordleWon: number;
    anagramBest: number;
    wordSearchThemes: number;
    proverbsWon: number;
  }) => number;
}

export const ACHIEVEMENTS_CONFIG: AchievementConfig[] = [
  {
    id: 'first_win',
    title: 'პირველი ნაბიჯი',
    description: 'დაასრულე შენი პირველი კროსვორდი',
    icon: '🎯',
    rewardCoins: 25,
    target: 1,
    getProgress: (d) => d.levelsCompleted,
  },
  {
    id: 'flawless_1',
    title: 'უშეცდომო ოსტატი',
    description: 'დაასრულე კროსვორდი 0 შეცდომით',
    icon: '✨',
    rewardCoins: 30,
    target: 1,
    getProgress: (d) => d.flawlessWins,
  },
  {
    id: 'speed_demon',
    title: 'სისწრაფის რეკორდი',
    description: 'დაასრულე კროსვორდი 60 წამზე ნაკლებში',
    icon: '⚡',
    rewardCoins: 50,
    target: 1,
    getProgress: (d) => d.fastWins,
  },
  {
    id: 'words_50',
    title: 'სიტყვათა მცოდნე',
    description: 'გამოიცანი ჯამში 50 სიტყვა',
    icon: '📚',
    rewardCoins: 40,
    target: 50,
    getProgress: (d) => d.wordsGuessed,
  },
  {
    id: 'words_200',
    title: 'ლექსიკონის მეფე',
    description: 'გამოიცანი ჯამში 200 სიტყვა',
    icon: '📖',
    rewardCoins: 100,
    target: 200,
    getProgress: (d) => d.wordsGuessed,
  },
  {
    id: 'levels_10',
    title: 'გამოცდილი მოთამაშე',
    description: 'დაასრულე 10 სხვადასხვა დონე',
    icon: '🥉',
    rewardCoins: 50,
    target: 10,
    getProgress: (d) => d.levelsCompleted,
  },
  {
    id: 'levels_30',
    title: 'მოაზროვნე გონება',
    description: 'დაასრულე 30 სხვადასხვა დონე',
    icon: '🥈',
    rewardCoins: 100,
    target: 30,
    getProgress: (d) => d.levelsCompleted,
  },
  {
    id: 'levels_50',
    title: 'კროსვორდის გენიოსი',
    description: 'დაასრულე 50 სხვადასხვა დონე',
    icon: '🥇',
    rewardCoins: 200,
    target: 50,
    getProgress: (d) => d.levelsCompleted,
  },
  {
    id: 'streak_3',
    title: 'ცეცხლოვანი სტარტი',
    description: 'შეინარჩუნე 3-დღიანი უწყვეტი სერია',
    icon: '🔥',
    rewardCoins: 40,
    target: 3,
    getProgress: (d) => d.streak,
  },
  {
    id: 'streak_7',
    title: 'ერთგული მოთამაშე',
    description: 'შეინარჩუნე 7-დღიანი უწყვეტი სერია',
    icon: '🌟',
    rewardCoins: 100,
    target: 7,
    getProgress: (d) => d.streak,
  },
  {
    id: 'streak_14',
    title: 'ჩემპიონის რიტმი',
    description: 'შეინარჩუნე 14-დღიანი უწყვეტი სერია',
    icon: '👑',
    rewardCoins: 250,
    target: 14,
    getProgress: (d) => d.streak,
  },
  {
    id: 'wordle_3',
    title: 'დღის სიტყვის ოსტატი',
    description: 'მოიგე Wordle (დღის სიტყვა) 3-ჯერ',
    icon: '🟩',
    rewardCoins: 60,
    target: 3,
    getProgress: (d) => d.wordleWon,
  },
  {
    id: 'wordle_10',
    title: 'დღის სიტყვის ვეტერანი',
    description: 'მოიგე Wordle 10-ჯერ',
    icon: '🧩',
    rewardCoins: 150,
    target: 10,
    getProgress: (d) => d.wordleWon,
  },
  {
    id: 'anagram_master',
    title: 'ანაგრამის ჩემპიონი',
    description: 'დააგროვე 300+ ქულა ანაგრამაში',
    icon: '🎯',
    rewardCoins: 75,
    target: 300,
    getProgress: (d) => d.anagramBest,
  },
  {
    id: 'stars_50',
    title: 'ვარსკვლავთმრიცხველი',
    description: 'დააგროვე 50 ვარსკვლავი',
    icon: '⭐',
    rewardCoins: 70,
    target: 50,
    getProgress: (d) => d.totalStars,
  },
  {
    id: 'stars_150',
    title: 'ვარსკვლავური გალაქტიკა',
    description: 'დააგროვე 150 ვარსკვლავი',
    icon: '🌌',
    rewardCoins: 200,
    target: 150,
    getProgress: (d) => d.totalStars,
  },
  {
    id: 'ws_themes_3',
    title: 'სიტყვების მაძიებელი',
    description: 'დაასრულე სიტყვების ძიების 3 თემა',
    icon: '🔍',
    rewardCoins: 50,
    target: 3,
    getProgress: (d) => d.wordSearchThemes,
  },
  {
    id: 'proverbs_5',
    title: 'სიბრძნის მცოდნე',
    description: 'ამოხსენი 5 ქართული ანდაზა',
    icon: '📜',
    rewardCoins: 50,
    target: 5,
    getProgress: (d) => d.proverbsWon,
  },
];

export const getClaimedAchievementIds = async (): Promise<string[]> => {
  try {
    const val = await AsyncStorage.getItem(CLAIMED_ACHIEVEMENTS_KEY);
    return val ? JSON.parse(val) : [];
  } catch (e) {
    return [];
  }
};

export const getAchievements = async (): Promise<Achievement[]> => {
  try {
    const [stats, starsMap, wordleStats, anagramStats, streakData, claimedIds, wsThemes, proverbsCompleted] = await Promise.all([
      getStats(),
      getLevelStars(),
      getWordleStats(),
      getAnagramStats(),
      getStreakData(),
      getClaimedAchievementIds(),
      getWordSearchCompletedThemes(),
      getProverbsCompleted(),
    ]);

    const totalStars = Object.values(starsMap).reduce((sum, val) => sum + val, 0);
    const claimedSet = new Set(claimedIds);

    const aggData = {
      levelsCompleted: stats.levelsCompleted || Object.keys(starsMap).length,
      wordsGuessed: stats.wordsGuessed || 0,
      fastWins: stats.fastWins || 0,
      flawlessWins: stats.flawlessWins || 0,
      totalStars,
      streak: Math.max(streakData.currentStreak || 1, streakData.bestStreak || 1),
      wordleWon: wordleStats.won || 0,
      anagramBest: anagramStats.highScore || 0,
      wordSearchThemes: wsThemes.length,
      proverbsWon: proverbsCompleted.length,
    };

    return ACHIEVEMENTS_CONFIG.map(cfg => {
      const current = Math.min(cfg.getProgress(aggData), cfg.target);
      const isUnlocked = current >= cfg.target;
      const isClaimed = claimedSet.has(cfg.id);

      return {
        id: cfg.id,
        title: cfg.title,
        description: cfg.description,
        icon: cfg.icon,
        rewardCoins: cfg.rewardCoins,
        target: cfg.target,
        current,
        isUnlocked,
        isClaimed,
      };
    });
  } catch (e) {
    console.error('Error computing achievements', e);
    return [];
  }
};

export const claimAchievementReward = async (achievementId: string): Promise<{ success: boolean; rewardCoins: number }> => {
  try {
    const achievements = await getAchievements();
    const item = achievements.find(a => a.id === achievementId);
    if (!item || !item.isUnlocked || item.isClaimed) {
      return { success: false, rewardCoins: 0 };
    }

    const claimed = await getClaimedAchievementIds();
    if (!claimed.includes(achievementId)) {
      claimed.push(achievementId);
      await AsyncStorage.setItem(CLAIMED_ACHIEVEMENTS_KEY, JSON.stringify(claimed));
    }

    const currentCoins = await getCoins();
    const newCoins = currentCoins + item.rewardCoins;
    await updateCoinsStorage(newCoins);

    return { success: true, rewardCoins: item.rewardCoins };
  } catch (e) {
    console.error('Error claiming achievement', e);
    return { success: false, rewardCoins: 0 };
  }
};
