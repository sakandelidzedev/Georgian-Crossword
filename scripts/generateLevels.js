const fs = require('fs');
const path = require('path');

// 1. Read the dictionary
const dictContent = fs.readFileSync(path.join(__dirname, '../src/data/dictionary.ts'), 'utf8');
const match = dictContent.match(/export const DICTIONARY: DictionaryWord\[\] = (\[[\s\S]*?\]);/);
let DICTIONARY = [];
if (match && match[1]) {
  DICTIONARY = eval(match[1]);
} else {
  console.error("Could not parse DICTIONARY");
  process.exit(1);
}

let availableWords = [...DICTIONARY];

// 2. Generator logic
function mulberry32(a) {
  return function() {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

function shuffleArray(array, randomFunc) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(randomFunc() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function isValidPlacement(word, startRow, startCol, direction, grid) {
  for (let i = 0; i < word.length; i++) {
    const r = direction === 'across' ? startRow : startRow + i;
    const c = direction === 'across' ? startCol + i : startCol;

    const cellKey = `${r}-${c}`;
    if (grid.has(cellKey) && grid.get(cellKey) !== word[i]) return false;

    const isIntersection = grid.has(cellKey) && grid.get(cellKey) === word[i];
    if (!isIntersection) {
      if (direction === 'across') {
        if (grid.has(`${r - 1}-${c}`) || grid.has(`${r + 1}-${c}`)) return false;
        if (i === 0 && grid.has(`${r}-${c - 1}`)) return false;
        if (i === word.length - 1 && grid.has(`${r}-${c + 1}`)) return false;
      } else {
        if (grid.has(`${r}-${c - 1}`) || grid.has(`${r}-${c + 1}`)) return false;
        if (i === 0 && grid.has(`${r - 1}-${c}`)) return false;
        if (i === word.length - 1 && grid.has(`${r + 1}-${c}`)) return false;
      }
    }
  }
  return true;
}

function generateCrossword(levelId, seedString, maxWords) {
  if (availableWords.length < maxWords) return null;

  let seed = 0;
  for(let i = 0; i < seedString.length; i++) {
    seed += seedString.charCodeAt(i) * Math.pow(10, i % 5);
  }
  
  for (let attempt = 0; attempt < 2000; attempt++) {
    const random = mulberry32(seed + attempt);
    const pool = shuffleArray(availableWords, random).slice(0, Math.min(40, availableWords.length));
    pool.sort((a, b) => b.word.length - a.word.length);

    const placedWords = [];
    const grid = new Map();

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

    for (let i = 1; i < pool.length; i++) {
      if (placedWords.length >= maxWords) break;

      const current = pool[i];
      let bestPlacement = null;

      for (const placed of placedWords) {
        for (let j = 0; j < placed.wordStr.length; j++) {
          const charInPlaced = placed.wordStr[j];
          for (let k = 0; k < current.word.length; k++) {
            if (current.word[k] === charInPlaced) {
              const newDir = placed.direction === 'across' ? 'down' : 'across';
              const newRow = placed.direction === 'across' ? placed.row - k : placed.row + j;
              const newCol = placed.direction === 'across' ? placed.col + j : placed.col - k;

              if (isValidPlacement(current.word, newRow, newCol, newDir, grid)) {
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

    if (placedWords.length >= maxWords) {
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

      let currentNumber = 1;
      const startCells = {};

      placedWords.sort((a, b) => {
         if (a.row !== b.row) return a.row - b.row;
         return a.col - b.col;
      });

      const finalWords = placedWords.map((pw) => {
        const normRow = pw.row - minRow;
        const normCol = pw.col - minCol;
        const key = `${normRow}-${normCol}`;
        let num;
        if (startCells[key]) {
          num = startCells[key];
        } else {
          num = currentNumber++;
          startCells[key] = num;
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

      const placedWordStrings = finalWords.map(w => w.word);
      availableWords = availableWords.filter(w => !placedWordStrings.includes(w.word));

      return {
        id: levelId,
        levelNumber: parseInt(levelId.split('-')[1]),
        rows: maxRow - minRow + 1,
        cols: maxCol - minCol + 1,
        words: finalWords
      };
    }
  }
  return null;
}

// 3. Generate Categories
const categories = [
  {
    id: 'easy',
    name: '4-5 სიტყვიანი',
    description: 'მარტივი დონე',
    levels: []
  },
  {
    id: 'medium',
    name: '6-8 სიტყვიანი',
    description: 'საშუალო დონე',
    levels: []
  },
  {
    id: 'hard',
    name: '10-12 სიტყვიანი',
    description: 'რთული დონე',
    levels: []
  }
];

console.log(`Dictionary size: ${DICTIONARY.length} words`);

console.log("Generating 4-5 word levels...");
for(let i=1; i<=50; i++) {
  const level = generateCrossword(`easy-${i}`, `easy-seed-${i}`, 5);
  if(level) categories[0].levels.push(level);
  else break;
}

console.log("Generating 6-8 word levels...");
for(let i=1; i<=50; i++) {
  const level = generateCrossword(`medium-${i}`, `medium-seed-${i}`, 8);
  if(level) categories[1].levels.push(level);
  else break;
}

console.log("Generating 10-12 word levels...");
for(let i=1; i<=50; i++) {
  const level = generateCrossword(`hard-${i}`, `hard-seed-${i}`, 12);
  if(level) categories[2].levels.push(level);
  else break;
}

// 4. Generate Thematic Categories
const themes = [
  { id: 'geography', name: 'გეოგრაფია', desc: 'ქვეყნები და ბუნება', file: 'geography.ts', emoji: '🌍' },
  { id: 'history', name: 'ისტორია', desc: 'საქართველოს და მსოფლიო ისტორია', file: 'history.ts', emoji: '📜' },
  { id: 'literature', name: 'ლიტერატურა', desc: 'მწერლები და ნაწარმოებები', file: 'literature.ts', emoji: '📖' },
  { id: 'cinema', name: 'კინო და თეატრი', desc: 'ფილმები და მსახიობები', file: 'cinema.ts', emoji: '🎬' },
  { id: 'sports', name: 'სპორტი', desc: 'სპორტის სახეობები', file: 'sports.ts', emoji: '⚽' },
  { id: 'mythology', name: 'მითოლოგია', desc: 'მითები და ლეგენდები', file: 'mythology.ts', emoji: '🦄' },
  { id: 'culinary', name: 'კულინარია', desc: 'ქართული და მსოფლიო სამზარეულო', file: 'culinary.ts', emoji: '🍎' }
];

for (const theme of themes) {
  const themeCategory = {
    id: theme.id,
    name: `${theme.emoji} ${theme.name}`,
    description: theme.desc,
    levels: []
  };

  try {
    const themeContent = fs.readFileSync(path.join(__dirname, '../src/data/themes', theme.file), 'utf8');
    const match = themeContent.match(/export const \w+: DictionaryWord\[\] = (\[[\s\S]*?\]);/);
    if (match && match[1]) {
      const themeDict = eval(match[1]);
      availableWords = [...themeDict];
      
      console.log(`Generating ${theme.id} levels (Pool: ${themeDict.length})...`);
      for(let i=1; i<=10; i++) {
        // use maxWords=10 for themes to make them larger
        const level = generateCrossword(`${theme.id}-${i}`, `${theme.id}-seed-${i}`, 10);
        if(level) themeCategory.levels.push(level);
        else break;
      }
      categories.push(themeCategory);
    }
  } catch (e) {
    console.error(`Failed to generate theme ${theme.id}:`, e.message);
  }
}

console.log(`Generated: ${categories[0].levels.length} easy, ${categories[1].levels.length} medium, ${categories[2].levels.length} hard levels.`);

const outputPath = path.join(__dirname, '../src/data/generatedLevels.json');
fs.writeFileSync(outputPath, JSON.stringify(categories, null, 2));
console.log("Database successfully generated at", outputPath);
