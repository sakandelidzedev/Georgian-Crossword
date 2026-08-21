import AsyncStorage from '@react-native-async-storage/async-storage';

const QUESTS_KEY = '@crossword_quests_v5';
const SPINS_KEY = '@crossword_spins_v5';
const DATE_KEY = '@crossword_quests_date_v5';

export interface Quest {
  id: string;
  title: string;
  type: 'words' | 'levels' | 'time';
  target: number;
  progress: number;
  rewardSpins: number;
  completed: boolean;
  claimed: boolean;
  category?: string;
}

const DEFAULT_QUESTS: Quest[] = [
  { id: 'q1', title: 'გამოიცანი 10 სიტყვა', type: 'words', target: 10, progress: 0, rewardSpins: 1, completed: false, claimed: false },
  { id: 'q2', title: 'გამოიცანი 50 სიტყვა', type: 'words', target: 50, progress: 0, rewardSpins: 2, completed: false, claimed: false },
  { id: 'q4', title: 'დაასრულე 5 დონე', type: 'levels', target: 5, progress: 0, rewardSpins: 1, completed: false, claimed: false },
  { id: 'q5', title: 'დაასრულე 10 დონე', type: 'levels', target: 10, progress: 0, rewardSpins: 2, completed: false, claimed: false },
  { id: 'q8', title: 'დაასრულე 20 დონე', type: 'levels', target: 20, progress: 0, rewardSpins: 3, completed: false, claimed: false },
  { id: 'q9', title: 'დაასრულე 30 დონე', type: 'levels', target: 30, progress: 0, rewardSpins: 4, completed: false, claimed: false },
  { id: 'q10', title: 'დაასრულე 50 დონე', type: 'levels', target: 50, progress: 0, rewardSpins: 5, completed: false, claimed: false },
  { id: 'q11', title: 'დაასრულე 70 დონე', type: 'levels', target: 70, progress: 0, rewardSpins: 7, completed: false, claimed: false },
  
  // Category quests
  { id: 'qc1', title: 'გეოგრაფია: 5 დონე', type: 'levels', target: 5, category: 'geography', progress: 0, rewardSpins: 2, completed: false, claimed: false },
  { id: 'qc2', title: 'ისტორია: 5 დონე', type: 'levels', target: 5, category: 'history', progress: 0, rewardSpins: 2, completed: false, claimed: false },
  { id: 'qc3', title: 'ლიტერატურა: 5 დონე', type: 'levels', target: 5, category: 'literature', progress: 0, rewardSpins: 2, completed: false, claimed: false },
  { id: 'qc4', title: 'კინო და თეატრი: 5 დონე', type: 'levels', target: 5, category: 'cinema', progress: 0, rewardSpins: 2, completed: false, claimed: false },
  { id: 'qc5', title: 'სპორტი: 5 დონე', type: 'levels', target: 5, category: 'sports', progress: 0, rewardSpins: 2, completed: false, claimed: false },
  { id: 'qc6', title: 'მითოლოგია: 5 დონე', type: 'levels', target: 5, category: 'mythology', progress: 0, rewardSpins: 2, completed: false, claimed: false },
  { id: 'qc7', title: 'კულინარია: 5 დონე', type: 'levels', target: 5, category: 'culinary', progress: 0, rewardSpins: 2, completed: false, claimed: false },
  
  { id: 'q6', title: 'ითამაშე 5 წუთი', type: 'time', target: 300, progress: 0, rewardSpins: 1, completed: false, claimed: false },
  { id: 'q7', title: 'ითამაშე 15 წუთი', type: 'time', target: 900, progress: 0, rewardSpins: 2, completed: false, claimed: false },
  { id: 'q12', title: 'ითამაშე 30 წუთი', type: 'time', target: 1800, progress: 0, rewardSpins: 3, completed: false, claimed: false },
];

const getTodayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const getQuests = async (): Promise<Quest[]> => {
  try {
    const savedDate = await AsyncStorage.getItem(DATE_KEY);
    const today = getTodayString();
    
    if (savedDate !== today) {
      await AsyncStorage.setItem(DATE_KEY, today);
      await AsyncStorage.setItem(QUESTS_KEY, JSON.stringify(DEFAULT_QUESTS));
      return DEFAULT_QUESTS;
    }

    const saved = await AsyncStorage.getItem(QUESTS_KEY);
    return saved ? JSON.parse(saved) : DEFAULT_QUESTS;
  } catch (e) {
    return DEFAULT_QUESTS;
  }
};

export const updateQuestProgress = async (type: 'words' | 'levels' | 'time', amount: number, category?: string) => {
  try {
    const quests = await getQuests();
    let updated = false;
    
    const newQuests = quests.map(q => {
      if (q.type === type && !q.completed) {
        if (q.category && q.category !== category) return q;
        
        updated = true;
        const newProgress = Math.min(q.progress + amount, q.target);
        return {
          ...q,
          progress: newProgress,
          completed: newProgress >= q.target
        };
      }
      return q;
    });

    if (updated) {
      await AsyncStorage.setItem(QUESTS_KEY, JSON.stringify(newQuests));
    }
  } catch (e) {
    console.error(e);
  }
};

export const claimQuestReward = async (questId: string): Promise<boolean> => {
  try {
    const quests = await getQuests();
    const quest = quests.find(q => q.id === questId);
    if (!quest || !quest.completed || quest.claimed) return false;

    const newQuests = quests.map(q => q.id === questId ? { ...q, claimed: true } : q);
    await AsyncStorage.setItem(QUESTS_KEY, JSON.stringify(newQuests));
    
    await addSpins(quest.rewardSpins);
    return true;
  } catch (e) {
    return false;
  }
};

export const getSpins = async (): Promise<number> => {
  try {
    const spins = await AsyncStorage.getItem(SPINS_KEY);
    return spins != null ? parseInt(spins, 10) : 1; // 1 free spin initially
  } catch (e) {
    return 1;
  }
};

export const addSpins = async (amount: number) => {
  try {
    const current = await getSpins();
    await AsyncStorage.setItem(SPINS_KEY, (current + amount).toString());
  } catch (e) {
    console.error(e);
  }
};
