import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSequence, withTiming, withRepeat } from 'react-native-reanimated';
import { CrosswordLevel } from '../data/crosswords';
import { useAppStore } from '../store/useAppStore';
import { Themes } from '../theme';

interface Cell {
  row: number;
  col: number;
  isPartOfWord: boolean;
  number?: number;
  numbers?: number[];
  startsAcross?: boolean;
  startsDown?: boolean;
  acrossNumber?: number;
  downNumber?: number;
}

interface CrosswordGridProps {
  level: CrosswordLevel;
  userInputs: Record<string, string>;
  selectedCell: { row: number, col: number } | null;
  selectedDirection: 'across' | 'down';
  onCellSelected: (row: number, col: number) => void;
  errorCells?: Set<string>;
  completedWords?: Set<string>;
  zoomScale?: number;
}

const GRID_PADDING = 10;

const CrosswordGrid = React.memo(({
  level,
  userInputs,
  selectedCell,
  selectedDirection,
  onCellSelected,
  errorCells = new Set(),
  completedWords = new Set(),
  zoomScale = 1,
}: CrosswordGridProps) => {
  const shakeAnimation = useSharedValue(0);
  const popAnimation = useSharedValue(1);
  const { currentTheme } = useAppStore();
  const theme = Themes[currentTheme].colors;
  const isDark = currentTheme === 'dark';
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    if (errorCells && errorCells.size > 0) {
      shakeAnimation.value = withSequence(
        withTiming(-5, { duration: 50 }),
        withRepeat(withTiming(5, { duration: 100 }), 3, true),
        withTiming(0, { duration: 50 })
      );
    }
  }, [errorCells, shakeAnimation]);

  useEffect(() => {
    if (completedWords && completedWords.size > 0) {
      popAnimation.value = withSequence(
        withTiming(1.03, { duration: 150 }),
        withTiming(1, { duration: 150 })
      );
    }
  }, [completedWords, popAnimation]);

  const animatedGridStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: shakeAnimation.value },
        { scale: popAnimation.value }
      ],
    };
  });

  // Generate grid structure with start numbers and directions
  const grid = React.useMemo(() => {
    const newGrid: Cell[][] = Array(level.rows).fill(null).map((_, row) =>
      Array(level.cols).fill(null).map((_, col) => ({
        row,
        col,
        isPartOfWord: false,
      }))
    );

    level.words.forEach((wordObj) => {
      let r = wordObj.row;
      let c = wordObj.col;

      if (newGrid[r] && newGrid[r][c]) {
        const cell = newGrid[r][c];
        if (!cell.numbers) cell.numbers = [];
        if (!cell.numbers.includes(wordObj.number)) {
          cell.numbers.push(wordObj.number);
        }
        cell.number = cell.numbers[0];

        if (wordObj.direction === 'across') {
          cell.startsAcross = true;
          cell.acrossNumber = wordObj.number;
        } else {
          cell.startsDown = true;
          cell.downNumber = wordObj.number;
        }
      }

      for (let i = 0; i < wordObj.word.length; i++) {
        if (newGrid[r] && newGrid[r][c]) {
          newGrid[r][c].isPartOfWord = true;
        }
        if (wordObj.direction === 'across') c++;
        else r++;
      }
    });

    return newGrid;
  }, [level]);

  // Pre-calculate boundary barriers between contiguous collinear words or adjacent word boundaries
  const { barrierRight, barrierBottom } = React.useMemo(() => {
    const bRight = new Set<string>();
    const bBottom = new Set<string>();

    const acrossMap = new Map<string, string>(); // cellKey -> wordId
    const downMap = new Map<string, string>();   // cellKey -> wordId
    const wordCells = new Set<string>();

    level.words.forEach(w => {
      let r = w.row;
      let c = w.col;
      for (let i = 0; i < w.word.length; i++) {
        const key = `${r}-${c}`;
        wordCells.add(key);
        if (w.direction === 'across') {
          acrossMap.set(key, w.id);
          c++;
        } else {
          downMap.set(key, w.id);
          r++;
        }
      }
    });

    wordCells.forEach(cellKey => {
      const [rStr, cStr] = cellKey.split('-');
      const r = parseInt(rStr, 10);
      const c = parseInt(cStr, 10);

      // Check right neighbor
      const nextRightKey = `${r}-${c + 1}`;
      if (wordCells.has(nextRightKey)) {
        const w1 = acrossMap.get(cellKey);
        const w2 = acrossMap.get(nextRightKey);
        // If either is in an across word, but they are not the same across word
        if ((w1 || w2) && w1 !== w2) {
          bRight.add(cellKey);
        }
      }

      // Check bottom neighbor
      const nextBottomKey = `${r + 1}-${c}`;
      if (wordCells.has(nextBottomKey)) {
        const w1 = downMap.get(cellKey);
        const w2 = downMap.get(nextBottomKey);
        // If either is in a down word, but they are not the same down word
        if ((w1 || w2) && w1 !== w2) {
          bBottom.add(cellKey);
        }
      }
    });

    return { barrierRight: bRight, barrierBottom: bBottom };
  }, [level]);

  // Pre-calculate active word cell coordinates in O(1) set
  const activeWordCells = React.useMemo(() => {
    if (!selectedCell) return new Set<string>();
    const activeWord = level.words.find(w => {
      if (w.direction !== selectedDirection) return false;
      if (w.direction === 'across') {
        return selectedCell.row === w.row && selectedCell.col >= w.col && selectedCell.col < w.col + w.word.length;
      } else {
        return selectedCell.col === w.col && selectedCell.row >= w.row && selectedCell.row < w.row + w.word.length;
      }
    });
    if (!activeWord) return new Set<string>();
    const cells = new Set<string>();
    let r = activeWord.row;
    let c = activeWord.col;
    for (let i = 0; i < activeWord.word.length; i++) {
      cells.add(`${r}-${c}`);
      if (activeWord.direction === 'across') c++; else r++;
    }
    return cells;
  }, [level, selectedCell, selectedDirection]);

  // Pre-calculate completed word cell coordinates in O(1) set
  const completedCells = React.useMemo(() => {
    if (!completedWords || completedWords.size === 0) return new Set<string>();
    const cells = new Set<string>();
    level.words.forEach(w => {
      if (completedWords.has(w.id)) {
        let r = w.row;
        let c = w.col;
        for (let i = 0; i < w.word.length; i++) {
          cells.add(`${r}-${c}`);
          if (w.direction === 'across') c++; else r++;
        }
      }
    });
    return cells;
  }, [level, completedWords]);

  const getCellStyles = (
    cell: Cell,
    isError: boolean,
    isCompleted: boolean,
    isActiveWord: boolean,
    hasRightBarrier: boolean,
    hasBottomBarrier: boolean
  ) => {
    if (!cell.isPartOfWord) return styles.emptyCell;
    const isSelected = selectedCell?.row === cell.row && selectedCell?.col === cell.col;

    const barrierColor = isDark ? '#F1F3F5' : '#212529';
    const barrierSize = Math.max(3, Math.min(Math.round(cellSize * 0.12), 4));

    return [
      styles.cell,
      { backgroundColor: theme.cellBackground, borderColor: theme.cellBorder },
      isCompleted && { backgroundColor: theme.cellCompleted, borderColor: theme.primary },
      isActiveWord && !isCompleted && { backgroundColor: theme.cellActive },
      hasRightBarrier && {
        borderRightWidth: barrierSize,
        borderRightColor: barrierColor,
        zIndex: 2,
      },
      hasBottomBarrier && {
        borderBottomWidth: barrierSize,
        borderBottomColor: barrierColor,
        zIndex: 2,
      },
      isSelected && { backgroundColor: '#FFF3BF', borderColor: '#FCC419', borderWidth: 2, zIndex: 5 },
      isError && { backgroundColor: '#FFF5F5', borderColor: '#FA5252', borderWidth: 2, zIndex: 6 }
    ];
  };

  const getCellSize = () => {
    const maxCols = level.cols;
    const maxRows = level.rows;
    
    const availableWidth = width - (GRID_PADDING * 2) - 40; 
    const availableHeight = height - 350; 
    
    const sizeByWidth = Math.floor(availableWidth / maxCols);
    const sizeByHeight = Math.floor(availableHeight / maxRows);
    
    const idealSize = Math.min(sizeByWidth, sizeByHeight);
    const baseSize = Math.max(Math.min(idealSize, 50), 15);
    return Math.round(baseSize * (zoomScale || 1));
  };

  const cellSize = getCellSize();

  return (
    <Animated.View style={[styles.container, animatedGridStyle, { backgroundColor: theme.headerBackground, borderColor: theme.cellBorder }]}>
      {grid.map((row, rowIndex) => (
        <View key={`row-${rowIndex}`} style={styles.row}>
          {row.map((cell, colIndex) => {
            const keyStr = `${cell.row}-${cell.col}`;
            const value = userInputs[keyStr] || '';
            const isError = errorCells.has(keyStr);
            const isCompleted = completedCells.has(keyStr);
            const isActiveWord = activeWordCells.has(keyStr);
            const hasRightBarrier = barrierRight.has(keyStr);
            const hasBottomBarrier = barrierBottom.has(keyStr);
            const isDualStart = Boolean(cell.startsAcross && cell.startsDown);
            const numberText = cell.acrossNumber && cell.downNumber && cell.acrossNumber !== cell.downNumber
              ? `${cell.acrossNumber}/${cell.downNumber}`
              : (cell.number || cell.acrossNumber || cell.downNumber);

            return (
              <TouchableOpacity
                key={keyStr}
                style={[
                  { width: cellSize, height: cellSize },
                  getCellStyles(cell, isError, isCompleted, isActiveWord, hasRightBarrier, hasBottomBarrier)
                ]}
                activeOpacity={cell.isPartOfWord ? 0.7 : 1}
                onPress={() => {
                  if (cell.isPartOfWord) {
                    onCellSelected(cell.row, cell.col);
                  }
                }}
              >
                {cell.isPartOfWord && Boolean(numberText) && (
                  <View style={styles.numberBadgeRow}>
                    <Text
                      style={[
                        styles.cellNumber,
                        {
                          color: isCompleted ? theme.primary : theme.cellText,
                          fontSize: Math.max(7, Math.min(cellSize * 0.26, 11))
                        }
                      ]}
                    >
                      {numberText}
                    </Text>
                    {isDualStart && (
                      <Text
                        style={[
                          styles.dualIndicator,
                          {
                            fontSize: Math.max(7, Math.min(cellSize * 0.22, 10)),
                            color: isCompleted ? theme.primary : (isDark ? '#74C0FC' : '#1C7ED6')
                          }
                        ]}
                      >
                        ⇄
                      </Text>
                    )}
                  </View>
                )}
                {cell.isPartOfWord && (
                  <Text style={[
                    styles.cellText,
                    { color: theme.cellText, fontSize: Math.max(10, cellSize * 0.55) },
                    isCompleted && { color: theme.primary },
                    isError && styles.errorText
                  ]}>
                    {value}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </Animated.View>
  );
});

export default CrosswordGrid;

const styles = StyleSheet.create({
  container: {
    padding: GRID_PADDING,
    backgroundColor: '#FFFFFF', // Clean white background
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CED4DA',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: -1,
    marginTop: -1,
  },
  emptyCell: {
    backgroundColor: 'transparent',
    marginLeft: -1,
    marginTop: -1,
  },
  activeWordCell: {
    backgroundColor: '#E3FAFC', // Very soft pastel blue
  },
  selectedCell: {
    backgroundColor: '#FFF3BF', // Soft yellow/gold
    borderColor: '#FCC419',
    borderWidth: 2,
    zIndex: 1,
  },
  errorCell: {
    backgroundColor: '#FFF5F5',
    borderColor: '#FA5252',
    borderWidth: 2,
    zIndex: 2,
  },
  completedCell: {
    backgroundColor: '#EBFBEE', // very soft green
    borderColor: '#51CF66',
  },
  cellText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#212529',
    textTransform: 'uppercase',
  },
  errorText: {
    color: '#FA5252',
  },
  completedText: {
    color: '#2B8A3E',
  },
  numberBadgeRow: {
    position: 'absolute',
    top: 1,
    left: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
    zIndex: 4,
  },
  cellNumber: {
    fontWeight: '700',
    color: '#495057',
  },
  dualIndicator: {
    fontWeight: '800',
    marginLeft: 1,
  },
});
