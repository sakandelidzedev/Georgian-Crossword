import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, Easing, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppStore } from '../store/useAppStore';
import { Themes, isDarkThemeId } from '../theme';
import { getQuests, Quest, claimQuestReward, getSpins, addSpins } from '../utils/quests';
import { getCoins, setCoins as updateCoinsStorage, getMysteryChestStatus, claimMysteryChest } from '../utils/storage';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import { showAlert } from '../utils/alert';
import { showRewardedAd } from '../utils/rewardedHelper';

const PRIZES = [50, 10, 100, 5, 200, 20, 500, 0];
// Weighted probabilities (sum = 100): big prizes are rare!
const PRIZE_WEIGHTS = [8, 22, 3.8, 28, 1.7, 14, 0.5, 22];
const SEGMENT_ANGLE = 360 / PRIZES.length;

function pickWeightedPrizeIndex(): number {
  const total = PRIZE_WEIGHTS.reduce((sum, w) => sum + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < PRIZE_WEIGHTS.length; i++) {
    r -= PRIZE_WEIGHTS[i];
    if (r <= 0) return i;
  }
  return PRIZE_WEIGHTS.length - 1;
}

export default function WheelScreen() {
  const router = useRouter();
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;
  
  const [quests, setQuests] = useState<Quest[]>([]);
  const [spins, setSpins] = useState(0);
  const [coins, setCoins] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [wonPrize, setWonPrize] = useState<number | null>(null);
  const [chestStatus, setChestStatus] = useState<{ canClaim: boolean; remainingSeconds: number }>({ canClaim: true, remainingSeconds: 0 });

  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (chestStatus.remainingSeconds <= 0) return;
    const timer = setInterval(() => {
      setChestStatus(prev => {
        if (prev.remainingSeconds <= 1) {
          clearInterval(timer);
          return { canClaim: true, remainingSeconds: 0 };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [chestStatus.remainingSeconds]);

  const loadData = async () => {
    const q = await getQuests();
    setQuests(q);
    const s = await getSpins();
    setSpins(s);
    const c = await getCoins();
    setCoins(c);
    const ch = await getMysteryChestStatus();
    setChestStatus(ch);
  };

  const handleClaimChest = async () => {
    if (!chestStatus.canClaim) return;
    const res = await claimMysteryChest();
    if (res.spins > 0) {
      await addSpins(res.spins);
    }
    setShowConfetti(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    let msg = `🎉 თქვენ გახსენით საიდუმლო სკივრი!\nდაგერიცხათ +${res.coins} მონეტა 💰`;
    if (res.spins > 0) msg += ` და +${res.spins} ბილეთი 🎟️`;
    showAlert("საიდუმლო სკივრი", msg);
    await loadData();
  };

  const formatCountdown = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleClaim = async (questId: string) => {
    const success = await claimQuestReward(questId);
    if (success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      loadData();
    }
  };

  const spinWheel = async () => {
    if (spins <= 0) {
      showAlert("ყურადღება", "ბორბლის დასატრიალებლად შეასრულეთ მისიები!");
      return;
    }
    if (spinning) return;

    setSpinning(true);
    setShowConfetti(false);
    setWonPrize(null);
    await addSpins(-1);
    setSpins(s => s - 1);

    // Weighted random prize (big prizes have low probability)
    const prizeIndex = pickWeightedPrizeIndex();
    const prize = PRIZES[prizeIndex];
    
    // Calculate rotation
    // We want the chosen segment to land at the top (0 degrees).
    // Segment 0 is at 0 degrees, Segment 1 is at -SEGMENT_ANGLE, etc.
    const extraSpins = 5; // 5 full rotations
    const toAngle = (extraSpins * 360) + (360 - (prizeIndex * SEGMENT_ANGLE));

    Animated.timing(spinValue, {
      toValue: toAngle,
      duration: 4000,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(async () => {
      setSpinning(false);
      if (prize > 0) {
        setShowConfetti(true);
        setWonPrize(prize);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        const currentCoins = await getCoins();
        await updateCoinsStorage(currentCoins + prize);
        setCoins(currentCoins + prize);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showAlert("სამწუხაროდ", "ამჯერად ვერაფერი მოიგეთ. სცადეთ კიდევ!");
      }
      
      // Reset spin value keeping the same visual angle
      spinValue.setValue(toAngle % 360);
    });
  };

  const spinRotation = spinValue.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg']
  });

  const handleWatchAdForSpin = () => {
    showRewardedAd(async () => {
      await addSpins(1);
      setSpins(s => s + 1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showAlert('გილოცავთ!', 'დაგერიცხათ +1 ბორბლის ბილეთი 🎟️');
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={isDarkThemeId(currentTheme) ? "light" : "dark"} />
      <View style={[styles.header, { backgroundColor: activeColors.headerBackground }]}>
        <TouchableOpacity style={[styles.backButton, { borderColor: activeColors.cellBorder }]} onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }}>
          <Text style={[styles.backButtonText, { color: activeColors.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: activeColors.text }]}>მისიები და ჯილდოები</Text>
        <View style={{flexDirection: 'row', gap: 10}}>
          <View style={[styles.spinBadge, { borderColor: '#FAB005', backgroundColor: '#FFF9DB' }]}>
            <Text style={styles.spinIcon}>💰</Text>
            <Text style={[styles.spinText, { color: '#E67700' }]}>{coins}</Text>
          </View>
          <View style={styles.spinBadge}>
            <Text style={styles.spinIcon}>🎟️</Text>
            <Text style={styles.spinText}>{spins}</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        
        <View style={styles.wheelSection}>
          <Text style={[styles.sectionTitle, { color: activeColors.text, textAlign: 'center' }]}>იღბლიანი ბორბალი</Text>
          
          <View style={[styles.wheelWrapper, { borderColor: activeColors.primary }]}>
            <View style={styles.pointer} />
            <Animated.View style={[styles.wheel, { transform: [{ rotate: spinRotation }] }]}>
              {/* Background Wedges */}
              {PRIZES.map((_, i) => {
                const angle = i * SEGMENT_ANGLE;
                const isEven = i % 2 === 0;
                return (
                  <View 
                    key={`wedge-${i}`}
                    style={[
                      styles.wedge,
                      { 
                        borderTopColor: isEven ? '#FFD8A8' : '#FFF4E6',
                        transform: [{ translateY: 62.5 }, { rotate: `${angle}deg` }, { translateY: -62.5 }] 
                      }
                    ]}
                  />
                );
              })}

              {/* Text Segments */}
              {PRIZES.map((prize, i) => {
                const angle = i * SEGMENT_ANGLE;
                return (
                  <View 
                    key={i} 
                    style={[styles.segment, { transform: [{ translateY: 62.5 }, { rotate: `${angle}deg` }, { translateY: -62.5 }] }]}
                  >
                    <Text style={[styles.prizeText, { color: prize > 100 ? '#D9480F' : '#495057' }]}>
                      {prize > 0 ? prize : '0'}
                    </Text>
                    <Text style={{fontSize: 16}}>{prize > 0 ? '💰' : '😢'}</Text>
                  </View>
                );
              })}
              
              {/* Center Hub */}
              <View style={styles.hub} />
            </Animated.View>
          </View>

          <TouchableOpacity 
            style={[styles.spinButton, (spinning || spins <= 0) && styles.spinButtonDisabled, { backgroundColor: activeColors.primary }]}
            onPress={spinWheel}
            disabled={spinning || spins <= 0}
          >
            <Text style={styles.spinButtonText}>დატრიალება ({spins} 🎟️)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.adSpinButton}
            onPress={handleWatchAdForSpin}
            disabled={spinning}
            activeOpacity={0.8}
          >
            <Text style={styles.adSpinButtonText}>🎬 რეკლამის ყურება (+1 🎟️)</Text>
          </TouchableOpacity>

          {wonPrize !== null && wonPrize > 0 && (
            <Text style={styles.wonText}>თქვენ მოიგეთ {wonPrize} მონეტა!</Text>
          )}
        </View>

        {/* MYSTERY CHEST */}
        <View style={[styles.chestCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
          <View style={styles.chestLeft}>
            <Text style={{ fontSize: 32 }}>🎁</Text>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={[styles.chestTitle, { color: activeColors.text }]}>საიდუმლო სკივრი</Text>
              <Text style={styles.chestDesc}>
                {chestStatus.canClaim ? 'მზადაა! გახსენი და მიიღე საჩუქარი' : `შემდეგი საჩუქარი: ⏱️ ${formatCountdown(chestStatus.remainingSeconds)}`}
              </Text>
            </View>
          </View>
          <TouchableOpacity 
            style={[styles.chestBtn, { backgroundColor: chestStatus.canClaim ? '#40C057' : '#CED4DA' }]}
            onPress={handleClaimChest}
            disabled={!chestStatus.canClaim}
          >
            <Text style={styles.chestBtnText}>{chestStatus.canClaim ? 'გახსნა 🎉' : 'მალე'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.questsSection}>
          <Text style={[styles.sectionTitle, { color: activeColors.text }]}>დღიური მისიები</Text>
          
          {quests.map(q => (
            <View key={q.id} style={[styles.questCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
              <View style={styles.questInfo}>
                <Text style={[styles.questTitle, { color: activeColors.text }, q.completed && styles.questCompleted]}>
                  {q.title}
                </Text>
                <Text style={styles.questProgress}>
                  პროგრესი: {q.progress}/{q.target}
                </Text>
              </View>
              
              {q.claimed ? (
                <View style={styles.claimedBadge}>
                  <Text style={styles.claimedText}>აღებულია</Text>
                </View>
              ) : q.completed ? (
                <TouchableOpacity style={[styles.claimButton, { backgroundColor: '#40C057' }]} onPress={() => handleClaim(q.id)}>
                  <Text style={styles.claimButtonText}>აღება (+{q.rewardSpins} 🎟️)</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingText}>+{q.rewardSpins} 🎟️</Text>
                </View>
              )}
            </View>
          ))}
        </View>

      </ScrollView>

      {showConfetti && (
        <ConfettiCannon count={200} origin={{ x: -10, y: 0 }} autoStart={true} fadeOut={true} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  backButton: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#F1F3F5', borderWidth: 1,
    justifyContent: 'center', alignItems: 'center',
  },
  backButtonText: { fontSize: 18, fontWeight: 'bold' },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  spinBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFF4E6', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1, borderColor: '#FFD8A8',
  },
  spinIcon: { fontSize: 14, marginRight: 4 },
  spinText: { fontSize: 14, fontWeight: 'bold', color: '#D9480F' },
  content: { padding: 20, width: '100%', maxWidth: 640, alignSelf: 'center' },
  sectionTitle: { fontSize: 20, fontWeight: '900', marginBottom: 15 },
  
  wheelSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  wheelWrapper: {
    width: 266, height: 266,
    borderRadius: 133,
    borderWidth: 8,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 20,
    marginTop: 20,
  },
  pointer: {
    position: 'absolute',
    top: -15,
    zIndex: 10,
    width: 0, height: 0,
    borderLeftWidth: 15, borderRightWidth: 15, borderTopWidth: 25,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FA5252',
  },
  wheel: {
    width: 250, height: 250,
    borderRadius: 125,
    backgroundColor: '#FFF4E6',
    overflow: 'hidden',
    position: 'relative',
  },
  segment: {
    position: 'absolute',
    top: 0, left: 125 - 52,
    width: 104, height: 125,
    alignItems: 'center',
    zIndex: 10,
  },
  wedge: {
    position: 'absolute',
    top: 0, left: 125 - 52,
    width: 0, height: 0,
    borderLeftWidth: 52,
    borderRightWidth: 52,
    borderTopWidth: 125,
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  hub: {
    position: 'absolute',
    top: 105, left: 105,
    width: 40, height: 40,
    borderRadius: 20,
    backgroundColor: '#FAB005',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    zIndex: 20,
  },
  prizeText: {
    marginTop: 15,
    fontSize: 20,
    fontWeight: '900',
  },
  spinButton: {
    paddingHorizontal: 40, paddingVertical: 15,
    borderRadius: 25,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 5, elevation: 5,
  },
  spinButtonDisabled: {
    opacity: 0.5,
  },
  spinButtonText: {
    color: 'white', fontSize: 18, fontWeight: 'bold',
  },
  wonText: {
    marginTop: 15, fontSize: 18, fontWeight: 'bold', color: '#40C057'
  },
  chestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 30,
  },
  chestLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  chestTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  chestDesc: {
    fontSize: 12,
    color: '#868E96',
    marginTop: 2,
  },
  chestBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  chestBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  
  questsSection: {},
  questCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 15, borderRadius: 12, borderWidth: 1, marginBottom: 10,
  },
  questInfo: { flex: 1 },
  questTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 5 },
  questCompleted: { textDecorationLine: 'line-through', opacity: 0.5 },
  questProgress: { fontSize: 13, color: '#868E96' },
  claimButton: {
    paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8,
  },
  claimButtonText: { color: 'white', fontWeight: 'bold', fontSize: 13 },
  claimedBadge: {
    paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8, backgroundColor: '#F1F3F5',
  },
  adSpinButton: {
    marginTop: 10,
    backgroundColor: '#FFF4E6',
    borderWidth: 1.5,
    borderColor: '#FF922B',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 20,
  },
  adSpinButtonText: {
    color: '#D9480F',
    fontSize: 14,
    fontWeight: '800',
  },
  claimedText: { color: '#ADB5BD', fontWeight: 'bold', fontSize: 13 },
  pendingBadge: {
    paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8, backgroundColor: '#FFF4E6', borderWidth: 1, borderColor: '#FFD8A8'
  },
  pendingText: { color: '#D9480F', fontWeight: 'bold', fontSize: 13 },
});
