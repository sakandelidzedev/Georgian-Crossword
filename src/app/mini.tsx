import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, useWindowDimensions, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MINI_CROSSWORDS, MiniCrossword, MiniWord } from '../data/miniCrosswords';
import { useAppStore } from '../store/useAppStore';
import { Themes, isDarkThemeId } from '../theme';
import { playClick, playCorrectWord, playLevelWin } from '../utils/audio';
import { getCoins, setCoins as updateCoinsStorage } from '../utils/storage';
import Keyboard from '../components/Keyboard';

const MINI_PB_PREFIX = '@crossword_mini_pb_';

const GEORGIAN_LETTERS_SET = new Set('აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ'.split(''));
const EN_TO_KA: Record<string, string> = {
  a: 'ა', b: 'ბ', g: 'გ', d: 'დ', e: 'ე', v: 'ვ', z: 'ზ', t: 'თ', i: 'ი',
  k: 'კ', l: 'ლ', m: 'მ', n: 'ნ', o: 'ო', p: 'პ', j: 'ჟ', r: 'რ', s: 'ს',
  u: 'უ', f: 'ფ', q: 'ქ', y: 'ყ', c: 'ც', w: 'წ', x: 'ხ', h: 'ჰ',
  R: 'ღ', S: 'შ', C: 'ჩ', Z: 'ძ', T: 'თ', W: 'ჭ', J: 'ჟ',
};

