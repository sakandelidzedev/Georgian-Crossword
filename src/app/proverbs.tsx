import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import { Themes, isDarkThemeId } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { PROVERB_LEVELS, ProverbLevel } from '../data/proverbs';
import { getCoins, setCoins as updateCoinsStorage, getProverbsCompleted, markProverbCompleted, updateStats } from '../utils/storage';
import { playClick, playCorrectWord, playLevelWin } from '../utils/audio';
import { updateQuestProgress } from '../utils/quests';
import ShareCardModal from '../components/ShareCardModal';
import { showAlert } from '../utils/alert';

export default function ProverbsScreen() {
  const router = useRouter();
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;

  const [levelIndex, setLevelIndex] = useState<number>(0);
  const [completedList, setCompletedList] = useState<string[]>([]);
  const [coins, setCoins] = useState<number>(0);

  const currentLevel: ProverbLevel = PROVERB_LEVELS[levelIndex] || PROVERB_LEVELS[0];

  // Scrambled pool of words: each with unique index to support duplicate words like "მოძრაობა"
  const [poolWords, setPoolWords] = useState<{ id: string; word: string }[]>([]);
  const [selectedWords, setSelectedWords] = useState<{ id: string; word: string }[]>([]);

  const [isWon, setIsWon] = useState<boolean>(false);
  const [showWinModal, setShowWinModal] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [showLevelSelect, setShowLevelSelect] = useState<boolean>(false);

  const initLevel = useCallback((lvl: ProverbLevel) => {
    const indexed = lvl.words.map((w, idx) => ({ id: `${lvl.id}-${idx}-${w}`, word: w }));
    // Shuffle
    const shuffled = [...indexed].sort(() => 0.5 - Math.random());
    setPoolWords(shuffled);
    setSelectedWords([]);
    setIsWon(false);
    setShowWinModal(false);
  }, []);

  useEffect(() => {
    getCoins().then(setCoins);
    getProverbsCompleted().then(setCompletedList);
    initLevel(currentLevel);
  }, [initLevel, currentLevel]);

  // Tap word from pool -> move to selected
  const handleSelectWord = (item: { id: string; word: string }) => {
    if (isWon) return;
    playClick();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const nextSelected = [...selectedWords, item];
    const nextPool = poolWords.filter(p => p.id !== item.id);

    setSelectedWords(nextSelected);
    setPoolWords(nextPool);

    // If all words are chosen, check correctness
    if (nextSelected.length === currentLevel.words.length) {
      const reconstructed = nextSelected.map(w => w.word).join(' ');
      if (reconstructed === currentLevel.originalText) {
        // WIN!
        setIsWon(true);
        playLevelWin();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        markProverbCompleted(currentLevel.id);
        setCompletedList(prev => [...prev, currentLevel.id]);

        updateQuestProgress('words', currentLevel.words.length);
        updateStats({ wordsGuessed: currentLevel.words.length });

        getCoins().then(async c => {
          const reward = 10;
          const newCoins = c + reward;
          setCoins(newCoins);
          await updateCoinsStorage(newCoins);
        });

        setTimeout(() => {
          setShowWinModal(true);
        }, 500);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    }
  };

  // Tap word from selected -> return to pool
  const handleDeselectWord = (item: { id: string; word: string }) => {
    if (isWon) return;
    playClick();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    setSelectedWords(prev => prev.filter(p => p.id !== item.id));
    setPoolWords(prev => [...prev, item]);
  };

  // Hint: Put next correct word in place (costs 5 coins)
  const handleUseHint = async () => {
    if (isWon) return;
    if (coins < 10) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showAlert('არასაკმარისი მონეტა', 'მინიშნებისთვის გჭირდებათ 10 მონეტა.');
      return;
    }

    // Determine how many words in selected are currently matching target prefix
    let matchCount = 0;
    while (
      matchCount < selectedWords.length &&
      selectedWords[matchCount].word === currentLevel.words[matchCount]
    ) {
      matchCount++;
    }

    if (matchCount === currentLevel.words.length) {
      return;
    }

    // Return any wrongly placed words after matchCount back to pool
    const wrongWords = selectedWords.slice(matchCount);
    const validSelected = selectedWords.slice(0, matchCount);

    const neededWord = currentLevel.words[matchCount];
    const availablePool = [...poolWords, ...wrongWords];
    const targetPoolIndex = availablePool.findIndex(p => p.word === neededWord);

    if (targetPoolIndex === -1) return;

    const itemToPlace = availablePool[targetPoolIndex];
    const newPool = availablePool.filter((_, idx) => idx !== targetPoolIndex);

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const newCoins = coins - 10;
    setCoins(newCoins);
    await updateCoinsStorage(newCoins);

    const newSelected = [...validSelected, itemToPlace];
    setSelectedWords(newSelected);
    setPoolWords(newPool);

    if (newSelected.length === currentLevel.words.length) {
      const reconstructed = newSelected.map(w => w.word).join(' ');
      if (reconstructed === currentLevel.originalText) {
        setIsWon(true);
        playLevelWin();
        markProverbCompleted(currentLevel.id);
        setCompletedList(prev => [...prev, currentLevel.id]);
        setTimeout(() => setShowWinModal(true), 500);
      }
    }
  };

  const handleNextLevel = () => {
    setShowWinModal(false);
    if (levelIndex < PROVERB_LEVELS.length - 1) {
      setLevelIndex(prev => prev + 1);
    } else {
      showAlert('გილოცავთ!', 'თქვენ ამოხსენით ყველა ქართული ანდაზა!');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={isDarkThemeId(currentTheme) ? 'light' : 'dark'} />

      {/* Header */}
      <View style={[styles.header, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }}>
          <Text style={[styles.backButtonText, { color: activeColors.text }]}>←</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.levelBadge} onPress={() => setShowLevelSelect(true)}>
          <Text style={[styles.levelBadgeText, { color: activeColors.text }]}>
            ანდაზა {levelIndex + 1}/{PROVERB_LEVELS.length} ▾
          </Text>
        </TouchableOpacity>

        <View style={styles.coinBadge}>
          <Text style={styles.coinIcon}>💰</Text>
          <Text style={styles.coinText}>{coins}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Author / Source Badge */}
        <View style={styles.sourceCard}>
          <Text style={styles.sourceIcon}>📜</Text>
          <Text style={styles.sourceText}>{currentLevel.source}</Text>
        </View>

        {/* Hint Box */}
        <View style={[styles.hintBox, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
          <Text style={[styles.hintLabel, { color: activeColors.primary }]}>მინიშნება:</Text>
          <Text style={[styles.hintText, { color: activeColors.text }]}>{currentLevel.hint}</Text>
        </View>

        {/* Selected Words Area (Sentence Builder) */}
        <View style={[styles.builderArea, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
          <Text style={styles.builderPlaceholder}>
            {selectedWords.length === 0 ? 'დააჭირეთ ქვემოთ მოცემულ სიტყვებს სწორი თანმიმდევრობით:' : ''}
          </Text>
          <View style={styles.wordsWrap}>
            {selectedWords.map((item, idx) => (
              <TouchableOpacity
                key={`sel-${item.id}`}
                style={[styles.wordChip, { backgroundColor: activeColors.primary }]}
                onPress={() => handleDeselectWord(item)}
              >
                <Text style={styles.wordChipText}>{item.word}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Action Controls (Hint & Reset) */}
        <View style={styles.controlsRow}>
          <TouchableOpacity style={styles.hintBtn} onPress={handleUseHint}>
            <Text style={styles.hintBtnIcon}>💡</Text>
            <Text style={styles.hintBtnText}>მინიშნება (10 💰)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.resetBtn}
            onPress={() => initLevel(currentLevel)}
          >
            <Text style={styles.resetBtnText}>🔄 თავიდან</Text>
          </TouchableOpacity>
        </View>

        {isWon && (
          <TouchableOpacity
            style={[styles.modalActionBtn, { backgroundColor: activeColors.primary, maxWidth: 420, marginBottom: 16 }]}
            onPress={handleNextLevel}
          >
            <Text style={styles.modalActionBtnText}>შემდეგი ანდაზა ➔</Text>
          </TouchableOpacity>
        )}

        {/* Word Pool Area */}
        <Text style={[styles.poolTitle, { color: activeColors.text }]}>არეული სიტყვები:</Text>
        <View style={styles.poolWrap}>
          {poolWords.map(item => (
            <TouchableOpacity
              key={`pool-${item.id}`}
              style={[styles.poolChip, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}
              onPress={() => handleSelectWord(item)}
            >
              <Text style={[styles.poolChipText, { color: activeColors.text }]}>{item.word}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Win Modal */}
      <Modal visible={showWinModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.winCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={styles.winEmoji}>✨</Text>
            <Text style={[styles.winTitle, { color: activeColors.text }]}>გამოიცანით!</Text>
            <Text style={[styles.proverbQuote, { color: activeColors.primary }]}>
              „{currentLevel.originalText}“
            </Text>
            <Text style={styles.proverbAuthor}>— {currentLevel.source}</Text>

            <View style={[styles.rewardBadge, { backgroundColor: '#FFF9DB', borderColor: '#FAB005' }]}>
              <Text style={styles.rewardText}>ჯილდო: +10 💰</Text>
            </View>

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
              onPress={handleNextLevel}
            >
              <Text style={[styles.modalSecondaryBtnText, { color: activeColors.text }]}>შემდეგი ანდაზა ➔</Text>
            </TouchableOpacity>
          </View>
          <ConfettiCannon count={120} origin={{ x: -10, y: 0 }} autoStart fadeOut />
        </View>
      </Modal>

      {/* Level Selector Modal */}
      <Modal visible={showLevelSelect} transparent animationType="slide" onRequestClose={() => setShowLevelSelect(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.pickerCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: activeColors.text }]}>ანდაზების სია</Text>
              <TouchableOpacity onPress={() => setShowLevelSelect(false)}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: activeColors.text }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {PROVERB_LEVELS.map((lvl, idx) => {
                const isCurrent = idx === levelIndex;
                const isDone = completedList.includes(lvl.id);

                return (
                  <TouchableOpacity
                    key={lvl.id}
                    style={[
                      styles.pickerRow,
                      {
                        backgroundColor: isCurrent ? activeColors.background : 'transparent',
                        borderColor: isCurrent ? activeColors.primary : activeColors.cellBorder,
                      }
                    ]}
                    onPress={() => {
                      setLevelIndex(idx);
                      setShowLevelSelect(false);
                    }}
                  >
                    <Text style={{ fontSize: 18, fontWeight: '900', marginRight: 12, color: activeColors.primary }}>
                      #{idx + 1}
                    </Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.pickerRowTitle, { color: activeColors.text }]}>{lvl.source}</Text>
                      <Text style={styles.pickerRowDesc} numberOfLines={1}>{lvl.hint}</Text>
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
        onClose={() => {
          setShowShareModal(false);
          if (isWon) setShowWinModal(true);
        }}
        gameType="proverbs"
        title={`ქართული ანდაზა: ${currentLevel.source}`}
        statsText={`გამოიცნო: „${currentLevel.originalText}“`}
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
  levelBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  levelBadgeText: { fontSize: 15, fontWeight: '900' },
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
  content: {
    padding: 18,
    alignItems: 'center',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  sourceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F3F5',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 14,
  },
  sourceIcon: { fontSize: 14, marginRight: 6 },
  sourceText: { fontSize: 13, fontWeight: '800', color: '#495057' },
  hintBox: {
    width: '100%',
    maxWidth: 420,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 16,
  },
  hintLabel: { fontSize: 12, fontWeight: '900', textTransform: 'uppercase', marginBottom: 4 },
  hintText: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  builderArea: {
    width: '100%',
    maxWidth: 420,
    minHeight: 120,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    padding: 14,
    justifyContent: 'center',
    marginBottom: 16,
  },
  builderPlaceholder: {
    fontSize: 13,
    color: '#ADB5BD',
    textAlign: 'center',
  },
  wordsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  wordChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  wordChipText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
    width: '100%',
    maxWidth: 420,
    justifyContent: 'center',
  },
  hintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF4E6',
    borderWidth: 1.5,
    borderColor: '#FFD8A8',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
  },
  hintBtnIcon: { fontSize: 16, marginRight: 6 },
  hintBtnText: { fontSize: 13, fontWeight: '800', color: '#D9480F' },
  resetBtn: {
    backgroundColor: '#F1F3F5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
  },
  resetBtnText: { fontSize: 13, fontWeight: '700', color: '#495057' },
  poolTitle: {
    width: '100%',
    maxWidth: 420,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  poolWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 420,
  },
  poolChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  poolChipText: {
    fontSize: 16,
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
  winTitle: { fontSize: 24, fontWeight: '900', marginBottom: 10 },
  proverbQuote: { fontSize: 18, fontWeight: '900', textAlign: 'center', lineHeight: 26, marginBottom: 6 },
  proverbAuthor: { fontSize: 14, fontStyle: 'italic', color: '#868E96', marginBottom: 14 },
  rewardBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 18,
  },
  rewardText: { fontSize: 15, fontWeight: '800', color: '#E67700' },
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
  pickerCard: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '75%',
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 20,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  pickerTitle: { fontSize: 20, fontWeight: '900' },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  pickerRowTitle: { fontSize: 15, fontWeight: '800' },
  pickerRowDesc: { fontSize: 12, color: '#868E96', marginTop: 2 },
});
