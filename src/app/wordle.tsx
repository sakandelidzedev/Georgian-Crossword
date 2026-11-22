import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, useWindowDimensions, Share, Platform, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import { useAppStore } from '../store/useAppStore';
import { Themes, isDarkThemeId } from '../theme';
import { getDailyWordleWord } from '../data/wordleWords';
import { DICTIONARY } from '../data/dictionary';
import { getWordleState, saveWordleState, getWordleStats, updateWordleStats, WordleStats, getCoins, setCoins as updateCoinsStorage, updateStats } from '../utils/storage';
import { playClick, playCorrectWord, playLevelWin } from '../utils/audio';
import { showAlert } from '../utils/alert';

const WORD_LENGTH = 5;
const MAX_ATTEMPTS = 6;

const GEORGIAN_CHARS = 'აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ';
const GEORGIAN_LETTERS_SET = new Set(GEORGIAN_CHARS.split(''));

const EN_TO_KA: Record<string, string> = {
  a: 'ა', b: 'ბ', g: 'გ', d: 'დ', e: 'ე', v: 'ვ', z: 'ზ', t: 'თ', i: 'ი',
  k: 'კ', l: 'ლ', m: 'მ', n: 'ნ', o: 'ო', p: 'პ', j: 'ჟ', r: 'რ', s: 'ს',
  u: 'უ', f: 'ფ', q: 'ქ', y: 'ყ', c: 'ც', w: 'წ', x: 'ხ', h: 'ჰ',
  R: 'ღ', S: 'შ', C: 'ჩ', Z: 'ძ', T: 'თ', W: 'ჭ', J: 'ჟ'
};

const KEYBOARD_ROWS = [
  ['ქ','წ','ე','რ','ტ','ყ','უ','ი','ო','პ'],
  ['ა','ს','დ','ფ','გ','ჰ','ჯ','კ','ლ'],
  ['ზ','ხ','ც','ვ','ბ','ნ','მ'],
  ['ჭ','ღ','შ','ჩ','ძ','ჟ','თ']
];

