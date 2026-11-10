export interface WordSearchTheme {
  id: string;
  title: string;
  description: string;
  icon: string;
  gridSize: number;
  words: string[];
}

export const WORD_SEARCH_THEMES: WordSearchTheme[] = [
  {
    id: 'ws-culinary',
    title: 'ქართული სამზარეულო',
    description: 'იპოვეთ საყვარელი ტრადიციული ქართული კერძები',
    icon: '🥟',
    gridSize: 9,
    words: ['ხაჭაპური', 'ხინკალი', 'საცივი', 'მწვადი', 'ელარჯი', 'ლობიანი']
  },
  {
    id: 'ws-cities',
    title: 'საქართველოს ქალაქები',
    description: 'აღმოაჩინეთ საქართველოს ისტორიული ქალაქები',
    icon: '🏰',
    gridSize: 9,
    words: ['თბილისი', 'ბათუმი', 'ქუთაისი', 'თელავი', 'სიღნაღი', 'რუსთავი']
  },
  {
    id: 'ws-mountains',
    title: 'კავკასიონის მწვერვალები',
    description: 'დიდებული მწვერვალები და მთები',
    icon: '🏔️',
    gridSize: 9,
    words: ['შხარა', 'ყაზბეგი', 'თეთნულდი', 'უშბა', 'ჯანღა']
  },
  {
    id: 'ws-kings',
    title: 'საქართველოს მეფეები',
    description: 'დიდებული ქართველი მეფეები და მმართველები',
    icon: '👑',
    gridSize: 9,
    words: ['დავითი', 'თამარი', 'ფარნავაზი', 'ერეკლე', 'ვახტანგი', 'ბაგრატი']
  },
  {
    id: 'ws-rivers',
    title: 'ქართული მდინარეები',
    description: 'საქართველოს წყალუხვი მდინარეები',
    icon: '🌊',
    gridSize: 9,
    words: ['მტკვარი', 'რიონი', 'ენგური', 'ალაზანი', 'იორი', 'არაგვი']
  },
  {
    id: 'ws-nature',
    title: 'ფაუნა და ბუნება',
    description: 'საქართველოს უნიკალური ცხოველთა სამყარო',
    icon: '🦅',
    gridSize: 9,
    words: ['ჯიხვი', 'არწივი', 'ირემი', 'დათვი', 'ფოცხვერი', 'ქორი']
  }
];

const GEORGIAN_ALPHABET = 'აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ';

export interface PlacedWord {
  word: string;
  start: { row: number; col: number };
  end: { row: number; col: number };
  path: { row: number; col: number }[];
}

export interface GeneratedWordSearch {
  grid: string[][];
  placedWords: PlacedWord[];
}

export const generateWordSearchGrid = (theme: WordSearchTheme): GeneratedWordSearch => {
  const size = theme.gridSize;
  const grid: (string | null)[][] = Array(size).fill(null).map(() => Array(size).fill(null));
  const placedWords: PlacedWord[] = [];

  // Directions: [dRow, dCol]
  // 0: right, 1: down, 2: diagonal down-right, 3: diagonal up-right
  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [-1, 1]
  ];

  // Sort words by length descending for easier placement
  const sortedWords = [...theme.words].sort((a, b) => b.length - a.length);

  for (const word of sortedWords) {
    let placed = false;
    let attempts = 0;

    while (!placed && attempts < 150) {
      attempts++;
      const dir = directions[Math.floor(Math.random() * directions.length)];
      const dRow = dir[0];
      const dCol = dir[1];

      // Calculate valid starting ranges
      const minRow = dRow === -1 ? word.length - 1 : 0;
      const maxRow = dRow === 1 ? size - word.length : size - 1;
      const minCol = dCol === -1 ? word.length - 1 : 0;
      const maxCol = dCol === 1 ? size - word.length : size - 1;

      if (maxRow < minRow || maxCol < minCol) continue;

      const startRow = Math.floor(Math.random() * (maxRow - minRow + 1)) + minRow;
      const startCol = Math.floor(Math.random() * (maxCol - minCol + 1)) + minCol;

      // Check if word can fit
      let canPlace = true;
      const path: { row: number; col: number }[] = [];

      for (let i = 0; i < word.length; i++) {
        const r = startRow + (i * dRow);
        const c = startCol + (i * dCol);

        if (grid[r][c] !== null && grid[r][c] !== word[i]) {
          canPlace = false;
          break;
        }
        path.push({ row: r, col: c });
      }

      if (canPlace) {
        for (let i = 0; i < word.length; i++) {
          const pt = path[i];
          grid[pt.row][pt.col] = word[i];
        }
        placedWords.push({
          word,
          start: path[0],
          end: path[path.length - 1],
          path
        });
        placed = true;
      }
    }
  }

  // Fill remaining empty cells with random Georgian letters
  const finalGrid: string[][] = grid.map(row => 
    row.map(cell => cell !== null ? cell : GEORGIAN_ALPHABET[Math.floor(Math.random() * GEORGIAN_ALPHABET.length)])
  );

  return {
    grid: finalGrid,
    placedWords
  };
};
