import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, useWindowDimensions, ScrollView, Platform } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import { useAppStore } from '../store/useAppStore';
import { Themes, isDarkThemeId } from '../theme';
import { DICTIONARY, DictionaryWord } from '../data/dictionary';
import { getCoins, setCoins as updateCoinsStorage, getAnagramStats, saveAnagramResult, updateStats } from '../utils/storage';
import { playClick, playCorrectWord, playLevelWin } from '../utils/audio';
import { showAlert } from '../utils/alert';

const GAME_DURATION = 60; // 60 seconds

const GEORGIAN_CHARS = 'აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ';
const GEORGIAN_LETTERS_SET = new Set(GEORGIAN_CHARS.split(''));

const EN_TO_KA: Record<string, string> = {
  a: 'ა', b: 'ბ', g: 'გ', d: 'დ', e: 'ე', v: 'ვ', z: 'ზ', t: 'თ', i: 'ი',
  k: 'კ', l: 'ლ', m: 'მ', n: 'ნ', o: 'ო', p: 'პ', j: 'ჟ', r: 'რ', s: 'ს',
  u: 'უ', f: 'ფ', q: 'ქ', y: 'ყ', c: 'ც', w: 'წ', x: 'ხ', h: 'ჰ',
  R: 'ღ', S: 'შ', C: 'ჩ', Z: 'ძ', T: 'თ', W: 'ჭ', J: 'ჟ'
};

interface LetterItem {
  id: string;
  char: string;
  isUsed: boolean;
}

