export type Direction = 'across' | 'down';

import { generateCrossword } from '../utils/generator';
import generatedData from './generatedLevels.json';

export interface CrosswordWord {
  id: string;
  number: number;
  word: string;
  direction: Direction;
  row: number;
  col: number;
  clue: string;
}

export interface CrosswordLevel {
  id: string;
  levelNumber: number;
  rows: number;
  cols: number;
  words: CrosswordWord[];
}

export interface CrosswordCategory {
  id: string;
  name: string;
  description: string;
  levels: CrosswordLevel[];
}

export const crosswordCategories: CrosswordCategory[] = generatedData as CrosswordCategory[];

// Precomputed cached levels and fast O(1) level map for high performance
const ALL_LEVELS_CACHE: CrosswordLevel[] = crosswordCategories.flatMap(c => c.levels);
const LEVEL_MAP: Map<string, CrosswordLevel> = new Map(ALL_LEVELS_CACHE.map(lvl => [lvl.id, lvl]));

export const getAllLevels = (): CrosswordLevel[] => {
  return ALL_LEVELS_CACHE;
};

export const getLevelById = (id: string): CrosswordLevel | undefined => {
  return LEVEL_MAP.get(id);
};

// In-memory cache for daily generated levels to avoid repeated generation spikes
const dailyLevelCache: Record<string, CrosswordLevel> = {};

export const getDailyLevel = (customDateStr?: string): CrosswordLevel => {
  const today = new Date();
  const dateStr = customDateStr || `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  
  if (dailyLevelCache[dateStr]) {
    return dailyLevelCache[dateStr];
  }

  const dailyId = `daily-${dateStr}`;
  const generated = generateCrossword(dailyId, dateStr);
  
  if (generated) {
    dailyLevelCache[dateStr] = generated;
    return generated;
  }
  
  const all = ALL_LEVELS_CACHE;
  let dayHash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    dayHash = (dayHash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  const baseLevel = all[dayHash % all.length];
  
  const fallbackLevel: CrosswordLevel = {
    ...baseLevel,
    id: dailyId,
    levelNumber: 999, // 999 indicates it's a daily level
  };

  dailyLevelCache[dateStr] = fallbackLevel;
  return fallbackLevel;
};