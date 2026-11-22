import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import { COLLECTIBLE_CARDS, CollectibleCard, CardCategory, RARITY_INFO } from '../data/collectibles';
import { useAppStore } from '../store/useAppStore';
import { Themes, isDarkThemeId } from '../theme';
import { playClick, playCorrectWord, playLevelWin } from '../utils/audio';
import { getCoins, setCoins as updateCoinsStorage, getUnlockedCards, unlockCard } from '../utils/storage';
import { showAlert } from '../utils/alert';

const CHEST_PRICE = 100;

export default function AlbumScreen() {
  const router = useRouter();
  const { currentTheme } = useAppStore();
  const theme = Themes[currentTheme].colors;
  const isDark = isDarkThemeId(currentTheme);
  const { width } = useWindowDimensions();

  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [coins, setCoins] = useState<number>(0);
  const [activeCategory, setActiveCategory] = useState<CardCategory | 'all'>('all');

  // Inspection Modal
  const [selectedCard, setSelectedCard] = useState<CollectibleCard | null>(null);

  // Mystery Chest Reveal Modal
  const [revealedCard, setRevealedCard] = useState<CollectibleCard | null>(null);
  const [isNewUnlock, setIsNewUnlock] = useState(false);
  const [showChestModal, setShowChestModal] = useState(false);

  // Load data
  const loadData = useCallback(async () => {
    const ids = await getUnlockedCards();
    const c = await getCoins();
    setUnlockedIds(ids);
    setCoins(c);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const unlockedSet = useMemo(() => new Set(unlockedIds), [unlockedIds]);

  // Filter cards by category
  const filteredCards = useMemo(() => {
    if (activeCategory === 'all') return COLLECTIBLE_CARDS;
    return COLLECTIBLE_CARDS.filter((c) => c.category === activeCategory);
  }, [activeCategory]);

  // Open Mystery Chest
  const handleOpenChest = async () => {
    playClick();
    const lockedCards = COLLECTIBLE_CARDS.filter((c) => !unlockedSet.has(c.id));
    if (lockedCards.length === 0) {
      showAlert('კოლექცია სრულია! 🎉', 'ყველა 24 ბარათი უკვე შეგროვებული გაქვთ!');
      return;
    }
    if (coins < CHEST_PRICE) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      showAlert('არასაკმარისი მონეტები', `სკივრის გასახსნელად საჭიროა ${CHEST_PRICE} 💰.\nთქვენ გაქვთ: ${coins} 💰.`);
      return;
    }

    // Deduct coins
    const newCoins = coins - CHEST_PRICE;
    setCoins(newCoins);
    await updateCoinsStorage(newCoins);

    // Pick a card weighted toward locked cards
    let chosen: CollectibleCard;

    if (lockedCards.length > 0 && Math.random() < 0.75) {
      // 75% chance to guarantee a new locked card!
      chosen = lockedCards[Math.floor(Math.random() * lockedCards.length)];
    } else {
      chosen = COLLECTIBLE_CARDS[Math.floor(Math.random() * COLLECTIBLE_CARDS.length)];
    }

    const wasNew = await unlockCard(chosen.id);
    setIsNewUnlock(wasNew);
    setRevealedCard(chosen);
    setShowChestModal(true);

    if (wasNew) {
      playLevelWin();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setUnlockedIds((prev) => [...prev, chosen.id]);
    } else {
      // Duplicate compensation: +35 coins cashback
      playCorrectWord();
      const refunded = newCoins + 35;
      setCoins(refunded);
      await updateCoinsStorage(refunded);
    }
  };

  const categories: { id: CardCategory | 'all'; label: string; icon: string }[] = [
    { id: 'all', label: 'ყველა', icon: '🎴' },
    { id: 'monuments', label: 'ძეგლები', icon: '🏰' },
    { id: 'culture', label: 'კულტურა', icon: '🏺' },
    { id: 'nature', label: 'ბუნება', icon: '🐾' },
    { id: 'heroes', label: 'მოღვაწეები', icon: '👑' },
  ];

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

        <View style={styles.headerCenter}>
          <Text style={[styles.title, { color: theme.text }]}>საქართველოს საგანძური</Text>
          <Text style={styles.subtitle}>
            შეგროვებული: {unlockedIds.length} / {COLLECTIBLE_CARDS.length} ბარათი
          </Text>
        </View>

        <View style={styles.coinBadge}>
          <Text style={styles.coinIcon}>💰</Text>
          <Text style={styles.coinText}>{coins}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* MYSTERY CHEST BANNER */}
        <View style={[styles.chestCard, { backgroundColor: activeCategory === 'all' ? (isDark ? '#2B1D0C' : '#FFF9DB') : theme.headerBackground, borderColor: '#F59F00' }]}>
          <View style={styles.chestLeft}>
            <Text style={styles.chestIcon}>🎁</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.chestTitle, { color: theme.text }]}>საიდუმლო სკივრი</Text>
              <Text style={styles.chestDesc}>აღმოაჩინე ახალი კოლექციური ბარათი საინტერესო ფაქტით!</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.chestBtn} onPress={handleOpenChest} activeOpacity={0.8}>
            <Text style={styles.chestBtnText}>გახსნა ({CHEST_PRICE} 💰)</Text>
          </TouchableOpacity>
        </View>

        {/* CATEGORY TABS */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryTabs}>
          {categories.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.tabChip,
                  {
                    backgroundColor: isActive ? theme.primary : theme.headerBackground,
                    borderColor: isActive ? theme.primary : theme.cellBorder,
                  },
                ]}
                onPress={() => {
                  playClick();
                  setActiveCategory(cat.id);
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.tabIcon}>{cat.icon}</Text>
                <Text style={[styles.tabLabel, { color: isActive ? '#FFF' : theme.text }]}>{cat.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* CARDS GRID */}
        <View style={styles.cardsGrid}>
          {filteredCards.map((card) => {
            const isUnlocked = unlockedSet.has(card.id);
            const rarity = RARITY_INFO[card.rarity];

            return (
              <TouchableOpacity
                key={card.id}
                style={[
                  styles.cardItem,
                  {
                    backgroundColor: isUnlocked ? theme.headerBackground : isDark ? '#1E2024' : '#E9ECEF',
                    borderColor: isUnlocked ? rarity.borderColor : theme.cellBorder,
                    opacity: isUnlocked ? 1 : 0.65,
                  },
                ]}
                disabled={!isUnlocked}
                activeOpacity={0.75}
                onPress={() => {
                  playClick();
                  setSelectedCard(card);
                }}
              >
                {isUnlocked ? (
                  <>
                    <View style={[styles.cardRarityBadge, { backgroundColor: rarity.bgColor }]}>
                      <Text style={[styles.cardRarityText, { color: rarity.color }]}>{rarity.name}</Text>
                    </View>
                    <Text style={styles.cardBigIcon}>{card.icon}</Text>
                    <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={1}>{card.title}</Text>
                    <Text style={styles.cardEra} numberOfLines={1}>{card.era}</Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.lockedQuestion}>🔒</Text>
                    <Text style={styles.lockedTitle}>დაბლოკილია</Text>
                    <Text style={styles.lockedHint}>{card.categoryName}</Text>
                  </>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* INSPECT CARD MODAL */}
      <Modal visible={Boolean(selectedCard)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          {selectedCard && (
            <View style={[styles.inspectCard, { backgroundColor: theme.headerBackground }]}>
              <View style={[styles.inspectRarityBadge, { backgroundColor: RARITY_INFO[selectedCard.rarity].bgColor }]}>
                <Text style={[styles.inspectRarityText, { color: RARITY_INFO[selectedCard.rarity].color }]}>
                  {RARITY_INFO[selectedCard.rarity].name.toUpperCase()}
                </Text>
              </View>

              <Text style={styles.inspectIcon}>{selectedCard.icon}</Text>
              <Text style={[styles.inspectTitle, { color: theme.text }]}>{selectedCard.title}</Text>

              <View style={styles.metaRow}>
                <Text style={styles.metaBadge}>📅 {selectedCard.era}</Text>
                <Text style={styles.metaBadge}>📍 {selectedCard.location}</Text>
              </View>

              <View style={[styles.factContainer, { backgroundColor: isDark ? '#23272F' : '#F8F9FA' }]}>
                <Text style={[styles.factText, { color: theme.text }]}>{selectedCard.fact}</Text>
              </View>

              <TouchableOpacity
                style={[styles.closeModalBtn, { backgroundColor: theme.primary }]}
                onPress={() => setSelectedCard(null)}
              >
                <Text style={styles.closeModalBtnText}>დახურვა</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      {/* CHEST REVEAL MODAL */}
      <Modal visible={showChestModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          {isNewUnlock && <ConfettiCannon count={120} origin={{ x: width / 2, y: -20 }} />}
          {revealedCard && (
            <View style={[styles.revealCard, { backgroundColor: theme.headerBackground }]}>
              <Text style={styles.revealSparkle}>{isNewUnlock ? '✨ ახალი ბარათი! ✨' : '🔄 დუბლიკატი ბარათი'}</Text>
              <Text style={styles.revealIcon}>{revealedCard.icon}</Text>
              <Text style={[styles.revealTitle, { color: theme.text }]}>{revealedCard.title}</Text>

              <View style={[styles.inspectRarityBadge, { backgroundColor: RARITY_INFO[revealedCard.rarity].bgColor, alignSelf: 'center', marginVertical: 8 }]}>
                <Text style={[styles.inspectRarityText, { color: RARITY_INFO[revealedCard.rarity].color }]}>
                  {RARITY_INFO[revealedCard.rarity].name}
                </Text>
              </View>

              <Text style={[styles.revealFact, { color: theme.text }]}>{revealedCard.fact}</Text>

              {!isNewUnlock && (
                <View style={styles.duplicateRefundBox}>
                  <Text style={styles.duplicateRefundText}>💰 ქეშბექი: +35 მონეტა დაბრუნდა!</Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.revealBtn, { backgroundColor: theme.primary }]}
                onPress={() => setShowChestModal(false)}
              >
                <Text style={styles.revealBtnText}>კოლექციაში დამატება ✓</Text>
              </TouchableOpacity>
            </View>
          )}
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
  headerCenter: {
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    color: '#868E96',
    fontWeight: '600',
    marginTop: 1,
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9DB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FCC419',
    gap: 4,
  },
  coinIcon: {
    fontSize: 14,
  },
  coinText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#E67700',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  chestCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 16,
    marginBottom: 16,
  },
  chestLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  chestIcon: {
    fontSize: 38,
  },
  chestTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  chestDesc: {
    fontSize: 12,
    color: '#868E96',
    fontWeight: '600',
    marginTop: 2,
    lineHeight: 16,
  },
  chestBtn: {
    backgroundColor: '#F59F00',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  chestBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
  categoryTabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  tabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  tabIcon: {
    fontSize: 15,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  cardItem: {
    width: '48%',
    borderRadius: 18,
    borderWidth: 2,
    padding: 14,
    alignItems: 'center',
    minHeight: 155,
    justifyContent: 'center',
  },
  cardRarityBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  cardRarityText: {
    fontSize: 9,
    fontWeight: '800',
  },
  cardBigIcon: {
    fontSize: 42,
    marginVertical: 6,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  cardEra: {
    fontSize: 11,
    color: '#868E96',
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  lockedQuestion: {
    fontSize: 36,
    marginBottom: 6,
  },
  lockedTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#868E96',
  },
  lockedHint: {
    fontSize: 11,
    color: '#ADB5BD',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  inspectCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    elevation: 10,
  },
  inspectRarityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  inspectRarityText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  inspectIcon: {
    fontSize: 56,
    marginVertical: 8,
  },
  inspectTitle: {
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  metaBadge: {
    fontSize: 12,
    color: '#868E96',
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.04)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  factContainer: {
    borderRadius: 16,
    padding: 14,
    marginVertical: 12,
    width: '100%',
  },
  factText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  closeModalBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  closeModalBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
  revealCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    elevation: 12,
  },
  revealSparkle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#F59F00',
    marginBottom: 8,
  },
  revealIcon: {
    fontSize: 64,
    marginVertical: 10,
  },
  revealTitle: {
    fontSize: 24,
    fontWeight: '900',
  },
  revealFact: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginVertical: 10,
    opacity: 0.85,
  },
  duplicateRefundBox: {
    backgroundColor: '#EBFBEE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginVertical: 6,
  },
  duplicateRefundText: {
    color: '#2B8A3E',
    fontSize: 12,
    fontWeight: '700',
  },
  revealBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  revealBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
