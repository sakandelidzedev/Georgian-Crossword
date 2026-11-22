import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, Platform, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import { Themes, isDarkThemeId } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { WORD_SEARCH_THEMES, WordSearchTheme, generateWordSearchGrid, GeneratedWordSearch, PlacedWord } from '../data/wordSearchWords';
import { getCoins, setCoins as updateCoinsStorage, getWordSearchCompletedThemes, markWordSearchThemeCompleted, updateStats } from '../utils/storage';
import { playClick, playCorrectWord, playLevelWin } from '../utils/audio';
import { updateQuestProgress } from '../utils/quests';
import ShareCardModal from '../components/ShareCardModal';
import { showAlert } from '../utils/alert';

const PATH_COLORS = ['#40C057', '#228BE6', '#FD7E14', '#BE4BDB', '#FAB005', '#12B886', '#E64980'];

export default function WordSearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;
  const { width } = useWindowDimensions();

  const [selectedThemeIndex, setSelectedThemeIndex] = useState<number>(0);
  const [completedThemes, setCompletedThemes] = useState<string[]>([]);
  const [coins, setCoins] = useState<number>(0);

  const theme: WordSearchTheme = WORD_SEARCH_THEMES[selectedThemeIndex];

  const [gameData, setGameData] = useState<GeneratedWordSearch | null>(null);
  const [foundWords, setFoundWords] = useState<Set<string>>(new Set());
  const [foundPaths, setFoundPaths] = useState<{ path: { row: number; col: number }[]; color: string }[]>([]);
  
  const [startCell, setStartCell] = useState<{ row: number; col: number } | null>(null);
  const [hoverPath, setHoverPath] = useState<{ row: number; col: number }[]>([]);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ row: number; col: number } | null>(null);
  const dragEndRef = useRef<{ row: number; col: number } | null>(null);
  const suppressNextPressRef = useRef(false);

  const [isWon, setIsWon] = useState<boolean>(false);
  const [showWinModal, setShowWinModal] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [showThemeModal, setShowThemeModal] = useState<boolean>(false);
  const [timeSeconds, setTimeSeconds] = useState<number>(0);

  const initTheme = useCallback((th: WordSearchTheme) => {
    const generated = generateWordSearchGrid(th);
    setGameData(generated);
    setFoundWords(new Set());
    setFoundPaths([]);
    setStartCell(null);
    setHoverPath([]);
    setIsWon(false);
    setShowWinModal(false);
    setTimeSeconds(0);
  }, []);

  useEffect(() => {
    getCoins().then(setCoins);
    getWordSearchCompletedThemes().then(setCompletedThemes);
    initTheme(theme);
  }, [initTheme, theme]);

  // Timer
  useEffect(() => {
    if (isWon) return;
    const interval = setInterval(() => {
      setTimeSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isWon]);

  // Compute cell size
  const cellSize = useMemo(() => {
    const padding = 32;
    const availableWidth = Math.min(width - padding, 420);
    const size = theme ? theme.gridSize : 9;
    return Math.floor(availableWidth / size);
  }, [width, theme]);

  // Helper: check if a cell is in found paths
  const getCellFoundColor = useCallback((row: number, col: number) => {
    for (const fp of foundPaths) {
      if (fp.path.some(pt => pt.row === row && pt.col === col)) {
        return fp.color;
      }
    }
    return null;
  }, [foundPaths]);

  // Helper: check if cell is in current active hover path
  const isCellHovered = useCallback((row: number, col: number) => {
    return hoverPath.some(pt => pt.row === row && pt.col === col);
  }, [hoverPath]);

  const computeLinePath = (start: { row: number; col: number }, end: { row: number; col: number }) => {
    const dRow = end.row - start.row;
    const dCol = end.col - start.col;
    const isHorizontal = dRow === 0 && dCol !== 0;
    const isVertical = dCol === 0 && dRow !== 0;
    const isDiagonal = Math.abs(dRow) === Math.abs(dCol) && dRow !== 0;
    if (!isHorizontal && !isVertical && !isDiagonal) return null;

    const stepRow = dRow === 0 ? 0 : dRow > 0 ? 1 : -1;
    const stepCol = dCol === 0 ? 0 : dCol > 0 ? 1 : -1;
    const length = Math.max(Math.abs(dRow), Math.abs(dCol)) + 1;
    const path: { row: number; col: number }[] = [];
    for (let i = 0; i < length; i++) {
      path.push({ row: start.row + i * stepRow, col: start.col + i * stepCol });
    }
    return path;
  };

  const evaluatePath = useCallback((start: { row: number; col: number }, end: { row: number; col: number }) => {
    if (isWon || !gameData) return false;
    const path = computeLinePath(start, end);
    if (!path) return false;

    const selectedLetters = path.map(pt => gameData.grid[pt.row][pt.col]).join('');
    const reversedLetters = selectedLetters.split('').reverse().join('');

    const matched = gameData.placedWords.find(pw =>
      !foundWords.has(pw.word) && (pw.word === selectedLetters || pw.word === reversedLetters)
    );

    if (matched) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      playCorrectWord();
      const nextFoundWords = new Set(foundWords);
      nextFoundWords.add(matched.word);
      setFoundWords(nextFoundWords);

      const colorIndex = foundPaths.length % PATH_COLORS.length;
      setFoundPaths(prev => [...prev, { path, color: PATH_COLORS[colorIndex] }]);

      updateQuestProgress('words', 1);
      updateStats({ wordsGuessed: 1 });

      if (nextFoundWords.size === gameData.placedWords.length) {
        setIsWon(true);
        playLevelWin();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        markWordSearchThemeCompleted(theme.id);
        setCompletedThemes(prev => [...prev, theme.id]);

        getCoins().then(async c => {
          const reward = 15;
          const newCoins = c + reward;
          setCoins(newCoins);
          await updateCoinsStorage(newCoins);
        });

        setTimeout(() => {
          setShowWinModal(true);
        }, 600);
      }
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    setStartCell(null);
    setHoverPath([]);
    return true;
  }, [isWon, gameData, foundWords, foundPaths.length, theme.id]);

  // Web pointer drag end listener
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handlePointerUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      const start = dragStartRef.current;
      const end = dragEndRef.current;
      dragStartRef.current = null;
      dragEndRef.current = null;
      if (start && end && (start.row !== end.row || start.col !== end.col)) {
        suppressNextPressRef.current = true;
        if (!evaluatePath(start, end)) {
          setStartCell(null);
          setHoverPath([]);
        }
      }
    };
    window.addEventListener('pointerup', handlePointerUp);
    return () => window.removeEventListener('pointerup', handlePointerUp);
  }, [evaluatePath]);

  // Handle cell click (2-step selection: tap start, tap end)
  const handleCellPress = (row: number, col: number) => {
    if (suppressNextPressRef.current) {
      suppressNextPressRef.current = false;
      return;
    }
    if (isWon || !gameData) return;
    playClick();

    if (!startCell) {
      setStartCell({ row, col });
      setHoverPath([{ row, col }]);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else {
      if (!evaluatePath(startCell, { row, col })) {
        // Retarget new start if not on a valid line
        setStartCell({ row, col });
        setHoverPath([{ row, col }]);
      }
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={isDarkThemeId(currentTheme) ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }}>
          <Text style={[styles.backButtonText, { color: activeColors.text }]}>←</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.themeSelector} onPress={() => setShowThemeModal(true)}>
          <Text style={[styles.themeTitle, { color: activeColors.text }]}>
            {theme.icon} {theme.title} ▾
          </Text>
        </TouchableOpacity>

        <View style={styles.coinBadge}>
          <Text style={styles.coinIcon}>💰</Text>
          <Text style={styles.coinText}>{coins}</Text>
        </View>
      </View>

      {/* Progress & Timer Bar */}
      <View style={[styles.subBar, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
        <Text style={[styles.progressText, { color: activeColors.text }]}>
          სიტყვები: <Text style={{ color: activeColors.primary, fontWeight: '900' }}>{foundWords.size}/{gameData?.placedWords.length || 0}</Text>
        </Text>
        <Text style={[styles.timerText, { color: '#868E96' }]}>⏱️ {formatTime(timeSeconds)}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Grid Container */}
        {gameData && (
          <View style={[styles.gridCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <View style={styles.grid}>
              {gameData.grid.map((row, rIdx) => (
                <View key={`r-${rIdx}`} style={styles.row}>
                  {row.map((letter, cIdx) => {
                    const foundColor = getCellFoundColor(rIdx, cIdx);
                    const isHovered = isCellHovered(rIdx, cIdx);
                    const isStart = startCell?.row === rIdx && startCell?.col === cIdx;

                    return (
                      <TouchableOpacity
                        key={`c-${rIdx}-${cIdx}`}
                        style={[
                          styles.cell,
                          {
                            width: cellSize,
                            height: cellSize,
                            backgroundColor: foundColor
                              ? foundColor
                              : isHovered
                              ? '#FFE066'
                              : isStart
                              ? '#FAB005'
                              : activeColors.cellBackground,
                            borderColor: activeColors.cellBorder,
                          },
                          Platform.OS === 'web' && ({ userSelect: 'none' } as any),
                        ]}
                        activeOpacity={0.6}
                        onPress={() => handleCellPress(rIdx, cIdx)}
                        {...(Platform.OS === 'web'
                          ? ({
                              onPointerDown: () => {
                                if (isWon || !gameData) return;
                                isDraggingRef.current = true;
                                dragStartRef.current = { row: rIdx, col: cIdx };
                                dragEndRef.current = { row: rIdx, col: cIdx };
                                setStartCell({ row: rIdx, col: cIdx });
                                setHoverPath([{ row: rIdx, col: cIdx }]);
                              },
                              onPointerEnter: () => {
                                if (!isDraggingRef.current || !dragStartRef.current) return;
                                dragEndRef.current = { row: rIdx, col: cIdx };
                                const path = computeLinePath(dragStartRef.current, { row: rIdx, col: cIdx });
                                setHoverPath(path || [dragStartRef.current]);
                              },
                            } as any)
                          : {})}
                      >
                        <Text
                          style={[
                            styles.cellLetter,
                            {
                              color: foundColor ? '#FFFFFF' : activeColors.text,
                              fontSize: Math.max(14, cellSize * 0.45)
                            }
                          ]}
                        >
                          {letter}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Word Targets List */}
        <View style={styles.wordListSection}>
          <Text style={[styles.sectionTitle, { color: activeColors.text }]}>მოსაძებნი სიტყვები:</Text>
          <View style={styles.wordsGrid}>
            {gameData?.placedWords.map((pw, idx) => {
              const isFound = foundWords.has(pw.word);
              return (
                <View
                  key={`pw-${idx}`}
                  style={[
                    styles.wordPill,
                    {
                      backgroundColor: isFound ? '#D3F9D8' : activeColors.headerBackground,
                      borderColor: isFound ? '#40C057' : activeColors.cellBorder,
                    }
                  ]}
                >
                  <Text
                    style={[
                      styles.wordPillText,
                      {
                        color: isFound ? '#2B8A3E' : activeColors.text,
                        textDecorationLine: isFound ? 'line-through' : 'none',
                      }
                    ]}
                  >
                    {isFound ? '✓ ' : ''}{pw.word}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Win Modal */}
      <Modal visible={showWinModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.winCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={styles.winEmoji}>🎉</Text>
            <Text style={[styles.winTitle, { color: activeColors.text }]}>შესანიშნავია!</Text>
            <Text style={styles.winSubtext}>
              თქვენ წარმატებით იპოვეთ ყველა სიტყვა თემაში „{theme.title}“!
            </Text>

            <View style={[styles.rewardBadge, { backgroundColor: '#FFF9DB', borderColor: '#FAB005' }]}>
              <Text style={styles.rewardText}>ჯილდო: +15 💰</Text>
            </View>

            <Text style={[styles.winTimeText, { color: '#868E96' }]}>დრო: {formatTime(timeSeconds)}</Text>

            <TouchableOpacity
              style={[styles.modalActionBtn, { backgroundColor: activeColors.primary }]}
              onPress={() => {
                setShowWinModal(false);
                setShowShareModal(true);
              }}
            >
              <Text style={styles.modalActionBtnText}>📤 გაზიარება</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalSecondaryBtn, { borderColor: activeColors.cellBorder }]}
              onPress={() => {
                setShowWinModal(false);
                setShowThemeModal(true);
              }}
            >
              <Text style={[styles.modalSecondaryBtnText, { color: activeColors.text }]}>შემდეგი თემა ➔</Text>
            </TouchableOpacity>
          </View>
          <ConfettiCannon count={150} origin={{ x: -10, y: 0 }} autoStart fadeOut />
        </View>
      </Modal>

      {/* Theme Picker Modal */}
      <Modal visible={showThemeModal} transparent animationType="slide" onRequestClose={() => setShowThemeModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.themePickerCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <View style={styles.themePickerHeader}>
              <Text style={[styles.themePickerTitle, { color: activeColors.text }]}>აირჩიეთ თემა</Text>
              <TouchableOpacity onPress={() => setShowThemeModal(false)}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: activeColors.text }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {WORD_SEARCH_THEMES.map((th, idx) => {
                const isCurrent = idx === selectedThemeIndex;
                const isDone = completedThemes.includes(th.id);

                return (
                  <TouchableOpacity
                    key={th.id}
                    style={[
                      styles.themeRow,
                      {
                        backgroundColor: isCurrent ? activeColors.background : 'transparent',
                        borderColor: isCurrent ? activeColors.primary : activeColors.cellBorder,
                      }
                    ]}
                    onPress={() => {
                      setSelectedThemeIndex(idx);
                      setShowThemeModal(false);
                    }}
                  >
                    <Text style={{ fontSize: 26, marginRight: 12 }}>{th.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.themeRowTitle, { color: activeColors.text }]}>{th.title}</Text>
                      <Text style={styles.themeRowDesc}>{th.description}</Text>
                    </View>
                    {isDone && <Text style={{ fontSize: 16 }}>⭐</Text>}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Share Modal */}
      <ShareCardModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        gameType="wordsearch"
        title={`სიტყვების ძიება: ${theme.title}`}
        statsText={`იპოვა ${foundWords.size} სიტყვა ${formatTime(timeSeconds)}-ში!`}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: { fontSize: 18, fontWeight: 'bold' },
  themeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  themeTitle: {
    fontSize: 17,
    fontWeight: '900',
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9DB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFD8A8',
  },
  coinIcon: { fontSize: 14, marginRight: 4 },
  coinText: { fontSize: 13, fontWeight: '800', color: '#E67700' },
  subBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  progressText: { fontSize: 14, fontWeight: '700' },
  timerText: { fontSize: 14, fontWeight: '800' },
  content: {
    padding: 16,
    alignItems: 'center',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  gridCard: {
    padding: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  grid: {},
  row: { flexDirection: 'row' },
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
    margin: 1.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  cellLetter: {
    fontWeight: '900',
  },
  wordListSection: {
    width: '100%',
    maxWidth: 420,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  wordsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wordPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  wordPillText: {
    fontSize: 13,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  winCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 24,
    alignItems: 'center',
  },
  winEmoji: { fontSize: 44, marginBottom: 8 },
  winTitle: { fontSize: 24, fontWeight: '900', marginBottom: 6 },
  winSubtext: { fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 20, marginBottom: 14 },
  rewardBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  rewardText: { fontSize: 15, fontWeight: '800', color: '#E67700' },
  winTimeText: { fontSize: 13, marginBottom: 18 },
  modalActionBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 10,
  },
  modalActionBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  modalSecondaryBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalSecondaryBtnText: { fontSize: 15, fontWeight: '800' },
  themePickerCard: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '75%',
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 20,
  },
  themePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  themePickerTitle: { fontSize: 20, fontWeight: '900' },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  themeRowTitle: { fontSize: 15, fontWeight: '800' },
  themeRowDesc: { fontSize: 12, color: '#868E96', marginTop: 2 },
});
