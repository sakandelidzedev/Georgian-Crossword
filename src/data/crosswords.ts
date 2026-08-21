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

export const getDailyLevel = (): CrosswordLevel => {
  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const dailyId = `daily-${dateStr}`;
  const generated = generateCrossword(dailyId, dateStr);
  
  if (generated) {
    return generated;
  }
  
  const all = getAllLevels();
  const baseLevel = all[0];
  
  return {
    ...baseLevel,
    id: dailyId,
    levelNumber: 999, // 999 indicates it's a daily level
  };
};