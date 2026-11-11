import { CrosswordLevel, CrosswordWord } from '../data/crosswords';
import { DICTIONARY, DictionaryWord } from '../data/dictionary';

interface PlacedWord {
  wordStr: string;
  clue: string;
  row: number;
  col: number;
  direction: 'across' | 'down';
}

function mulberry32(a: number) {
  return function() {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

function shuffleArray<T>(array: T[], randomFunc: () => number): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(randomFunc() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function isValidPlacement(
  word: string,
  startRow: number,
  startCol: number,
  direction: 'across' | 'down',
  grid: Map<string, string>,
  placedWords: PlacedWord[]
): boolean {
  const wordLen = word.length;
  const endRow = direction === 'down' ? startRow + wordLen - 1 : startRow;
  const endCol = direction === 'across' ? startCol + wordLen - 1 : startCol;

  // Prevent parallel touching or collinear overlapping words in the same line
  for (const pw of placedWords) {
    if (pw.direction === direction) {
      if (direction === 'across' && pw.row === startRow) {
        const pwEndCol = pw.col + pw.wordStr.length - 1;
        if (!(endCol < pw.col - 1 || startCol > pwEndCol + 1)) return false;
      } else if (direction === 'down' && pw.col === startCol) {
        const pwEndRow = pw.row + pw.wordStr.length - 1;
        if (!(endRow < pw.row - 1 || startRow > pwEndRow + 1)) return false;
      }
    }
  }

  for (let i = 0; i < word.length; i++) {
    const r = direction === 'across' ? startRow : startRow + i;
    const c = direction === 'across' ? startCol + i : startCol;

    // Check if cell is occupied by a different letter
    const cellKey = `${r}-${c}`;
    if (grid.has(cellKey) && grid.get(cellKey) !== word[i]) {
      return false;
    }

    // Check surrounding cells to prevent parallel touching
    const isIntersection = grid.has(cellKey) && grid.get(cellKey) === word[i];
    
    if (!isIntersection) {
      if (direction === 'across') {
        // Above and below should be empty
        if (grid.has(`${r - 1}-${c}`) || grid.has(`${r + 1}-${c}`)) return false;
        // Left of first letter should be empty
        if (i === 0 && grid.has(`${r}-${c - 1}`)) return false;
        // Right of last letter should be empty
        if (i === word.length - 1 && grid.has(`${r}-${c + 1}`)) return false;
      } else {
        // Left and right should be empty
        if (grid.has(`${r}-${c - 1}`) || grid.has(`${r}-${c + 1}`)) return false;
        // Above first letter should be empty
        if (i === 0 && grid.has(`${r - 1}-${c}`)) return false;
        // Below last letter should be empty
        if (i === word.length - 1 && grid.has(`${r + 1}-${c}`)) return false;
      }
    }
  }
  return true;
}

export function generateCrossword(levelId: string, seedString: string): CrosswordLevel | null {
  let seed = 0;
  for (let i = 0; i < seedString.length; i++) {
    seed = (seed * 31 + seedString.charCodeAt(i)) >>> 0;
  }
  
  // Use the complete dictionary (1000+ words) for diverse daily crosswords
  const availableDictionary = DICTIONARY;

  for (let attempt = 0; attempt < 100; attempt++) {
    const random = mulberry32((seed + attempt * 997) >>> 0);
    // Take a large pool from the shuffled full dictionary for maximum variety
    const pool = shuffleArray(availableDictionary, random).slice(0, 30);
    pool.sort((a, b) => b.word.length - a.word.length);

    const placedWords: PlacedWord[] = [];
    const grid = new Map<string, string>();

    // Place first word
    const first = pool[0];
    placedWords.push({
      wordStr: first.word,
      clue: first.clue,
      row: 0,
      col: 0,
      direction: 'across'
    });
    for (let i = 0; i < first.word.length; i++) {
      grid.set(`0-${i}`, first.word[i]);
    }

    // Try placing the rest
    for (let i = 1; i < pool.length; i++) {
      const current = pool[i];
      let bestPlacement: PlacedWord | null = null;

      for (const placed of placedWords) {
        for (let j = 0; j < placed.wordStr.length; j++) {
          const charInPlaced = placed.wordStr[j];
          for (let k = 0; k < current.word.length; k++) {
            if (current.word[k] === charInPlaced) {
              const newDir = placed.direction === 'across' ? 'down' : 'across';
              const newRow = placed.direction === 'across' ? placed.row - k : placed.row + j;
              const newCol = placed.direction === 'across' ? placed.col + j : placed.col - k;

              if (isValidPlacement(current.word, newRow, newCol, newDir, grid, placedWords)) {
                if (!bestPlacement) {
                  bestPlacement = {
                    wordStr: current.word,
                    clue: current.clue,
                    row: newRow,
                    col: newCol,
                    direction: newDir
                  };
                }
              }
            }
          }
        }
      }

      if (bestPlacement) {
        placedWords.push(bestPlacement);
        for (let k = 0; k < bestPlacement.wordStr.length; k++) {
          const r = bestPlacement.direction === 'across' ? bestPlacement.row : bestPlacement.row + k;
          const c = bestPlacement.direction === 'across' ? bestPlacement.col + k : bestPlacement.col;
          grid.set(`${r}-${c}`, bestPlacement.wordStr[k]);
        }
      }
    }

    if (placedWords.length >= 6) {
      // Normalize coordinates
      let minRow = Infinity, minCol = Infinity;
      let maxRow = -Infinity, maxCol = -Infinity;

      placedWords.forEach(pw => {
        if (pw.row < minRow) minRow = pw.row;
        if (pw.col < minCol) minCol = pw.col;
        
        const endRow = pw.direction === 'down' ? pw.row + pw.wordStr.length - 1 : pw.row;
        const endCol = pw.direction === 'across' ? pw.col + pw.wordStr.length - 1 : pw.col;
        
        if (endRow > maxRow) maxRow = endRow;
        if (endCol > maxCol) maxCol = endCol;
      });

      // Sort in reading order for standard crossword numbering
      placedWords.sort((a, b) => {
        if (a.row !== b.row) return a.row - b.row;
        return a.col - b.col;
      });

      let currentNumber = 1;
      const startCellNumbers: Record<string, number> = {};

      const finalWords: CrosswordWord[] = placedWords.map(pw => {
        const normRow = pw.row - minRow;
        const normCol = pw.col - minCol;
        const key = `${normRow}-${normCol}`;

        let num: number;
        if (startCellNumbers[key]) {
          num = startCellNumbers[key];
        } else {
          num = currentNumber++;
          startCellNumbers[key] = num;
        }

        return {
          id: `${normRow}-${normCol}-${pw.direction}`,
          word: pw.wordStr,
          clue: pw.clue,
          row: normRow,
          col: normCol,
          direction: pw.direction,
          number: num
        };
      });

      return {
        id: levelId,
        levelNumber: 999, // Dynamic
        rows: maxRow - minRow + 1,
        cols: maxCol - minCol + 1,
        words: finalWords
      };
    }
  }

  return null; // Failed to generate
}
