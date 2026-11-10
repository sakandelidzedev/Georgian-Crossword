import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import { getWordOfTheDay, WordOfTheDayItem } from '../data/wordOfTheDay';
import { isWordOfTheDayClaimed, claimWordOfTheDayBonus } from '../utils/storage';
import { Themes } from '../theme';
import { useAppStore } from '../store/useAppStore';

interface WordOfTheDayModalProps {
  visible: boolean;
  onClose: () => void;
  onCoinsUpdated: (newCoins: number) => void;
}

export default function WordOfTheDayModal({ visible, onClose, onCoinsUpdated }: WordOfTheDayModalProps) {
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;
  const [wordItem, setWordItem] = useState<WordOfTheDayItem | null>(null);
  const [isClaimed, setIsClaimed] = useState<boolean>(false);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (visible) {
      const item = getWordOfTheDay(todayStr);
      setWordItem(item);
      isWordOfTheDayClaimed(todayStr).then(claimed => {
        setIsClaimed(claimed);
      });
      setShowConfetti(false);
    }
  }, [visible, todayStr]);

  const handleClaim = async () => {
    if (isClaimed) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const reward = await claimWordOfTheDayBonus(todayStr);
    setIsClaimed(true);
    setShowConfetti(true);
    onCoinsUpdated(reward);
  };

  if (!wordItem) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
          
          <View style={styles.header}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>📖 დღის სიტყვა</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={[styles.closeBtnText, { color: activeColors.text }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[styles.wordTitle, { color: activeColors.primary }]}>{wordItem.word}</Text>
            
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{wordItem.category}</Text>
            </View>

            <View style={[styles.section, { borderColor: activeColors.cellBorder }]}>
              <Text style={[styles.sectionLabel, { color: activeColors.text }]}>განმარტება:</Text>
              <Text style={[styles.meaningText, { color: activeColors.text }]}>{wordItem.meaning}</Text>
            </View>

            <View style={[styles.section, { borderColor: activeColors.cellBorder }]}>
              <Text style={[styles.sectionLabel, { color: activeColors.text }]}>მაგალითი:</Text>
              <Text style={[styles.exampleText, { color: '#666' }]}>„{wordItem.example}“</Text>
            </View>
          </ScrollView>

          <TouchableOpacity
            style={[
              styles.claimBtn,
              isClaimed ? styles.claimedBtn : { backgroundColor: activeColors.primary }
            ]}
            onPress={handleClaim}
            disabled={isClaimed}
          >
            <Text style={styles.claimBtnText}>
              {isClaimed ? '✓ ბონუსი აღებულია' : 'საჩუქრის აღება (+5 💰)'}
            </Text>
          </TouchableOpacity>

        </View>

        {showConfetti && (
          <ConfettiCannon count={100} origin={{ x: -10, y: 0 }} autoStart fadeOut />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '80%',
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  badge: {
    backgroundColor: '#FFF4E6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFD8A8',
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#D9480F',
  },
  closeBtn: {
    padding: 6,
  },
  closeBtnText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  wordTitle: {
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 6,
  },
  categoryBadge: {
    alignSelf: 'center',
    backgroundColor: '#E7F5FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 16,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1C7ED6',
  },
  section: {
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 4,
  },
  meaningText: {
    fontSize: 15,
    lineHeight: 22,
  },
  exampleText: {
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 21,
  },
  claimBtn: {
    marginTop: 15,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  claimedBtn: {
    backgroundColor: '#868E96',
  },
  claimBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