export default function MiniCrosswordScreen() {
  const router = useRouter();
  const { currentTheme } = useAppStore();
  const theme = Themes[currentTheme].colors;
  const isDark = isDarkThemeId(currentTheme);
  const { width } = useWindowDimensions();

  const [currentIndex, setCurrentIndex] = useState(0);
  const currentMini: MiniCrossword = MINI_CROSSWORDS[currentIndex] || MINI_CROSSWORDS[0];

  const [userInputs, setUserInputs] = useState<Record<string, string>>({});
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);
  const [selectedDirection, setSelectedDirection] = useState<'across' | 'down'>('across');
  const [activeWord, setActiveWord] = useState<MiniWord | null>(null);
  const [errorCells, setErrorCells] = useState<Set<string>>(new Set());

  // Stopwatch in tenths of seconds (100ms)
  const [elapsedTenths, setElapsedTenths] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [bestTimeTenths, setBestTimeTenths] = useState<number | null>(null);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [showWinModal, setShowWinModal] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load level state and Best Time
  useEffect(() => {
    setUserInputs({});
    setErrorCells(new Set());
    setIsWon(false);
    setIsNewRecord(false);
    setShowWinModal(false);
    setElapsedTenths(0);

    // Initial word selection
    if (currentMini.words.length > 0) {
      const first = currentMini.words[0];
      setActiveWord(first);
      setSelectedDirection(first.direction);
      setSelectedCell({ row: first.row, col: first.col });
    }

    // Load PB
    AsyncStorage.getItem(`${MINI_PB_PREFIX}${currentMini.id}`).then((val) => {
      if (val) setBestTimeTenths(parseInt(val, 10));
      else setBestTimeTenths(null);
    });

    // Start timer
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setElapsedTenths((t) => t + 1);
    }, 100);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIndex, currentMini.id]);

  // Format tenths to 00:00.0
  const formatTime = (tenths: number) => {
    const totalSecs = Math.floor(tenths / 10);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    const ms = tenths % 10;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms}`;
  };

  // Build grid data structure
  const grid = useMemo(() => {
    const map: Record<string, { isPartOfWord: boolean; number?: number; acrossWord?: MiniWord; downWord?: MiniWord }> = {};
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        map[`${r}-${c}`] = { isPartOfWord: false };
      }
    }

    currentMini.words.forEach((w) => {
      const startKey = `${w.row}-${w.col}`;
      if (!map[startKey].number) map[startKey].number = w.number;

      let r = w.row;
      let c = w.col;
      for (let i = 0; i < w.word.length; i++) {
        const k = `${r}-${c}`;
        map[k].isPartOfWord = true;
        if (w.direction === 'across') {
          map[k].acrossWord = w;
          c++;
        } else {
          map[k].downWord = w;
          r++;
        }
      }
    });

    return map;
  }, [currentMini]);

  // Pre-calculate active word cells
  const activeWordCells = useMemo(() => {
    if (!activeWord) return new Set<string>();
    const set = new Set<string>();
    let r = activeWord.row;
    let c = activeWord.col;
    for (let i = 0; i < activeWord.word.length; i++) {
      set.add(`${r}-${c}`);
      if (activeWord.direction === 'across') c++;
      else r++;
    }
    return set;
  }, [activeWord]);

  // Win condition checker
  const handleWin = useCallback(async (finalTenths: number) => {
    setIsWon(true);
    if (timerRef.current) clearInterval(timerRef.current);
    playLevelWin();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    let newRec = false;
    const oldPbStr = await AsyncStorage.getItem(`${MINI_PB_PREFIX}${currentMini.id}`);
    const oldPb = oldPbStr ? parseInt(oldPbStr, 10) : null;
    if (oldPb === null || finalTenths < oldPb) {
      newRec = true;
      setIsNewRecord(true);
      await AsyncStorage.setItem(`${MINI_PB_PREFIX}${currentMini.id}`, finalTenths.toString());
      setBestTimeTenths(finalTenths);
    }

    // Reward coins
    const coinsReward = newRec ? 15 : 8;
    const currentCoins = await getCoins();
    await updateCoinsStorage(currentCoins + coinsReward);

    setShowWinModal(true);
  }, [currentMini.id]);

  const checkWin = useCallback((inputs: Record<string, string>) => {
    let allCorrect = true;
    for (const w of currentMini.words) {
      let r = w.row;
      let c = w.col;
      for (let i = 0; i < w.word.length; i++) {
        if (inputs[`${r}-${c}`] !== w.word[i]) {
          allCorrect = false;
          break;
        }
        if (w.direction === 'across') c++;
        else r++;
      }
      if (!allCorrect) break;
    }

    if (allCorrect) {
      handleWin(elapsedTenths);
    }
  }, [currentMini.words, elapsedTenths, handleWin]);

  const handleCellSelect = (r: number, c: number) => {
    const key = `${r}-${c}`;
    if (!grid[key]?.isPartOfWord || isWon) return;
    playClick();

    if (selectedCell?.row === r && selectedCell?.col === c) {
      // Toggle direction if cell has both
      const newDir = selectedDirection === 'across' ? 'down' : 'across';
      const wordInNewDir = currentMini.words.find((w) => {
        if (w.direction !== newDir) return false;
        if (newDir === 'across') return r === w.row && c >= w.col && c < w.col + w.word.length;
        return c === w.col && r >= w.row && r < w.row + w.word.length;
      });
      if (wordInNewDir) {
        setSelectedDirection(newDir);
        setActiveWord(wordInNewDir);
      }
    } else {
      setSelectedCell({ row: r, col: c });
      // Keep direction if cell has a word in that direction, otherwise switch
      const wordInCurrentDir = currentMini.words.find((w) => {
        if (w.direction !== selectedDirection) return false;
        if (selectedDirection === 'across') return r === w.row && c >= w.col && c < w.col + w.word.length;
        return c === w.col && r >= w.row && r < w.row + w.word.length;
      });

      if (wordInCurrentDir) {
        setActiveWord(wordInCurrentDir);
      } else {
        const otherDir = selectedDirection === 'across' ? 'down' : 'across';
        const otherWord = currentMini.words.find((w) => {
          if (w.direction !== otherDir) return false;
          if (otherDir === 'across') return r === w.row && c >= w.col && c < w.col + w.word.length;
          return c === w.col && r >= w.row && r < w.row + w.word.length;
        });
        if (otherWord) {
          setSelectedDirection(otherDir);
          setActiveWord(otherWord);
        }
      }
    }
  };

  const handleKeyPress = useCallback((key: string) => {
    if (!selectedCell || !activeWord || isWon) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (errorCells.size > 0) setErrorCells(new Set());

    const cellKey = `${selectedCell.row}-${selectedCell.col}`;
    const newInputs = { ...userInputs, [cellKey]: key };
    setUserInputs(newInputs);

    // Auto advance to next cell in active word
    let nextRow = selectedCell.row;
    let nextCol = selectedCell.col;
    let foundNext = false;

    if (selectedDirection === 'across') {
      for (let c = nextCol + 1; c < activeWord.col + activeWord.word.length; c++) {
        if (!newInputs[`${nextRow}-${c}`]) {
          setSelectedCell({ row: nextRow, col: c });
          foundNext = true;
          break;
        }
      }
    } else {
      for (let r = nextRow + 1; r < activeWord.row + activeWord.word.length; r++) {
        if (!newInputs[`${r}-${nextCol}`]) {
          setSelectedCell({ row: r, col: nextCol });
          foundNext = true;
          break;
        }
      }
    }

    if (!foundNext) {
      // Check if current word is completed
      let wordDone = true;
      let r = activeWord.row;
      let c = activeWord.col;
      for (let i = 0; i < activeWord.word.length; i++) {
        if (!newInputs[`${r}-${c}`]) {
          wordDone = false;
          break;
        }
        if (activeWord.direction === 'across') c++;
        else r++;
      }

      if (wordDone) {
        playCorrectWord();
        // Move to next unfilled word
        const nextWord = currentMini.words.find((w) => {
          if (w.id === activeWord.id) return false;
          let wr = w.row;
          let wc = w.col;
          for (let i = 0; i < w.word.length; i++) {
            if (!newInputs[`${wr}-${wc}`]) return true;
            if (w.direction === 'across') wc++;
            else wr++;
          }
          return false;
        });

        if (nextWord) {
          setActiveWord(nextWord);
          setSelectedDirection(nextWord.direction);
          let wr = nextWord.row;
          let wc = nextWord.col;
          for (let i = 0; i < nextWord.word.length; i++) {
            if (!newInputs[`${wr}-${wc}`]) {
              setSelectedCell({ row: wr, col: wc });
              break;
            }
            if (nextWord.direction === 'across') wc++;
            else wr++;
          }
        }
      }
    }

    checkWin(newInputs);
  }, [selectedCell, activeWord, isWon, errorCells, userInputs, selectedDirection, currentMini.words, checkWin]);

  const handleBackspace = useCallback(() => {
    if (!selectedCell || !activeWord || isWon) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const cellKey = `${selectedCell.row}-${selectedCell.col}`;

    if (userInputs[cellKey]) {
      const newInputs = { ...userInputs };
      delete newInputs[cellKey];
      setUserInputs(newInputs);
    } else {
      // Step back
      if (selectedDirection === 'across' && selectedCell.col > activeWord.col) {
        const prevCol = selectedCell.col - 1;
        setSelectedCell({ row: selectedCell.row, col: prevCol });
        const prevKey = `${selectedCell.row}-${prevCol}`;
        if (userInputs[prevKey]) {
          const newInputs = { ...userInputs };
          delete newInputs[prevKey];
          setUserInputs(newInputs);
        }
      } else if (selectedDirection === 'down' && selectedCell.row > activeWord.row) {
        const prevRow = selectedCell.row - 1;
        setSelectedCell({ row: prevRow, col: selectedCell.col });
        const prevKey = `${prevRow}-${selectedCell.col}`;
        if (userInputs[prevKey]) {
          const newInputs = { ...userInputs };
          delete newInputs[prevKey];
          setUserInputs(newInputs);
        }
      }
    }
  }, [selectedCell, activeWord, isWon, userInputs, selectedDirection]);

  // Physical keyboard support on web
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isWon) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === ' ') {
        e.preventDefault();
        if (selectedCell) handleCellSelect(selectedCell.row, selectedCell.col);
      } else if (e.key === 'ArrowRight' && selectedCell && grid[`${selectedCell.row}-${selectedCell.col + 1}`]?.isPartOfWord) {
        e.preventDefault();
        handleCellSelect(selectedCell.row, selectedCell.col + 1);
      } else if (e.key === 'ArrowLeft' && selectedCell && grid[`${selectedCell.row}-${selectedCell.col - 1}`]?.isPartOfWord) {
        e.preventDefault();
        handleCellSelect(selectedCell.row, selectedCell.col - 1);
      } else if (e.key === 'ArrowDown' && selectedCell && grid[`${selectedCell.row + 1}-${selectedCell.col}`]?.isPartOfWord) {
        e.preventDefault();
        handleCellSelect(selectedCell.row + 1, selectedCell.col);
      } else if (e.key === 'ArrowUp' && selectedCell && grid[`${selectedCell.row - 1}-${selectedCell.col}`]?.isPartOfWord) {
        e.preventDefault();
        handleCellSelect(selectedCell.row - 1, selectedCell.col);
      } else if (GEORGIAN_LETTERS_SET.has(e.key)) {
        e.preventDefault();
        handleKeyPress(e.key);
      } else if (EN_TO_KA[e.key]) {
        e.preventDefault();
        handleKeyPress(EN_TO_KA[e.key]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isWon, selectedCell, grid, handleBackspace, handleKeyPress, handleCellSelect]);

  // Calculate 5x5 cell size
  const maxBoardWidth = Math.min(width - 32, 380);
  const cellSize = Math.floor(maxBoardWidth / 5);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* TOP HEADER */}
      <View style={[styles.header, { backgroundColor: theme.headerBackground, borderColor: theme.cellBorder }]}>
        <TouchableOpacity 
          style={styles.backBtn} 
          onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }} 
          activeOpacity={0.7}
        >
          <Text style={[styles.backBtnText, { color: theme.text }]}>← მენიუ</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={[styles.title, { color: theme.text }]}>{currentMini.name}</Text>
          <View style={styles.timerBadge}>
            <Text style={[styles.timerText, { color: theme.primary }]}>⏱️ {formatTime(elapsedTenths)}</Text>
            {bestTimeTenths !== null && (
              <Text style={styles.pbText}>🏆 PB: {formatTime(bestTimeTenths)}</Text>
            )}
          </View>
        </View>

        <View style={styles.selectorRow}>
          <TouchableOpacity
            style={[styles.navArrow, currentIndex === 0 && { opacity: 0.3 }]}
            disabled={currentIndex === 0}
            onPress={() => setCurrentIndex((i) => i - 1)}
          >
            <Text style={[styles.navArrowText, { color: theme.text }]}>‹</Text>
          </TouchableOpacity>
          <Text style={[styles.pageIndicator, { color: theme.text }]}>{currentIndex + 1}/{MINI_CROSSWORDS.length}</Text>
          <TouchableOpacity
            style={[styles.navArrow, currentIndex === MINI_CROSSWORDS.length - 1 && { opacity: 0.3 }]}
            disabled={currentIndex === MINI_CROSSWORDS.length - 1}
            onPress={() => setCurrentIndex((i) => i + 1)}
          >
            <Text style={[styles.navArrowText, { color: theme.text }]}>›</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ACTIVE CLUE BAR */}
      <View style={[styles.clueBar, { backgroundColor: theme.headerBackground, borderColor: theme.primary }]}>
        <View style={styles.clueHeaderRow}>
          <Text style={[styles.clueDirectionTag, { backgroundColor: theme.primary }]}>
            {activeWord?.number} {selectedDirection === 'across' ? 'ჰორიზონტალურად ➡' : 'ვერტიკალურად ⬇'}
          </Text>
        </View>
        <Text style={[styles.clueText, { color: theme.text }]} numberOfLines={2}>
          {activeWord?.clue || 'აირჩიეთ უჯრა'}
        </Text>
      </View>

      {/* 5x5 BOARD */}
      <View style={styles.boardWrapper}>
        <View style={[styles.gridContainer, { width: cellSize * 5, height: cellSize * 5, borderColor: theme.cellBorder }]}>
          {Array(5).fill(null).map((_, r) => (
            <View key={`row-${r}`} style={styles.gridRow}>
              {Array(5).fill(null).map((_, c) => {
                const key = `${r}-${c}`;
                const cell = grid[key];
                if (!cell || !cell.isPartOfWord) {
                  return <View key={key} style={[styles.emptyCell, { width: cellSize, height: cellSize }]} />;
                }

                const isSelected = selectedCell?.row === r && selectedCell?.col === c;
                const isActiveWord = activeWordCells.has(key);
                const letter = userInputs[key] || '';

                return (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.cell,
                      { width: cellSize, height: cellSize, backgroundColor: theme.cellBackground, borderColor: theme.cellBorder },
                      isActiveWord && { backgroundColor: theme.cellActive },
                      isSelected && { backgroundColor: '#FFF3BF', borderColor: '#FCC419', borderWidth: 2, zIndex: 4 },
                      isWon && { backgroundColor: theme.cellCompleted, borderColor: theme.primary }
                    ]}
                    activeOpacity={0.7}
                    onPress={() => handleCellSelect(r, c)}
                  >
                    {Boolean(cell.number) && (
                      <Text style={[styles.cellNum, { color: theme.cellText }]}>{cell.number}</Text>
                    )}
                    <Text style={[styles.cellChar, { color: isWon ? theme.primary : theme.cellText }]}>
                      {letter}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      {/* KEYBOARD */}
      <Keyboard onKeyPress={handleKeyPress} onBackspace={handleBackspace} />

      {/* WIN MODAL */}
      <Modal visible={showWinModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <ConfettiCannon count={100} origin={{ x: width / 2, y: -20 }} />
          <View style={[styles.winCard, { backgroundColor: theme.headerBackground }]}>
            <Text style={styles.winEmoji}>⚡</Text>
            <Text style={[styles.winTitle, { color: theme.text }]}>მინი ამოხსნილია!</Text>
            <Text style={[styles.winSub, { color: theme.text }]}>{currentMini.name}</Text>

            <View style={styles.statBox}>
              <Text style={styles.statLabel}>შენი დრო:</Text>
              <Text style={[styles.statValue, { color: theme.primary }]}>{formatTime(elapsedTenths)}</Text>
              {isNewRecord && (
                <View style={styles.recordBadge}>
                  <Text style={styles.recordBadgeText}>🔥 ახალი რეკორდი! +30 💰</Text>
                </View>
              )}
            </View>

            <View style={styles.winBtnRow}>
              <TouchableOpacity
                style={[styles.winBtn, { backgroundColor: theme.cellActive }]}
                onPress={() => setShowWinModal(false)}
              >
                <Text style={[styles.winBtnText, { color: theme.primary }]}>ბადის ნახვა</Text>
              </TouchableOpacity>

              {currentIndex < MINI_CROSSWORDS.length - 1 && (
                <TouchableOpacity
                  style={[styles.winBtn, { backgroundColor: theme.primary }]}
                  onPress={() => {
                    setShowWinModal(false);
                    setCurrentIndex((i) => i + 1);
                  }}
                >
                  <Text style={[styles.winBtnText, { color: '#FFF' }]}>შემდეგი მინი ›</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  backBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  headerCenter: {
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  timerText: {
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  pbText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F59F00',
    fontVariant: ['tabular-nums'],
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  navArrow: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  navArrowText: {
    fontSize: 22,
    fontWeight: '800',
  },
  pageIndicator: {
    fontSize: 12,
    fontWeight: '700',
  },
  clueBar: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  clueHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  clueDirectionTag: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  clueText: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  boardWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  gridRow: {
    flexDirection: 'row',
  },
  cell: {
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: -1,
    marginTop: -1,
  },
  emptyCell: {
    backgroundColor: '#1A1D20',
    opacity: 0.9,
    marginLeft: -1,
    marginTop: -1,
  },
  cellNum: {
    position: 'absolute',
    top: 2,
    left: 4,
    fontSize: 10,
    fontWeight: '700',
  },
  cellChar: {
    fontSize: 22,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  winCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    elevation: 10,
  },
  winEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  winTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  winSub: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.7,
    marginTop: 2,
  },
  statBox: {
    marginVertical: 18,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 13,
    color: '#868E96',
    fontWeight: '600',
  },
  statValue: {
    fontSize: 32,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    marginTop: 4,
  },
  recordBadge: {
    backgroundColor: '#FFF9DB',
    borderColor: '#FCC419',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 8,
  },
  recordBadgeText: {
    color: '#E67700',
    fontSize: 13,
    fontWeight: '800',
  },
  winBtnRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginTop: 6,
  },
  winBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  winBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
});