export default function AnagramScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const tileSize = Math.min(Math.floor((Math.min(windowWidth, 480) - 60) / 7), 52);
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;

  // Filter curated suitable words (length 4 to 7 letters)
  const validWords = useMemo(() => {
    return DICTIONARY.filter(w => w.word.length >= 4 && w.word.length <= 7 && w.clue && w.clue.length > 3);
  }, []);

  const [isPlaying, setIsPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [score, setScore] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [streak, setStreak] = useState(1);
  const [coins, setCoins] = useState(0);
  const [earnedCoins, setEarnedCoins] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [showGameOverModal, setShowGameOverModal] = useState(false);

  const [currentWord, setCurrentWord] = useState<DictionaryWord | null>(null);
  const [scrambledLetters, setScrambledLetters] = useState<LetterItem[]>([]);
  const [selectedLetters, setSelectedLetters] = useState<LetterItem[]>([]);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load initial data
  useEffect(() => {
    const loadInitial = async () => {
      const c = await getCoins();
      setCoins(c);
      const st = await getAnagramStats();
      setHighScore(st.highScore);
    };
    loadInitial();
  }, []);

  // Shuffle array helper
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Start new round word
  const nextWord = useCallback(() => {
    if (validWords.length === 0) return;
    const randomWord = validWords[Math.floor(Math.random() * validWords.length)];
    setCurrentWord(randomWord);

    const letterItems: LetterItem[] = randomWord.word.split('').map((char, index) => ({
      id: `${char}-${index}-${Math.random()}`,
      char,
      isUsed: false,
    }));

    // Ensure it's not identical to original
    let shuffled = shuffle(letterItems);
    if (shuffled.map(l => l.char).join('') === randomWord.word && shuffled.length > 1) {
      shuffled = [shuffled[1], shuffled[0], ...shuffled.slice(2)];
    }

    setScrambledLetters(shuffled);
    setSelectedLetters([]);
  }, [validWords]);

  // Start / Restart game
  const startGame = useCallback(() => {
    setIsPlaying(true);
    setTimeLeft(GAME_DURATION);
    setScore(0);
    setSolvedCount(0);
    setStreak(1);
    setEarnedCoins(0);
    setIsNewRecord(false);
    setShowGameOverModal(false);
    nextWord();
  }, [nextWord]);

  // Timer countdown
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying]);

  // Handle Game Over
  useEffect(() => {
    if (isPlaying && timeLeft === 0) {
      setIsPlaying(false);
      playLevelWin();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Save results
      const handleGameOver = async () => {
        const res = await saveAnagramResult(score, solvedCount);
        setIsNewRecord(res.isNewRecord);
        if (res.isNewRecord) {
          setHighScore(score);
        }
        if (earnedCoins > 0) {
          const newCoins = coins + earnedCoins;
          setCoins(newCoins);
          await updateCoinsStorage(newCoins);
        }
        await updateStats({ wordsGuessed: solvedCount });
        setShowGameOverModal(true);
      };
      handleGameOver();
    }
  }, [isPlaying, timeLeft, score, solvedCount, earnedCoins, coins]);

  // Select letter from pool
  const handleSelectLetter = (letterItem: LetterItem) => {
    if (!isPlaying || letterItem.isUsed || !currentWord) return;
    playClick();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const newSelected = [...selectedLetters, letterItem];
    setSelectedLetters(newSelected);
    setScrambledLetters(prev => prev.map(l => l.id === letterItem.id ? { ...l, isUsed: true } : l));

    // Check if word is complete
    if (newSelected.length === currentWord.word.length) {
      const guessedWord = newSelected.map(l => l.char).join('');
      if (guessedWord === currentWord.word) {
        // Correct Word!
        playCorrectWord();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        const wordPoints = currentWord.word.length * 10 * streak;
        const rewardCoins = 5 + (streak > 2 ? 5 : 0);

        setScore(prev => prev + wordPoints);
        setSolvedCount(prev => prev + 1);
        setStreak(prev => Math.min(prev + 1, 5));
        setEarnedCoins(prev => prev + rewardCoins);
        setTimeLeft(prev => Math.min(prev + 3, GAME_DURATION)); // +3 sec bonus

        setTimeout(() => {
          nextWord();
        }, 300);
      } else {
        // Incorrect Word!
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setStreak(1);
        setTimeout(() => {
          // Reset placed letters
          setScrambledLetters(prev => prev.map(l => ({ ...l, isUsed: false })));
          setSelectedLetters([]);
        }, 400);
      }
    }
  };

  // Remove letter from selected word
  const handleRemoveLetter = (letterItem: LetterItem) => {
    if (!isPlaying) return;
    playClick();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    setSelectedLetters(prev => prev.filter(l => l.id !== letterItem.id));
    setScrambledLetters(prev => prev.map(l => l.id === letterItem.id ? { ...l, isUsed: false } : l));
  };

  // Shuffle remaining unused letters
  const handleShuffle = () => {
    if (!isPlaying) return;
    playClick();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const unused = scrambledLetters.filter(l => !l.isUsed);
    const used = scrambledLetters.filter(l => l.isUsed);
    setScrambledLetters([...shuffle(unused), ...used]);
  };

  // Hint: Put next correct letter in place (costs 5 coins)
  const handleUseHint = async () => {
    if (!isPlaying || !currentWord || coins < 5) {
      showAlert("არასაკმარისი მონეტა", "მინიშნებისთვის გჭირდებათ 5 მონეტა.");
      return;
    }

    // Check how many currently selected letters are already correct in order
    let matchCount = 0;
    while (
      matchCount < selectedLetters.length &&
      selectedLetters[matchCount].char === currentWord.word[matchCount]
    ) {
      matchCount++;
    }

    let currentSelected = selectedLetters;
    let currentPool = scrambledLetters;

    // If there were wrong letters at or after matchCount, return them to pool
    if (matchCount < selectedLetters.length) {
      const wrongIds = new Set(selectedLetters.slice(matchCount).map(l => l.id));
      currentSelected = selectedLetters.slice(0, matchCount);
      currentPool = scrambledLetters.map(l => wrongIds.has(l.id) ? { ...l, isUsed: false } : l);
      setSelectedLetters(currentSelected);
      setScrambledLetters(currentPool);
    }

    const nextIndex = matchCount;
    if (nextIndex >= currentWord.word.length) return;

    const neededChar = currentWord.word[nextIndex];
    const availableItem = currentPool.find(l => !l.isUsed && l.char === neededChar);

    if (availableItem) {
      const newCoins = coins - 5;
      setCoins(newCoins);
      await updateCoinsStorage(newCoins);
      
      const newSelected = [...currentSelected, availableItem];
      setSelectedLetters(newSelected);
      setScrambledLetters(currentPool.map(l => l.id === availableItem.id ? { ...l, isUsed: true } : l));

      if (newSelected.length === currentWord.word.length) {
        const guessedWord = newSelected.map(l => l.char).join('');
        if (guessedWord === currentWord.word) {
          playCorrectWord();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

          const wordPoints = currentWord.word.length * 10 * streak;
          const rewardCoins = 5 + (streak > 2 ? 5 : 0);

          setScore(prev => prev + wordPoints);
          setSolvedCount(prev => prev + 1);
          setStreak(prev => Math.min(prev + 1, 5));
          setEarnedCoins(prev => prev + rewardCoins);
          setTimeLeft(prev => Math.min(prev + 3, GAME_DURATION));

          setTimeout(() => {
            nextWord();
          }, 300);
        }
      }
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPlaying || !currentWord) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        if (selectedLetters.length > 0) {
          handleRemoveLetter(selectedLetters[selectedLetters.length - 1]);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        handleShuffle();
      } else {
        const key = e.key;
        const char = GEORGIAN_LETTERS_SET.has(key) ? key : EN_TO_KA[key];
        if (char) {
          const item = scrambledLetters.find(l => !l.isUsed && l.char === char);
          if (item) {
            e.preventDefault();
            handleSelectLetter(item);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, currentWord, selectedLetters, scrambledLetters]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={isDarkThemeId(currentTheme) ? "light" : "dark"} />

      {/* HEADER */}
      <View style={[styles.header, { backgroundColor: activeColors.headerBackground, borderBottomColor: activeColors.cellBorder }]}>
        <TouchableOpacity 
          style={[styles.backButton, { borderColor: activeColors.cellBorder }]} 
          onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }}
        >
          <Text style={[styles.backButtonText, { color: activeColors.text }]}>←</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: activeColors.text }]}>🎯 სიტყვების ანაგრამა</Text>
          <Text style={[styles.headerSubtitle, { color: isPlaying && timeLeft <= 10 ? '#FA5252' : activeColors.text }]}>
            {isPlaying ? `⏱️ დარჩა: ${timeLeft} წამი` : `რეკორდი: ${highScore} ⭐`}
          </Text>
        </View>

        <View style={styles.coinBadge}>
          <Text style={styles.coinIcon}>💰</Text>
          <Text style={styles.coinText}>{coins}</Text>
        </View>
      </View>

      {!isPlaying ? (
        /* START GAME LOBBY */
        <View style={styles.lobbyContainer}>
          <View style={[styles.lobbyCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={styles.lobbyEmoji}>🎯</Text>
            <Text style={[styles.lobbyTitle, { color: activeColors.text }]}>სიტყვების ანაგრამა</Text>
            <Text style={[styles.lobbyDesc, { color: activeColors.text }]}>
              ააწყვეთ სიტყვები არეული ასოებისგან 60 წამში! ყოველი გამოცნობილი სიტყვა გაძლევთ ქულებს, მონეტებს და დამატებით დროს!
            </Text>

            <View style={styles.lobbyStatsRow}>
              <View style={styles.lobbyStatItem}>
                <Text style={styles.lobbyStatIcon}>🏆</Text>
                <Text style={[styles.lobbyStatValue, { color: activeColors.primary }]}>{highScore}</Text>
                <Text style={styles.lobbyStatLabel}>საუკეთესო ქულა</Text>
              </View>
              <View style={styles.lobbyStatItem}>
                <Text style={styles.lobbyStatIcon}>⏱️</Text>
                <Text style={[styles.lobbyStatValue, { color: activeColors.text }]}>60 წმ</Text>
                <Text style={styles.lobbyStatLabel}>რაუნდის დრო</Text>
              </View>
            </View>

            <TouchableOpacity style={[styles.startBigButton, { backgroundColor: activeColors.primary }]} onPress={startGame} activeOpacity={0.8}>
              <Text style={styles.startBigButtonText}>🚀 დაწყება</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* IN-GAME ARENA */
        <ScrollView contentContainerStyle={styles.gameContent} showsVerticalScrollIndicator={false}>
          
          {/* STATS STRIP */}
          <View style={styles.statsStrip}>
            <View style={[styles.statChip, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
              <Text style={styles.statChipLabel}>ქულა</Text>
              <Text style={[styles.statChipValue, { color: activeColors.primary }]}>⭐ {score}</Text>
            </View>

            <View style={[styles.statChip, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
              <Text style={styles.statChipLabel}>სიტყვა</Text>
              <Text style={[styles.statChipValue, { color: activeColors.text }]}>🎯 {solvedCount}</Text>
            </View>

            <View style={[styles.statChip, { backgroundColor: streak > 1 ? '#FFF4E6' : activeColors.headerBackground, borderColor: streak > 1 ? '#FFD8A8' : activeColors.cellBorder }]}>
              <Text style={styles.statChipLabel}>კომბო</Text>
              <Text style={[styles.statChipValue, { color: streak > 1 ? '#E8590C' : activeColors.text }]}>🔥 x{streak}</Text>
            </View>
          </View>

          {/* CLUE CARD */}
          <View style={[styles.clueBox, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={styles.clueBadge}>❓ მინიშნება ({currentWord?.word.length} ასო)</Text>
            <Text style={[styles.clueText, { color: activeColors.text }]}>„{currentWord?.clue}“</Text>
          </View>

          {/* TARGET CONSTRUCTED SLOTS */}
          <View style={styles.targetSection}>
            <Text style={styles.targetLabel}>შედგენილი სიტყვა:</Text>
            <View style={styles.targetRow}>
              {Array.from({ length: currentWord?.word.length || 5 }).map((_, index) => {
                const item = selectedLetters[index];
                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.targetTile,
                      {
                        width: tileSize,
                        height: tileSize + 6,
                        backgroundColor: item ? activeColors.primary : activeColors.headerBackground,
                        borderColor: item ? activeColors.primary : activeColors.cellBorder,
                      }
                    ]}
                    onPress={() => item && handleRemoveLetter(item)}
                    activeOpacity={item ? 0.7 : 1}
                  >
                    <Text style={[styles.targetTileText, { color: item ? '#FFFFFF' : activeColors.text }]}>
                      {item ? item.char : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* LETTER POOL */}
          <View style={styles.poolSection}>
            <Text style={styles.poolLabel}>აირჩიეთ ასოები:</Text>
            <View style={styles.poolRow}>
              {scrambledLetters.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.poolTile,
                    {
                      width: tileSize + 4,
                      height: tileSize + 10,
                      backgroundColor: item.isUsed ? 'rgba(0,0,0,0.05)' : activeColors.headerBackground,
                      borderColor: item.isUsed ? '#E9ECEF' : activeColors.cellBorder,
                      opacity: item.isUsed ? 0.3 : 1,
                    }
                  ]}
                  onPress={() => handleSelectLetter(item)}
                  disabled={item.isUsed}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.poolTileText, { color: activeColors.text }]}>
                    {item.char}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ACTIONS BAR */}
          <View style={styles.gameActionsBar}>
            <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#F8F9FA', borderColor: activeColors.cellBorder }]} onPress={handleShuffle}>
              <Text style={styles.actionButtonText}>🔀 არევა</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#FFF4E6', borderColor: '#FFD8A8' }]} onPress={handleUseHint}>
              <Text style={[styles.actionButtonText, { color: '#D9480F' }]}>💡 ასო (5 💰)</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: '#FFF5F5', borderColor: '#FFC9C9' }]} 
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setScrambledLetters(prev => prev.map(l => ({ ...l, isUsed: false })));
                setSelectedLetters([]);
              }}
            >
              <Text style={[styles.actionButtonText, { color: '#FA5252' }]}>🗑️ გასუფთავება</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      )}

      {/* GAME OVER SUMMARY MODAL */}
      <Modal visible={showGameOverModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <ConfettiCannon count={80} origin={{ x: windowWidth / 2, y: 0 }} />
          <View style={[styles.modalCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={styles.modalEmoji}>{isNewRecord ? '🏆' : '⏰'}</Text>
            <Text style={[styles.modalTitle, { color: activeColors.text }]}>
              {isNewRecord ? 'ახალი რეკორდი!' : 'დრო ამოიწურა!'}
            </Text>

            <View style={styles.modalScoreCard}>
              <Text style={styles.modalScoreLabel}>დაგროვილი ქულა</Text>
              <Text style={[styles.modalScoreValue, { color: activeColors.primary }]}>⭐ {score}</Text>
            </View>

            <View style={styles.modalStatsRow}>
              <View style={styles.modalStatItem}>
                <Text style={[styles.modalStatNum, { color: activeColors.text }]}>{solvedCount}</Text>
                <Text style={styles.modalStatLabel}>სიტყვა</Text>
              </View>

              <View style={styles.modalStatItem}>
                <Text style={[styles.modalStatNum, { color: '#F59F00' }]}>+{earnedCoins}</Text>
                <Text style={styles.modalStatLabel}>მონეტა 💰</Text>
              </View>

              <View style={styles.modalStatItem}>
                <Text style={[styles.modalStatNum, { color: activeColors.text }]}>{highScore}</Text>
                <Text style={styles.modalStatLabel}>რეკორდი</Text>
              </View>
            </View>

            <TouchableOpacity style={[styles.modalPlayAgainBtn, { backgroundColor: activeColors.primary }]} onPress={startGame}>
              <Text style={styles.modalPlayAgainText}>🔄 თავიდან თამაში</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.modalMenuBtn, { backgroundColor: activeColors.secondary }]} onPress={() => setShowGameOverModal(false)}>
              <Text style={[styles.modalMenuText, { color: activeColors.text }]}>დახურვა</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: { fontSize: 18, fontWeight: 'bold' },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  headerSubtitle: { fontSize: 12, marginTop: 1, fontWeight: '600' },
  coinBadge: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9DB',
    paddingHorizontal: 10,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#F0E68C',
  },
  coinIcon: { fontSize: 13, marginRight: 3 },
  coinText: { fontSize: 13, fontWeight: 'bold', color: '#F59F00' },
  lobbyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  lobbyCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  lobbyEmoji: { fontSize: 54, marginBottom: 12 },
  lobbyTitle: { fontSize: 24, fontWeight: '900', marginBottom: 8 },
  lobbyDesc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    opacity: 0.8,
    marginBottom: 20,
  },
  lobbyStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 24,
  },
  lobbyStatItem: { alignItems: 'center' },
  lobbyStatIcon: { fontSize: 22, marginBottom: 4 },
  lobbyStatValue: { fontSize: 20, fontWeight: '900' },
  lobbyStatLabel: { fontSize: 11, color: '#868E96', marginTop: 2 },
  startBigButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  startBigButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  gameContent: {
    padding: 16,
    alignItems: 'center',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  statsStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
    gap: 8,
  },
  statChip: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  statChipLabel: { fontSize: 11, color: '#868E96', fontWeight: '600' },
  statChipValue: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  clueBox: {
    width: '100%',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    marginBottom: 24,
    alignItems: 'center',
  },
  clueBadge: { fontSize: 12, color: '#868E96', fontWeight: '700', marginBottom: 6 },
  clueText: { fontSize: 18, fontWeight: '800', textAlign: 'center', lineHeight: 24 },
  targetSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
  },
  targetLabel: { fontSize: 12, color: '#868E96', fontWeight: '600', marginBottom: 10 },
  targetRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  targetTile: {
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  targetTileText: { fontSize: 22, fontWeight: '900' },
  poolSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
  },
  poolLabel: { fontSize: 12, color: '#868E96', fontWeight: '600', marginBottom: 10 },
  poolRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  poolTile: {
    borderRadius: 14,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  poolTileText: { fontSize: 24, fontWeight: '900' },
  gameActionsBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
    marginTop: 10,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  actionButtonText: { fontSize: 13, fontWeight: 'bold' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalEmoji: { fontSize: 48, marginBottom: 10 },
  modalTitle: { fontSize: 24, fontWeight: '900', marginBottom: 14 },
  modalScoreCard: {
    backgroundColor: 'rgba(0,0,0,0.04)',
    width: '100%',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  modalScoreLabel: { fontSize: 12, color: '#868E96', marginBottom: 4 },
  modalScoreValue: { fontSize: 28, fontWeight: '900' },
  modalStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 20,
  },
  modalStatItem: { alignItems: 'center' },
  modalStatNum: { fontSize: 20, fontWeight: '900' },
  modalStatLabel: { fontSize: 11, color: '#868E96', marginTop: 2 },
  modalPlayAgainBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 8,
  },
  modalPlayAgainText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  modalMenuBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalMenuText: { fontSize: 15, fontWeight: '600' },
});
