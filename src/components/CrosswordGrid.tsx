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

  // Generate grid structure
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

      if (newGrid[r] && newGrid[r][c] && !newGrid[r][c].number) {
        newGrid[r][c].number = wordObj.number;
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

  const getCellStyles = (cell: Cell, isError: boolean, isCompleted: boolean, isActiveWord: boolean) => {
    if (!cell.isPartOfWord) return styles.emptyCell;
    const isSelected = selectedCell?.row === cell.row && selectedCell?.col === cell.col;

    return [
      styles.cell,
      { backgroundColor: theme.cellBackground, borderColor: theme.cellBorder },
      isCompleted && { backgroundColor: theme.cellCompleted, borderColor: theme.primary },
      isActiveWord && !isCompleted && { backgroundColor: theme.cellActive },
      isSelected && { backgroundColor: '#FFF3BF', borderColor: '#FCC419', borderWidth: 2, zIndex: 1 },
      isError && { backgroundColor: '#FFF5F5', borderColor: '#FA5252', borderWidth: 2, zIndex: 2 }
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

            return (
              <TouchableOpacity
                key={keyStr}
                style={[
                  { width: cellSize, height: cellSize },
                  getCellStyles(cell, isError, isCompleted, isActiveWord)
                ]}
                activeOpacity={cell.isPartOfWord ? 0.7 : 1}
                onPress={() => {
                  if (cell.isPartOfWord) {
                    onCellSelected(cell.row, cell.col);
                  }
                }}
              >
                {cell.number && cell.isPartOfWord && (
                  <Text style={[styles.cellNumber, { color: theme.cellText, fontSize: Math.max(8, cellSize * 0.25) }, isCompleted && { color: theme.primary }]}>{cell.number}</Text>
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
  cellNumber: {
    position: 'absolute',
    top: 2,
    left: 4,
    fontSize: 10,
    color: '#495057',
    fontWeight: '600',
  },
});
