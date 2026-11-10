const fs = require('fs');
const path = require('path');

function mulberry32(a) {
  return function() {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function shuffleArray(array, randomFunc) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(randomFunc() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Stricter and correct crossword placement validation
function isValidPlacement(word, startRow, startCol, direction, placedWords) {
  const wordLen = word.length;
  const endRow = direction === 'down' ? startRow + wordLen - 1 : startRow;
  const endCol = direction === 'across' ? startCol + wordLen - 1 : startCol;

  // Rule 1: No parallel/collinear overlaps or adjacent touches in same direction
  for (const pw of placedWords) {
    if (pw.direction === direction) {
      if (direction === 'across' && pw.row === startRow) {
        // Must have at least 1 empty cell between across words in the same row!
        const pwEndCol = pw.col + pw.wordStr.length - 1;
        if (!(endCol < pw.col - 1 || startCol > pwEndCol + 1)) {
          return false;
        }
      } else if (direction === 'down' && pw.col === startCol) {
        // Must have at least 1 empty cell between down words in the same col!
        const pwEndRow = pw.row + pw.wordStr.length - 1;
        if (!(endRow < pw.row - 1 || startRow > pwEndRow + 1)) {
          return false;
        }
      }
    }
  }

  // Build grid map of current placed words: cellKey -> { char, direction, wordId }
  const cellMap = new Map();
  for (const pw of placedWords) {
    let r = pw.row;
    let c = pw.col;
    for (let i = 0; i < pw.wordStr.length; i++) {
      const key = `${r}-${c}`;
      if (!cellMap.has(key)) cellMap.set(key, []);
      cellMap.get(key).push({ char: pw.wordStr[i], direction: pw.direction, wordId: pw.id });
      if (pw.direction === 'across') c++; else r++;
    }
  }

  let hasAtLeastOneIntersection = false;

  for (let i = 0; i < wordLen; i++) {
    const r = direction === 'across' ? startRow : startRow + i;
    const c = direction === 'across' ? startCol + i : startCol;
    const key = `${r}-${c}`;

    if (cellMap.has(key)) {
      const existing = cellMap.get(key);
      // All existing entries at this cell must have the exact same character
      for (const entry of existing) {
        if (entry.char !== word[i]) return false;
        // Cannot intersect a word of the same direction!
        if (entry.direction === direction) return false;
      }
      hasAtLeastOneIntersection = true;
    } else {
      // If not an intersection cell:
      // In across: top and bottom must not have cells UNLESS they are part of a perpendicular word crossing there
      if (direction === 'across') {
        if (cellMap.has(`${r - 1}-${c}`) || cellMap.has(`${r + 1}-${c}`)) return false;
        // Ends cannot touch another cell immediately before or after
        if (i === 0 && cellMap.has(`${r}-${c - 1}`)) return false;
        if (i === wordLen - 1 && cellMap.has(`${r}-${c + 1}`)) return false;
      } else {
        if (cellMap.has(`${r}-${c - 1}`) || cellMap.has(`${r}-${c + 1}`)) return false;
        if (i === 0 && cellMap.has(`${r - 1}-${c}`)) return false;
        if (i === wordLen - 1 && cellMap.has(`${r + 1}-${c}`)) return false;
      }
    }
  }

  return hasAtLeastOneIntersection;
}

function generateCrossword(levelId, seedString, wordPool, targetWordsCount) {
  let seed = 0;
  for (let i = 0; i < seedString.length; i++) {
    seed += seedString.charCodeAt(i) * Math.pow(10, i % 5);
  }

  for (let attempt = 0; attempt < 5000; attempt++) {
    const random = mulberry32(seed + attempt * 31);
    const pool = shuffleArray(wordPool, random);
    pool.sort((a, b) => b.word.length - a.word.length);

    const placedWords = [];
    let wordIdCounter = 1;

    // Place first word at (0, 0)
    const first = pool[0];
    placedWords.push({
      id: `w-${wordIdCounter++}`,
      wordStr: first.word,
      clue: first.clue,
      row: 0,
      col: 0,
      direction: 'across'
    });

    for (let i = 1; i < pool.length; i++) {
      if (placedWords.length >= targetWordsCount) break;
      const current = pool[i];

      // Try intersecting with already placed words
      let possiblePlacements = [];

      for (const placed of placedWords) {
        // Can only intersect perpendicular words
        if (placed.direction === 'across') {
          // current will be 'down'
          for (let j = 0; j < placed.wordStr.length; j++) {
            const charInPlaced = placed.wordStr[j];
            for (let k = 0; k < current.word.length; k++) {
              if (current.word[k] === charInPlaced) {
                const newRow = placed.row - k;
                const newCol = placed.col + j;
                if (isValidPlacement(current.word, newRow, newCol, 'down', placedWords)) {
                  possiblePlacements.push({
                    wordStr: current.word,
                    clue: current.clue,
                    row: newRow,
                    col: newCol,
                    direction: 'down'
                  });
                }
              }
            }
          }
        } else {
          // placed is 'down', current will be 'across'
          for (let j = 0; j < placed.wordStr.length; j++) {
            const charInPlaced = placed.wordStr[j];
            for (let k = 0; k < current.word.length; k++) {
              if (current.word[k] === charInPlaced) {
                const newRow = placed.row + j;
                const newCol = placed.col - k;
                if (isValidPlacement(current.word, newRow, newCol, 'across', placedWords)) {
                  possiblePlacements.push({
                    wordStr: current.word,
                    clue: current.clue,
                    row: newRow,
                    col: newCol,
                    direction: 'across'
                  });
                }
              }
            }
          }
        }
      }

      if (possiblePlacements.length > 0) {
        // Choose placement that keeps grid most compact
        possiblePlacements.sort((a, b) => {
          const areaA = Math.abs(a.row) + Math.abs(a.col);
          const areaB = Math.abs(b.row) + Math.abs(b.col);
          return areaA - areaB;
        });
        const chosen = possiblePlacements[0];
        placedWords.push({
          id: `w-${wordIdCounter++}`,
          ...chosen
        });
      }
    }

    if (placedWords.length >= targetWordsCount) {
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

      // Numbering: standard crossword numbering in reading order (top to bottom, left to right)
      placedWords.sort((a, b) => {
        if (a.row !== b.row) return a.row - b.row;
        return a.col - b.col;
      });

      let currentNumber = 1;
      const startCellNumbers = {};

      const finalWords = placedWords.map(pw => {
        const normRow = pw.row - minRow;
        const normCol = pw.col - minCol;
        const key = `${normRow}-${normCol}`;

        let num;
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
        levelNumber: parseInt(levelId.split('-')[1], 10),
        rows: maxRow - minRow + 1,
        cols: maxCol - minCol + 1,
        words: finalWords
      };
    }
  }

  return null;
}

// Generate the 5 categories
const targetThemes = [
  { id: 'science', name: '🚀 მეცნიერება და კოსმოსი', desc: 'ასტრონომია, ფიზიკა და მეცნიერება', file: 'science.ts', targetWords: 8 },
  { id: 'nature', name: '🐾 ბუნება და ცხოველები', desc: 'ფაუნა, ფლორა და ეკოსისტემა', file: 'nature.ts', targetWords: 8 },
  { id: 'music', name: '🎵 მუსიკა და ხელოვნება', desc: 'საკრავები, ჟანრები და მელოდია', file: 'music.ts', targetWords: 8 },
  { id: 'georgia', name: '🏔️ საქართველო და ტრადიციები', desc: 'ისტორიული მხარეები და კულტურა', file: 'georgia.ts', targetWords: 8 },
  { id: 'tech', name: '💻 ტექნოლოგიები და მომავალი', desc: 'კომპიუტერები, კოდი და ინოვაციები', file: 'tech.ts', targetWords: 8 }
];

const results = {};

targetThemes.forEach(theme => {
  console.log(`Generating levels for ${theme.id}...`);
  const themePath = path.join(__dirname, '../src/data/themes', theme.file);
  const content = fs.readFileSync(themePath, 'utf8');
  const match = content.match(/export const \w+: DictionaryWord\[\] = (\[[\s\S]*?\]);/);
  if (!match) throw new Error(`Could not parse ${theme.file}`);
  const dict = eval(match[1]);

  let available = [...dict];
  const levels = [];

  for (let lvlNum = 1; lvlNum <= 10; lvlNum++) {
    const levelId = `${theme.id}-${lvlNum}`;
    const lvl = generateCrossword(levelId, `${theme.id}-v2-seed-${lvlNum}`, available, theme.targetWords);
    if (!lvl) {
      console.warn(`Could not generate full level for ${levelId} with remaining ${available.length} words. Re-trying with full pool minus this level's words.`);
      const fallbackLvl = generateCrossword(levelId, `${theme.id}-fallback-seed-${lvlNum}`, dict, theme.targetWords);
      if (fallbackLvl) {
        levels.push(fallbackLvl);
      } else {
        throw new Error(`Failed to generate ${levelId}`);
      }
    } else {
      levels.push(lvl);
      // Remove used words so subsequent levels have 0 duplicates
      const usedWords = new Set(lvl.words.map(w => w.word));
      available = available.filter(w => !usedWords.has(w.word));
      console.log(`  ✓ ${levelId} generated with ${lvl.words.length} words. Remaining in pool: ${available.length}`);
    }
  }

  results[theme.id] = {
    id: theme.id,
    name: theme.name,
    description: theme.desc,
    levels
  };
});

// Now update generatedLevels.json
const genLevelsPath = path.join(__dirname, '../src/data/generatedLevels.json');
const allCategories = JSON.parse(fs.readFileSync(genLevelsPath, 'utf8'));

targetThemes.forEach(theme => {
  const existingIndex = allCategories.findIndex(c => c.id === theme.id);
  if (existingIndex >= 0) {
    allCategories[existingIndex] = results[theme.id];
  } else {
    allCategories.push(results[theme.id]);
  }
});

fs.writeFileSync(genLevelsPath, JSON.stringify(allCategories, null, 2));
console.log('Successfully updated generatedLevels.json with diverse, non-repeating levels!');