export default function WordleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const effectiveKbWidth = Math.min(windowWidth, 480);
  const keyWidth = Math.floor((effectiveKbWidth - 16) / 10 - 3);
  const tileWidth = Math.min(Math.floor((effectiveKbWidth - 60) / 5), 62);
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;

  const params = useLocalSearchParams<{ date?: string }>();

  const todayStr = useMemo(() => {
    if (params.date) return params.date;
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, [params.date]);

  const targetWord = useMemo(() => getDailyWordleWord(todayStr), [todayStr]);

  const clueText = useMemo(() => {
    const dictWord = DICTIONARY.find(w => w.word === targetWord);
    if (dictWord && dictWord.clue) return dictWord.clue;
    return '5-ასოიანი ქართული სიტყვა';
  }, [targetWord]);

  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [isWon, setIsWon] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [showResultModal, setShowResultModal] = useState<boolean>(false);
  const [stats, setStats] = useState<WordleStats | null>(null);
  const [coins, setCoins] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    const init = async () => {
      const c = await getCoins();
      setCoins(c);
      const st = await getWordleStats();
      setStats(st);

      const savedState = await getWordleState(todayStr);
      if (savedState) {
        setGuesses(savedState.guesses);
        setIsWon(savedState.isWon);
        setIsGameOver(savedState.isOver);
        if (savedState.isOver) {
          setShowResultModal(true);
        }
      }
    };
    init();
  }, [todayStr]);

  const getGuessStatuses = useCallback((guess: string): ('correct' | 'present' | 'absent')[] => {
    const statuses: ('correct' | 'present' | 'absent')[] = Array(guess.length).fill('absent');
    const targetCounts: Record<string, number> = {};

    for (let i = 0; i < targetWord.length; i++) {
      if (guess[i] === targetWord[i]) {
        statuses[i] = 'correct';
      } else {
        const char = targetWord[i];
        targetCounts[char] = (targetCounts[char] || 0) + 1;
      }
    }

    for (let i = 0; i < guess.length; i++) {
      if (statuses[i] !== 'correct') {
        const char = guess[i];
        if (targetCounts[char] && targetCounts[char] > 0) {
          statuses[i] = 'present';
          targetCounts[char]--;
        }
      }
    }

    return statuses;
  }, [targetWord]);

  // Key letter statuses for coloring keyboard keys
  const keyStatuses = useMemo(() => {
    const statuses: Record<string, 'correct' | 'present' | 'absent'> = {};

    guesses.forEach(guess => {
      const rowStatuses = getGuessStatuses(guess);
      for (let i = 0; i < guess.length; i++) {
        const letter = guess[i];
        const st = rowStatuses[i];
        if (st === 'correct') {
          statuses[letter] = 'correct';
        } else if (st === 'present') {
          if (statuses[letter] !== 'correct') {
            statuses[letter] = 'present';
          }
        } else if (st === 'absent') {
          if (!statuses[letter]) {
            statuses[letter] = 'absent';
          }
        }
      }
    });

    return statuses;
  }, [guesses, getGuessStatuses]);

  const handleKeyPress = useCallback((letter: string) => {
    if (isGameOver) return;
    if (currentGuess.length < WORD_LENGTH) {
      playClick();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCurrentGuess(prev => prev + letter);
      setErrorMessage('');
    }
  }, [isGameOver, currentGuess]);

  const handleBackspace = useCallback(() => {
    if (isGameOver) return;
    if (currentGuess.length > 0) {
      playClick();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCurrentGuess(prev => prev.slice(0, -1));
      setErrorMessage('');
    }
  }, [isGameOver, currentGuess]);

  const handleEnter = useCallback(async () => {
    if (isGameOver) return;

    if (currentGuess.length < WORD_LENGTH) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setErrorMessage('ჩაწერეთ 5-ვე ასო სიტყვის შესამოწმებლად!');
      return;
    }

    const newGuesses = [...guesses, currentGuess];
    setGuesses(newGuesses);
    setCurrentGuess('');

    const won = currentGuess === targetWord;
    const over = won || newGuesses.length >= MAX_ATTEMPTS;

    if (won) {
      playLevelWin();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsWon(true);
      setIsGameOver(true);

      const reward = 25;
      const newCoins = coins + reward;
      setCoins(newCoins);
      await updateCoinsStorage(newCoins);
      await updateStats({ wordsGuessed: 1 });

      const updatedStats = await updateWordleStats(true, newGuesses.length);
      setStats(updatedStats);

      await saveWordleState(todayStr, {
        guesses: newGuesses,
        isWon: true,
        isOver: true,
        date: todayStr
      });

      setTimeout(() => setShowResultModal(true), 600);
    } else if (over) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setIsGameOver(true);

      const updatedStats = await updateWordleStats(false, newGuesses.length);
      setStats(updatedStats);

      await saveWordleState(todayStr, {
        guesses: newGuesses,
        isWon: false,
        isOver: true,
        date: todayStr
      });

      setTimeout(() => setShowResultModal(true), 600);
    } else {
      playCorrectWord();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await saveWordleState(todayStr, {
        guesses: newGuesses,
        isWon: false,
        isOver: false,
        date: todayStr
      });
    }
  }, [isGameOver, currentGuess, guesses, targetWord, coins, todayStr]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGameOver) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleEnter();
      } else {
        const key = e.key;
        if (GEORGIAN_LETTERS_SET.has(key)) {
          e.preventDefault();
          handleKeyPress(key);
        } else if (EN_TO_KA[key]) {
          e.preventDefault();
          handleKeyPress(EN_TO_KA[key]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameOver, handleBackspace, handleEnter, handleKeyPress]);

  const getTileStatus = (guess: string, index: number): 'correct' | 'present' | 'absent' => {
    return getGuessStatuses(guess)[index] || 'absent';
  };

  const handleShare = async () => {
    let resultEmoji = `ქართული დღის სიტყვა 🇬🇪 ${todayStr}\n${isWon ? guesses.length : 'X'}/${MAX_ATTEMPTS}\n\n`;

    guesses.forEach(guess => {
      for (let i = 0; i < guess.length; i++) {
        const st = getTileStatus(guess, i);
        if (st === 'correct') resultEmoji += '🟩';
        else if (st === 'present') resultEmoji += '🟨';
        else resultEmoji += '⬜';
      }
      resultEmoji += '\n';
    });

    resultEmoji += '\nითამაშე ქართული კროსვორდის აპლიკაციაში!';

    try {
      if (Platform.OS === 'web') {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(resultEmoji);
          showAlert("წარმატება", "შედეგი დაკოპირდა ბუფერში! 📋");
        } else {
          showAlert("შედეგი", resultEmoji);
        }
      } else {
        await Share.share({ message: resultEmoji });
      }
    } catch (e) {
      console.error(e);
    }
  };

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
          <Text style={[styles.headerTitle, { color: activeColors.text }]}>🟩 დღის სიტყვა</Text>
          <Text style={[styles.headerSubtitle, { color: activeColors.text }]}>
            მცდელობა {Math.min(guesses.length + 1, MAX_ATTEMPTS)} / {MAX_ATTEMPTS}
          </Text>
        </View>

        <View style={styles.coinBadge}>
          <Text style={styles.coinIcon}>💰</Text>
          <Text style={styles.coinText}>{coins}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        
        {/* CLUE CARD */}
        <View style={[styles.clueCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.primary }]}>
          <View style={styles.clueHeaderRow}>
            <Text style={styles.clueBadge}>❓ კითხვა-მინიშნება</Text>
            <Text style={[styles.clueLettersCount, { color: activeColors.primary }]}>5 ასო</Text>
          </View>
          <Text style={[styles.clueQuestion, { color: activeColors.text }]}>„{clueText}“</Text>
        </View>

        {/* ERROR TOAST */}
        {errorMessage ? (
          <View style={styles.errorToast}>
            <Text style={styles.errorToastText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* ACTIVE TYPING BOXES */}
        {!isGameOver ? (
          <View style={styles.activeWordSection}>
            <Text style={[styles.activeWordLabel, { color: activeColors.text }]}>ჩაწერეთ სიტყვა კლავიატურით:</Text>
            <View style={styles.activeRow}>
              {Array.from({ length: WORD_LENGTH }).map((_, index) => {
                const char = currentGuess[index] || '';
                const isSelected = index === currentGuess.length;
                return (
                  <View 
                    key={index} 
                    style={[
                      styles.activeTile, 
                      { 
                        width: tileWidth,
                        height: tileWidth + 8,
                        backgroundColor: activeColors.headerBackground, 
                        borderColor: isSelected ? activeColors.primary : char ? activeColors.text : activeColors.cellBorder,
                        borderWidth: isSelected ? 3 : 2
                      }
                    ]}
                  >
                    <Text style={[styles.activeTileText, { color: activeColors.text }]}>
                      {char}
                    </Text>
                  </View>
                );
              })}
            </View>

            <TouchableOpacity 
              style={[
                styles.submitButton, 
                { backgroundColor: currentGuess.length === WORD_LENGTH ? '#2B8A3E' : '#ADB5BD' }
              ]} 
              onPress={handleEnter}
              activeOpacity={0.8}
            >
              <Text style={styles.submitButtonText}>✓ სიტყვის შემოწმება</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.completedBanner, { backgroundColor: isWon ? '#EBFBEE' : '#FFF5F5', borderColor: isWon ? '#8CE99A' : '#FFC9C9' }]}>
            <Text style={[styles.completedBannerText, { color: isWon ? '#2B8A3E' : '#E03131' }]}>
              {isWon ? '🎉 გილოცავთ! სიტყვა სწორად გამოიცანით!' : `სიტყვა იყო: „${targetWord}“`}
            </Text>
            <TouchableOpacity style={styles.viewResultBtn} onPress={() => setShowResultModal(true)}>
              <Text style={styles.viewResultBtnText}>შედეგების ნახვა</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* PREVIOUS GUESSES HISTORY */}
        {guesses.length > 0 && (
          <View style={styles.historySection}>
            <Text style={[styles.historyTitle, { color: activeColors.text }]}>წინა მცდელობები:</Text>
            {guesses.map((guess, rIndex) => (
              <View key={rIndex} style={styles.historyRow}>
                <Text style={[styles.historyRowNum, { color: activeColors.text }]}>#{rIndex + 1}</Text>
                <View style={styles.historyTilesRow}>
                  {Array.from({ length: WORD_LENGTH }).map((_, cIndex) => {
                    const status = getTileStatus(guess, cIndex);
                    let bg = '#6C757D';
                    let label = '';
                    if (status === 'correct') {
                      bg = '#2B8A3E';
                      label = '✓';
                    } else if (status === 'present') {
                      bg = '#E67700';
                      label = '↔';
                    }

                    return (
                      <View key={cIndex} style={[styles.historyTile, { backgroundColor: bg }]}>
                        <Text style={styles.historyTileLetter}>{guess[cIndex]}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}

            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#2B8A3E' }]} />
                <Text style={[styles.legendText, { color: activeColors.text }]}>სწორია</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#E67700' }]} />
                <Text style={[styles.legendText, { color: activeColors.text }]}>სხვა ადგილასაა</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#6C757D' }]} />
                <Text style={[styles.legendText, { color: activeColors.text }]}>არ შედის</Text>
              </View>
            </View>
          </View>
        )}

      </ScrollView>

      {/* ON-SCREEN KEYBOARD */}
      <View style={[styles.keyboardContainer, { backgroundColor: activeColors.keyboardBackground, borderTopColor: activeColors.cellBorder, paddingBottom: Math.max(insets.bottom, 10) }]}>
        {KEYBOARD_ROWS.map((row, i) => (
          <View key={i} style={styles.keyboardRow}>
            {row.map(letter => {
              const status = keyStatuses[letter];
              let keyBg = activeColors.keyBackground;
              let keyColor = activeColors.keyText;

              if (status === 'correct') {
                keyBg = '#2B8A3E';
                keyColor = '#FFFFFF';
              } else if (status === 'present') {
                keyBg = '#E67700';
                keyColor = '#FFFFFF';
              } else if (status === 'absent') {
                keyBg = '#6C757D';
                keyColor = '#CED4DA';
              }

              return (
                <TouchableOpacity 
                  key={letter} 
                  style={[styles.key, { width: keyWidth, backgroundColor: keyBg }]}
                  onPress={() => handleKeyPress(letter)}
                >
                  <Text style={[styles.keyText, { color: keyColor }]}>{letter}</Text>
                </TouchableOpacity>
              );
            })}

            {i === KEYBOARD_ROWS.length - 1 && (
              <TouchableOpacity style={styles.backspaceKey} onPress={handleBackspace}>
                <Text style={styles.backspaceKeyText}>⌫</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>

      {/* RESULT MODAL */}
      <Modal visible={showResultModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          {isWon && <ConfettiCannon count={100} origin={{ x: windowWidth / 2, y: 0 }} />}
          <View style={[styles.modalCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={styles.modalEmoji}>{isWon ? '🎉' : '😔'}</Text>
            <Text style={[styles.modalTitle, { color: activeColors.text }]}>
              {isWon ? 'ბრწყინვალეა!' : 'თამაში დასრულდა'}
            </Text>
            
            <View style={styles.wordRevealBox}>
              <Text style={styles.wordRevealLabel}>დღევანდელი სიტყვა იყო:</Text>
              <Text style={[styles.wordRevealWord, { color: activeColors.primary }]}>{targetWord}</Text>
            </View>

            {isWon && (
              <View style={styles.rewardBanner}>
                <Text style={styles.rewardText}>🎁 საჩუქარი: +25 მონეტა!</Text>
              </View>
            )}

            {/* STATS ROW */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: activeColors.text }]}>{stats?.played || 0}</Text>
                <Text style={styles.statLabel}>ნათამაშები</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: activeColors.text }]}>
                  {stats?.played ? Math.round(((stats.won || 0) / stats.played) * 100) : 0}%
                </Text>
                <Text style={styles.statLabel}>მოგება %</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: activeColors.text }]}>{stats?.currentStreak || 0}</Text>
                <Text style={styles.statLabel}>სერია 🔥</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNumber, { color: activeColors.text }]}>{stats?.maxStreak || 0}</Text>
                <Text style={styles.statLabel}>მაქს სერია</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
              <Text style={styles.shareButtonText}>📤 შედეგის გაზიარება</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.closeButton, { backgroundColor: activeColors.secondary }]} 
              onPress={() => setShowResultModal(false)}
            >
              <Text style={[styles.closeButtonText, { color: activeColors.text }]}>დახურვა</Text>
            </TouchableOpacity>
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
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  backButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
    opacity: 0.7,
  },
  coinBadge: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9DB',
    paddingHorizontal: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F0E68C',
  },
  coinIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  coinText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#F59F00',
  },
  scrollContent: {
    padding: 16,
    alignItems: 'center',
  },
  clueCard: {
    width: '100%',
    borderRadius: 18,
    padding: 16,
    borderWidth: 2,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  clueHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  clueBadge: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#495057',
  },
  clueLettersCount: {
    fontSize: 13,
    fontWeight: '800',
  },
  clueQuestion: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 26,
    textAlign: 'center',
    marginTop: 4,
  },
  errorToast: {
    alignSelf: 'center',
    backgroundColor: '#FA5252',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 14,
    marginBottom: 14,
  },
  errorToastText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  activeWordSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
  },
  activeWordLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
    opacity: 0.8,
  },
  activeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 14,
  },
  activeTile: {
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 3.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  activeTileText: {
    fontSize: 28,
    fontWeight: '900',
  },
  submitButton: {
    width: '100%',
    maxWidth: 320,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  completedBanner: {
    width: '100%',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    marginBottom: 20,
  },
  completedBannerText: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  viewResultBtn: {
    backgroundColor: '#3B5BDB',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  viewResultBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  historySection: {
    width: '100%',
    marginTop: 10,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E9ECEF',
    alignItems: 'center',
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
    opacity: 0.7,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  historyRowNum: {
    fontSize: 12,
    fontWeight: 'bold',
    width: 25,
    opacity: 0.6,
  },
  historyTilesRow: {
    flexDirection: 'row',
  },
  historyTile: {
    width: 44,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 3,
  },
  historyTileLetter: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 5,
  },
  legendText: {
    fontSize: 11,
    opacity: 0.7,
  },
  keyboardContainer: {
    paddingTop: 8,
    borderTopWidth: 1,
  },
  keyboardRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 6,
  },
  key: {
    height: 42,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 1.5,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 1,
  },
  keyText: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  backspaceKey: {
    paddingHorizontal: 10,
    height: 42,
    backgroundColor: '#868E96',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 3,
  },
  backspaceKeyText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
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
  modalEmoji: {
    fontSize: 48,
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 12,
  },
  wordRevealBox: {
    backgroundColor: 'rgba(0,0,0,0.05)',
    padding: 12,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
    marginBottom: 14,
  },
  wordRevealLabel: {
    fontSize: 12,
    color: '#868E96',
    marginBottom: 4,
  },
  wordRevealWord: {
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  rewardBanner: {
    backgroundColor: '#EBFBEE',
    borderWidth: 1,
    borderColor: '#8CE99A',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  rewardText: {
    color: '#2B8A3E',
    fontWeight: 'bold',
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginVertical: 14,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 11,
    color: '#868E96',
    marginTop: 2,
  },
  shareButton: {
    backgroundColor: '#3B5BDB',
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  shareButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  closeButton: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  closeButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
