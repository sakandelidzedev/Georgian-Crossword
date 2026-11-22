import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, useWindowDimensions, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MARATHON_WORDS, MarathonWord } from '../data/marathonWords';
import { useAppStore } from '../store/useAppStore';
import { Themes, isDarkThemeId } from '../theme';
import { playClick, playCorrectWord, playLevelWin } from '../utils/audio';
import { getCoins, setCoins as updateCoinsStorage } from '../utils/storage';

const MARATHON_BEST_KEY = '@crossword_marathon_best_score';

export default function MarathonScreen() {
  const router = useRouter();
  const { currentTheme } = useAppStore();
  const theme = Themes[currentTheme].colors;
  const isDark = isDarkThemeId(currentTheme);
  const { width } = useWindowDimensions();

  // Game state
  const [wordIndex, setWordIndex] = useState(0);
  const [shuffledQuestions, setShuffledQuestions] = useState<MarathonWord[]>(() => {
    return [...MARATHON_WORDS].sort(() => Math.random() - 0.5);
  });
  const currentQ: MarathonWord = shuffledQuestions[wordIndex] || shuffledQuestions[0];

  const [selectedTileIndexes, setSelectedTileIndexes] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [wordsCompleted, setWordsCompleted] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [isGameOver, setIsGameOver] = useState(false);
  const [highScore, setHighScore] = useState(0);
  const [isNewHigh, setIsNewHigh] = useState(false);
  const [floatingBonus, setFloatingBonus] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTransitioningRef = useRef(false);
  const bonusAnim = useRef(new Animated.Value(0)).current;

  // Load High Score on mount
  useEffect(() => {
    AsyncStorage.getItem(MARATHON_BEST_KEY).then((val) => {
      if (val) setHighScore(parseInt(val, 10));
    });

    // Start 1-second countdown
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
    };
  }, []);

  // Handle Game Over
  useEffect(() => {
    if (timeLeft === 0 && !isGameOver) {
      setIsGameOver(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

      // Check High Score
      if (score > highScore) {
        setIsNewHigh(true);
        setHighScore(score);
        AsyncStorage.setItem(MARATHON_BEST_KEY, score.toString());
      }

      // Reward coins only if at least 1 word was solved
      if (wordsCompleted > 0) {
        const earnedCoins = Math.max(5, Math.floor(score / 50));
        getCoins().then((c) => {
          updateCoinsStorage(c + earnedCoins);
        });
      }
    }
  }, [timeLeft, isGameOver, score, highScore, wordsCompleted]);

  // Show floating bonus animation
  const showBonus = (text: string) => {
    setFloatingBonus(text);
    bonusAnim.setValue(0);
    Animated.sequence([
      Animated.timing(bonusAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.delay(500),
      Animated.timing(bonusAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => setFloatingBonus(null));
  };

  // Answer formed by selected tiles
  const currentAnswer = selectedTileIndexes.map((idx) => currentQ.tiles[idx]).join('');

  // Tile press
  const handleTilePress = (tileIndex: number) => {
    if (isGameOver || isTransitioningRef.current || selectedTileIndexes.includes(tileIndex)) return;
    if (selectedTileIndexes.length >= currentQ.word.length) return;
    playClick();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const nextIndexes = [...selectedTileIndexes, tileIndex];
    setSelectedTileIndexes(nextIndexes);

    const nextAnswer = nextIndexes.map((idx) => currentQ.tiles[idx]).join('');

    // Check if fully formed
    if (nextAnswer.length === currentQ.word.length) {
      if (nextAnswer === currentQ.word) {
        // CORRECT!
        playCorrectWord();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        const newCombo = combo + 1;
        setCombo(newCombo);
        setWordsCompleted((w) => w + 1);

        // Multiplier & Bonus time
        const multiplier = newCombo >= 10 ? 4 : newCombo >= 6 ? 3 : newCombo >= 3 ? 2 : 1;
        const points = 100 * multiplier;
        const timeBonus = 3 + multiplier; // +4s, +5s, +6s, +7s

        setScore((s) => s + points);
        setTimeLeft((t) => Math.min(t + timeBonus, 99));

        showBonus(`+${timeBonus}წმ • +${points} ქულა!`);

        // Advance to next word
        isTransitioningRef.current = true;
        if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
        transitionTimeoutRef.current = setTimeout(() => {
          setSelectedTileIndexes([]);
          setWordIndex((i) => (i + 1) % shuffledQuestions.length);
          isTransitioningRef.current = false;
        }, 200);
      } else {
        // Incorrect
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setCombo(0);
        isTransitioningRef.current = true;
        if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
        transitionTimeoutRef.current = setTimeout(() => {
          setSelectedTileIndexes([]);
          isTransitioningRef.current = false;
        }, 300);
      }
    }
  };

  // Backspace tile
  const handleBackspaceTile = () => {
    if (selectedTileIndexes.length === 0 || isGameOver) return;
    playClick();
    setSelectedTileIndexes((prev) => prev.slice(0, prev.length - 1));
  };

  // Skip word (costs 4 seconds penalty)
  const handleSkip = () => {
    if (isGameOver) return;
    playClick();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCombo(0);
    setTimeLeft((t) => Math.max(1, t - 4));
    setSelectedTileIndexes([]);
    setWordIndex((i) => (i + 1) % shuffledQuestions.length);
  };

  // Restart game
  const handleRestart = () => {
    setSelectedTileIndexes([]);
    setScore(0);
    setCombo(0);
    setWordsCompleted(0);
    setTimeLeft(45);
    setIsGameOver(false);
    setIsNewHigh(false);
    setSelectedTileIndexes([]);
    isTransitioningRef.current = false;
    if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
    setShuffledQuestions([...MARATHON_WORDS].sort(() => Math.random() - 0.5));
    setWordIndex(0);

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const timerColor = timeLeft > 20 ? '#40C057' : timeLeft > 10 ? '#FD7E14' : '#FA5252';
  const multiplier = combo >= 10 ? 4 : combo >= 6 ? 3 : combo >= 3 ? 2 : 1;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* HEADER */}
      <View style={[styles.header, { backgroundColor: theme.headerBackground, borderColor: theme.cellBorder }]}>
        <TouchableOpacity 
          style={styles.backBtn} 
          onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }} 
          activeOpacity={0.7}
        >
          <Text style={[styles.backBtnText, { color: theme.text }]}>← მენიუ</Text>
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: theme.text }]}>სიტყვების მარათონი</Text>

        <View style={styles.bestScoreBadge}>
          <Text style={styles.bestScoreLabel}>რეკორდი</Text>
          <Text style={styles.bestScoreVal}>🏆 {highScore}</Text>
        </View>
      </View>

      {/* DASHBOARD: TIMER & SCORE */}
      <View style={styles.dashboard}>
        {/* Timer Box */}
        <View style={[styles.timerBox, { borderColor: timerColor }]}>
          <Text style={[styles.timerValue, { color: timerColor }]}>{timeLeft}წმ</Text>
          <Text style={styles.timerSub}>დარჩენილი დრო</Text>
        </View>

        {/* Floating bonus notification */}
        {floatingBonus && (
          <Animated.View
            style={[
              styles.floatingBonus,
              {
                opacity: bonusAnim,
                transform: [
                  {
                    translateY: bonusAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [10, -10],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.floatingBonusText}>{floatingBonus}</Text>
          </Animated.View>
        )}

        {/* Score Box */}
        <View style={styles.scoreBox}>
          <View style={styles.multiplierBadge}>
            <Text style={styles.multiplierText}>🔥 x{multiplier}</Text>
          </View>
          <Text style={[styles.scoreValue, { color: theme.text }]}>{score}</Text>
          <Text style={styles.scoreSub}>გამოცნობილი: {wordsCompleted}</Text>
        </View>
      </View>

      {/* QUESTION CARD */}
      <View style={[styles.card, { backgroundColor: theme.headerBackground, borderColor: theme.cellBorder }]}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTag}>შეკითხვა #{wordIndex + 1}</Text>
          <TouchableOpacity style={styles.skipBtn} onPress={handleSkip} activeOpacity={0.7}>
            <Text style={styles.skipBtnText}>გამოტოვება (-4წმ) ⏩</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.clueText, { color: theme.text }]}>{currentQ.clue}</Text>

        {/* ANSWER SLOTS */}
        <View style={styles.answerSlotsRow}>
          {Array(currentQ.word.length).fill(null).map((_, i) => {
            const char = currentAnswer[i] || '';
            const isFilled = Boolean(char);
            return (
              <View
                key={i}
                style={[
                  styles.slot,
                  {
                    backgroundColor: isFilled ? theme.primary : theme.cellBackground,
                    borderColor: isFilled ? theme.primary : theme.cellBorder,
                  },
                ]}
              >
                <Text style={[styles.slotChar, { color: isFilled ? '#FFF' : theme.text }]}>{char}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* LETTER TILES */}
      <View style={styles.tilesSection}>
        <View style={styles.tilesGrid}>
          {currentQ.tiles.map((tileLetter, index) => {
            const isUsed = selectedTileIndexes.includes(index);
            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.tile,
                  {
                    backgroundColor: isUsed ? (isDark ? '#2B303A' : '#E9ECEF') : theme.headerBackground,
                    borderColor: isUsed ? 'transparent' : theme.cellBorder,
                    opacity: isUsed ? 0.35 : 1,
                  },
                ]}
                disabled={isUsed || isGameOver}
                activeOpacity={0.6}
                onPress={() => handleTilePress(index)}
              >
                <Text style={[styles.tileText, { color: isUsed ? '#868E96' : theme.text }]}>{tileLetter}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ACTION BUTTONS (CLEAR / BACKSPACE) */}
        <View style={styles.actionBtnRow}>
          <TouchableOpacity
            style={[styles.clearBtn, { backgroundColor: theme.cellBackground, borderColor: theme.cellBorder }]}
            onPress={() => setSelectedTileIndexes([])}
            activeOpacity={0.7}
          >
            <Text style={[styles.clearBtnText, { color: theme.text }]}>გასუფთავება</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.backspaceTileBtn, { backgroundColor: theme.headerBackground, borderColor: theme.cellBorder }]}
            onPress={handleBackspaceTile}
            activeOpacity={0.7}
          >
            <Text style={[styles.backspaceTileText, { color: theme.text }]}>⌫ წაშლა</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* GAME OVER MODAL */}
      <Modal visible={isGameOver} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          {isNewHigh && <ConfettiCannon count={120} origin={{ x: width / 2, y: -20 }} />}
          <View style={[styles.gameOverCard, { backgroundColor: theme.headerBackground }]}>
            <Text style={styles.gameOverEmoji}>{isNewHigh ? '🏆' : '⏱️'}</Text>
            <Text style={[styles.gameOverTitle, { color: theme.text }]}>
              {isNewHigh ? 'ახალი რეკორდი!' : 'დრო ამოიწურა!'}
            </Text>

            <View style={styles.finalScoreBox}>
              <Text style={styles.finalScoreLabel}>საბოლოო ქულა</Text>
              <Text style={[styles.finalScoreVal, { color: theme.primary }]}>{score}</Text>
              <Text style={styles.finalWordsGuessed}>გამოცნობილია: {wordsCompleted} სიტყვა</Text>
            </View>

            {wordsCompleted > 0 && (
              <View style={styles.rewardBanner}>
                <Text style={styles.rewardBannerText}>💰 მიღებულია: +{Math.max(5, Math.floor(score / 50))} მონეტა</Text>
              </View>
            )}

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.cellActive }]}
                onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }}
              >
                <Text style={[styles.modalBtnText, { color: theme.primary }]}>მენიუ</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.primary }]}
                onPress={handleRestart}
              >
                <Text style={[styles.modalBtnText, { color: '#FFF' }]}>თავიდან თამაში 🔄</Text>
              </TouchableOpacity>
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
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  backBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  bestScoreBadge: {
    alignItems: 'flex-end',
  },
  bestScoreLabel: {
    fontSize: 10,
    color: '#868E96',
    fontWeight: '600',
  },
  bestScoreVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F59F00',
  },
  dashboard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  timerBox: {
    borderWidth: 2,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 6,
    alignItems: 'center',
  },
  timerValue: {
    fontSize: 26,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  timerSub: {
    fontSize: 10,
    color: '#868E96',
    fontWeight: '600',
  },
  floatingBonus: {
    position: 'absolute',
    left: '30%',
    top: 15,
    backgroundColor: '#FFF9DB',
    borderColor: '#FCC419',
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    zIndex: 10,
  },
  floatingBonusText: {
    color: '#E67700',
    fontSize: 13,
    fontWeight: '800',
  },
  scoreBox: {
    alignItems: 'flex-end',
  },
  multiplierBadge: {
    backgroundColor: '#FFE3E3',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginBottom: 2,
  },
  multiplierText: {
    color: '#E03131',
    fontSize: 12,
    fontWeight: '800',
  },
  scoreValue: {
    fontSize: 26,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  scoreSub: {
    fontSize: 11,
    color: '#868E96',
    fontWeight: '600',
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTag: {
    fontSize: 12,
    fontWeight: '800',
    color: '#748FFC',
    textTransform: 'uppercase',
  },
  skipBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  skipBtnText: {
    fontSize: 12,
    color: '#FA5252',
    fontWeight: '700',
  },
  clueText: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
    textAlign: 'center',
    marginVertical: 10,
  },
  answerSlotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  slot: {
    width: 38,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotChar: {
    fontSize: 20,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  tilesSection: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  tilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 16,
  },
  tile: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  tileText: {
    fontSize: 22,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  actionBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  clearBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  clearBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  backspaceTileBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  backspaceTileText: {
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  gameOverCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    elevation: 10,
  },
  gameOverEmoji: {
    fontSize: 54,
    marginBottom: 6,
  },
  gameOverTitle: {
    fontSize: 24,
    fontWeight: '900',
  },
  finalScoreBox: {
    alignItems: 'center',
    marginVertical: 14,
  },
  finalScoreLabel: {
    fontSize: 13,
    color: '#868E96',
    fontWeight: '600',
  },
  finalScoreVal: {
    fontSize: 42,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  finalWordsGuessed: {
    fontSize: 14,
    color: '#868E96',
    fontWeight: '600',
    marginTop: 4,
  },
  rewardBanner: {
    backgroundColor: '#EBFBEE',
    borderColor: '#51CF66',
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    marginBottom: 18,
  },
  rewardBannerText: {
    color: '#2B8A3E',
    fontSize: 14,
    fontWeight: '800',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalBtnText: {
    fontSize: 15,
    fontWeight: '800',
  },
});
