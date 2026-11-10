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

export const getAllLevels = (): CrosswordLevel[] => {
  return crosswordCategories.flatMap(c => c.levels);
};

export const getDailyLevel = (customDateStr?: string): CrosswordLevel => {
  const today = new Date();
  const dateStr = customDateStr || `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const dailyId = `daily-${dateStr}`;
  const generated = generateCrossword(dailyId, dateStr);
  
  if (generated) {
    return generated;
  }
  
  const all = getAllLevels();
  let dayHash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    dayHash = (dayHash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  const baseLevel = all[dayHash % all.length];
  
  return {
    ...baseLevel,
    id: dailyId,
    levelNumber: 999, // 999 indicates it's a daily level
  };
};