import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Share, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Themes } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { showAlert } from '../utils/alert';

interface ShareCardModalProps {
  visible: boolean;
  onClose: () => void;
  gameType: 'crossword' | 'wordle' | 'anagram' | 'wordsearch' | 'proverbs';
  title: string;
  statsText: string;
}

export default function ShareCardModal({
  visible,
  onClose,
  gameType,
  title,
  statsText,
}: ShareCardModalProps) {
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const shareMessage = `🧠 ქართული კროსვორდი\n\n🏆 ${title}\n📊 ${statsText}\n\nითამაშე შენც და გამოსცადე შენი გონება! 🇬🇪✨\nhttps://github.com/sakandelidzedev/Georgian-Crossword`;

    try {
      if (Platform.OS === 'web') {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(shareMessage);
          showAlert('დაკოპირდა', 'შედეგი წარმატებით დაკოპირდა ბუფერში! შეგიძლიათ გაუგზავნოთ მეგობრებს 📋');
        } else {
          showAlert('გაზიარება', shareMessage);
        }
      } else {
        await Share.share({
          message: shareMessage,
          title: 'ქართული კროსვორდი',
        });
      }
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
          
          <View style={styles.badgeWrapper}>
            <Text style={styles.trophy}>🏆</Text>
          </View>

          <Text style={[styles.title, { color: activeColors.text }]}>{title}</Text>
          
          <View style={[styles.statsBox, { backgroundColor: activeColors.background, borderColor: activeColors.cellBorder }]}>
            <Text style={[styles.statsText, { color: activeColors.text }]}>{statsText}</Text>
          </View>

          <Text style={styles.subtext}>
            გაუზიარე მეგობრებს და ნახე, შეძლებენ თუ არა შენი რეკორდის გაუმჯობესებას! 🔥
          </Text>

          <TouchableOpacity style={[styles.shareBtn, { backgroundColor: activeColors.primary }]} onPress={handleShare}>
            <Text style={styles.shareBtnText}>📤 გაზიარება</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>დახურვა</Text>
          </TouchableOpacity>

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 24,
    alignItems: 'center',
    opacity: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  badgeWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF9DB',
    borderWidth: 2,
    borderColor: '#FAB005',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  trophy: {
    fontSize: 32,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 12,
  },
  statsBox: {
    width: '100%',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 14,
  },
  statsText: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtext: {
    fontSize: 13,
    color: '#868E96',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  shareBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 10,
  },
  shareBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  closeBtnText: {
    color: '#ADB5BD',
    fontSize: 14,
    fontWeight: '700',
  },
});
