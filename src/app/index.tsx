import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { crosswordCategories, getDailyLevel } from '../data/crosswords';
import { StatusBar } from 'expo-status-bar';
import { getUnlockedLevels, getLevelStars, getCoins, setCoins as updateCoinsStorage, setUnlockedLevelsStorage, checkAndUpdateDailyStreak, getStreakData, getWordleState } from '../utils/storage';
import { addSpins } from '../utils/quests';
import Onboarding from '../components/Onboarding';
import { useAppStore, loadSettings } from '../store/useAppStore';
import AdBanner from '../components/AdBanner';
import { bannerAdUnitId, rewarded, loadAds, RewardedAdEventType, AdEventType } from '../utils/ads';
import * as Haptics from 'expo-haptics';
import * as StoreReview from 'expo-store-review';
import { Themes } from '../theme';

import { getCurrentLeague } from '../utils/ranks';
import DailyArchiveModal from '../components/DailyArchiveModal';
import { showAlert } from '../utils/alert';
import WordOfTheDayModal from '../components/WordOfTheDayModal';
import { getWordOfTheDay } from '../data/wordOfTheDay';

interface LevelButtonProps {
  levelId: string;
  levelNumber: number;
  isUnlocked: boolean;
  stars: number;
  activeColors: any;
  onPress: (levelId: string) => void;
}

const LevelButton = React.memo(({
  levelId,
  levelNumber,
  isUnlocked,
  stars,
  activeColors,
  onPress,
}: LevelButtonProps) => {
  return (
    <TouchableOpacity
      style={[
        styles.levelNode,
        isUnlocked ? styles.unlockedNode : styles.lockedNode,
        { backgroundColor: isUnlocked ? activeColors.cellBackground : activeColors.headerBackground },
        { borderColor: activeColors.cellBorder }
      ]}
      activeOpacity={isUnlocked ? 0.7 : 1}
      onPress={() => {
        if (isUnlocked) onPress(levelId);
      }}
    >
      {isUnlocked ? (
        <>
          <Text style={[styles.levelNumber, { color: activeColors.text }]}>{levelNumber}</Text>
          <View style={styles.starsContainer}>
            <Text style={[styles.star, { color: stars >= 1 ? '#D4AF37' : activeColors.cellBorder }]}>★</Text>
            <Text style={[styles.star, { color: stars >= 2 ? '#D4AF37' : activeColors.cellBorder }]}>★</Text>
            <Text style={[styles.star, { color: stars >= 3 ? '#D4AF37' : activeColors.cellBorder }]}>★</Text>
          </View>
        </>
      ) : (
        <Text style={styles.lockedIcon}>🔒</Text>
      )}
    </TouchableOpacity>
  );
});

export default function LevelSelection() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;
  const [unlockedLevels, setUnlockedLevels] = useState<string[]>(['easy-1']);
  const [levelStars, setLevelStars] = useState<Record<string, number>>({});
  const [coins, setCoins] = useState<number>(0);
  const [streak, setStreak] = useState<number>(1);
  const [wordleCompleted, setWordleCompleted] = useState<boolean>(false);
  const [showArchiveModal, setShowArchiveModal] = useState<boolean>(false);
  const [showWotdModal, setShowWotdModal] = useState<boolean>(false);
  const todayWotd = React.useMemo(() => getWordOfTheDay(), []);
  const dailyLevel = React.useMemo(() => getDailyLevel(), []);
  const unlockedSet = React.useMemo(() => new Set(unlockedLevels), [unlockedLevels]);

  const handleSelectLevel = useCallback((levelId: string) => {
    router.push(`/game/${levelId}`);
  }, [router]);

  const totalStars = React.useMemo(() => {
    return Object.values(levelStars).reduce((sum, val) => sum + val, 0);
  }, [levelStars]);

  const userLeague = React.useMemo(() => {
    return getCurrentLeague(totalStars);
  }, [totalStars]);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        await loadSettings();
        const unlocked = await getUnlockedLevels();
        const stars = await getLevelStars();
        const currentCoins = await getCoins();
        
        let unlockedChanged = false;
        crosswordCategories.forEach(cat => {
          if (cat.levels.length > 0) {
            const firstId = cat.levels[0].id;
            if (!unlocked.includes(firstId)) {
              unlocked.push(firstId);
              unlockedChanged = true;
            }
          }
        });
        
        if (unlockedChanged) {
          await setUnlockedLevelsStorage(unlocked);
        }

        setUnlockedLevels(unlocked);
        setLevelStars(stars);
        setCoins(currentCoins);

        // Daily Login & Streak Reward logic
        const streakRes = await checkAndUpdateDailyStreak();
        setStreak(streakRes.streak);
        
        if (streakRes.isNewDay) {
          const newCoins = currentCoins + streakRes.rewardCoins;
          await updateCoinsStorage(newCoins);
          setCoins(newCoins);
          if (streakRes.rewardSpins > 0) {
            await addSpins(streakRes.rewardSpins);
          }
          
          let bonusMsg = streakRes.freezeUsed 
            ? `🛡️ სერიის დამცავმა გადაარჩინა შენი ${streakRes.streak}-დღიანი სერია!\nდაგერიცხათ +${streakRes.rewardCoins} მონეტა 🎁`
            : `🔥 ${streakRes.streak}-დღიანი სერია!\nთქვენ დაგერიცხათ +${streakRes.rewardCoins} მონეტა 🎁`;

          if (streakRes.rewardSpins > 0) {
            bonusMsg += ` და +${streakRes.rewardSpins} ბილეთი 🎟️`;
          }
          showAlert("ყოველდღიური საჩუქარი", bonusMsg);
        }

        // Wordle status
        const d = new Date();
        const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const wState = await getWordleState(todayStr);
        setWordleCompleted(Boolean(wState && wState.isOver));

        // Store Review Logic
        const completedCount = Object.keys(stars).length;
        if (completedCount === 5 || completedCount === 20 || completedCount === 50) {
          if (await StoreReview.hasAction()) {
            setTimeout(() => {
              StoreReview.requestReview();
            }, 1000);
          }
        }
      };
      loadData();
      
      // Load ads on focus
      loadAds();
    }, [])
  );

  const watchAdForCoins = () => {
    if (rewarded && rewarded.loaded) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      let unsubscribeEarned: (() => void) | null = null;
      let unsubscribeClosed: (() => void) | null = null;

      const cleanup = () => {
        if (typeof unsubscribeEarned === 'function') {
          unsubscribeEarned();
          unsubscribeEarned = null;
        }
        if (typeof unsubscribeClosed === 'function') {
          unsubscribeClosed();
          unsubscribeClosed = null;
        }
      };

      const earnedEventType = (RewardedAdEventType && RewardedAdEventType.EARNED_REWARD) || 'rewarded_earned_reward';
      const closedEventType = (AdEventType && AdEventType.CLOSED) || 'closed';

      unsubscribeEarned = rewarded?.addAdEventListener(earnedEventType as any, async () => {
        try {
          const currentCoins = await getCoins();
          const newCoins = currentCoins + 50;
          setCoins(newCoins);
          await updateCoinsStorage(newCoins);
          showAlert("გილოცავთ!", "თქვენ დაგერიცხათ 50 მონეტა 🎉");
        } catch (e) {
          console.error("Error updating coins from ad:", e);
        }
      }) || null;

      unsubscribeClosed = rewarded?.addAdEventListener(closedEventType as any, () => {
        try {
          rewarded?.load();
        } catch (e) {}
        cleanup();
      }) || null;
      
      try {
        rewarded?.show();
      } catch (error) {
        console.error("Error showing rewarded ad:", error);
        showAlert("შეცდომა", "შეცდომა რეკლამის გაშვებისას. სცადეთ მოგვიანებით.");
        cleanup();
      }
    } else {
      showAlert("ყურადღება", "რეკლამა ჯერ არ ჩატვირთულა. ვცდილობთ თავიდან ჩატვირთვას...");
      try {
        rewarded?.load();
      } catch (e) {}
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={currentTheme === 'dark' ? "light" : "dark"} />
      <View style={[styles.header, { backgroundColor: activeColors.headerBackground }]}>
        <View style={styles.headerTop}>
          <View style={styles.topLeft}>
            <TouchableOpacity style={[styles.settingsBtn, { borderColor: activeColors.cellBorder }]} onPress={() => router.push('/settings')}>
              <Text style={styles.settingsIcon}>⚙️</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.settingsBtn, { borderColor: activeColors.cellBorder }]} onPress={() => router.push('/stats')}>
              <Text style={styles.settingsIcon}>📊</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.settingsBtn, { borderColor: activeColors.cellBorder }]} onPress={() => router.push('/wheel')}>
              <Text style={styles.settingsIcon}>🎡</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.settingsBtn, { borderColor: activeColors.cellBorder }]} onPress={() => router.push('/shop')}>
              <Text style={styles.settingsIcon}>🎨</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.topRight}>
            <TouchableOpacity 
              style={styles.streakBadge} 
              activeOpacity={0.7}
              onPress={() => showAlert("დღიური სერია", `🔥 თქვენი სერია: ${streak} დღე!\nშედით ყოველდღე და მიიღეთ მზარდი საჩუქრები და ბილეთები 🎟️`)}
            >
              <Text style={styles.streakIcon}>🔥</Text>
              <Text style={styles.streakText}>{streak}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rewardBtn} onPress={watchAdForCoins} activeOpacity={0.7}>
              <Text style={styles.rewardIcon}>🎁 +50</Text>
            </TouchableOpacity>
            <View style={styles.coinBadge}>
              <Text style={styles.coinIcon}>💰</Text>
              <Text style={styles.coinText}>{coins}</Text>
            </View>
          </View>
        </View>
        
        <View style={styles.profileSection}>
          <Text style={[styles.title, { color: activeColors.text }]}>ქართული კროსვორდი</Text>
          <TouchableOpacity 
            style={[styles.badgeContainer, { backgroundColor: userLeague.current.bgColor, borderColor: userLeague.current.borderColor }]}
            onPress={() => router.push('/stats')}
            activeOpacity={0.8}
          >
            <Text style={[styles.badgeText, { color: userLeague.current.color }]}>
              {userLeague.current.icon} {userLeague.current.name} • {userLeague.current.title}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.subtitle, { color: activeColors.text }]}>აირჩიეთ სირთულე და დონე</Text>
      </View>

      <ScrollView contentContainerStyle={styles.listContainer} showsVerticalScrollIndicator={false}>
        
        {/* WORD OF THE DAY BANNER */}
        <TouchableOpacity 
          style={[styles.wotdCard, { backgroundColor: activeColors.headerBackground, borderColor: '#FAB005' }]}
          onPress={() => setShowWotdModal(true)}
          activeOpacity={0.8}
        >
          <View style={styles.wotdLeft}>
            <Text style={styles.wotdIcon}>📖</Text>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.wotdBadge}>დღის სიტყვა</Text>
                <Text style={[styles.wotdWord, { color: activeColors.primary }]}>„{todayWotd.word}“</Text>
              </View>
              <Text style={styles.wotdSub} numberOfLines={1}>{todayWotd.meaning}</Text>
            </View>
          </View>
          <View style={styles.wotdGiftBtn}>
            <Text style={styles.wotdGiftText}>+5 💰</Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.dailyCard, { backgroundColor: activeColors.primary, borderColor: activeColors.cellBorder }]}>
          <View style={styles.dailyInfo}>
            <Text style={[styles.dailyTitle, { color: '#FFF' }]}>⭐ დღის კროსვორდი</Text>
            <Text style={[styles.dailyDesc, { color: '#FFF' }]}>
              {levelStars[dailyLevel.id] ? 'დღეს უკვე შეასრულეთ!' : 'გაიარე და მიიღე 50 მონეტა'}
            </Text>
          </View>
          <TouchableOpacity 
            style={[styles.dailyBtn, levelStars[dailyLevel.id] ? styles.dailyBtnCompleted : null]}
            onPress={() => {
              router.push(`/game/${dailyLevel.id}`);
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.dailyBtnText}>
              {levelStars[dailyLevel.id] ? 'ნახვა ✓' : 'თამაში'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.dailyCard, { backgroundColor: '#2B8A3E', borderColor: activeColors.cellBorder, marginTop: 10 }]}>
          <View style={styles.dailyInfo}>
            <Text style={[styles.dailyTitle, { color: '#FFF' }]}>🟩 დღის სიტყვა (Wordle)</Text>
            <Text style={[styles.dailyDesc, { color: '#FFF' }]}>
              {wordleCompleted ? 'დღეს უკვე გამოიცანით! ✓' : 'გამოიცანი 5-ასოიანი სიტყვა (+40 💰)'}
            </Text>
          </View>
          <TouchableOpacity 
            style={[styles.dailyBtn, wordleCompleted ? styles.dailyBtnCompleted : null]}
            onPress={() => router.push('/wordle')}
            activeOpacity={0.7}
          >
            <Text style={styles.dailyBtnText}>
              {wordleCompleted ? 'ნახვა' : 'თამაში'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.dailyCard, { backgroundColor: '#0CA678', borderColor: activeColors.cellBorder, marginTop: 10 }]}>
          <View style={styles.dailyInfo}>
            <Text style={[styles.dailyTitle, { color: '#FFF' }]}>🔍 სიტყვების ძიება</Text>
            <Text style={[styles.dailyDesc, { color: '#FFF' }]}>
              იპოვე ქართული სიტყვები ასოების ბადეში (+25 💰)
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.dailyBtn}
            onPress={() => router.push('/wordsearch')}
            activeOpacity={0.7}
          >
            <Text style={styles.dailyBtnText}>თამაში</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.dailyCard, { backgroundColor: '#7048E8', borderColor: activeColors.cellBorder, marginTop: 10 }]}>
          <View style={styles.dailyInfo}>
            <Text style={[styles.dailyTitle, { color: '#FFF' }]}>📜 ქართული ანდაზები</Text>
            <Text style={[styles.dailyDesc, { color: '#FFF' }]}>
              ააწყვე ხალხური სიბრძნის ფრაზები (+15 💰)
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.dailyBtn}
            onPress={() => router.push('/proverbs')}
            activeOpacity={0.7}
          >
            <Text style={styles.dailyBtnText}>თამაში</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.dailyCard, { backgroundColor: '#E8590C', borderColor: activeColors.cellBorder, marginTop: 10 }]}>
          <View style={styles.dailyInfo}>
            <Text style={[styles.dailyTitle, { color: '#FFF' }]}>🎯 სიტყვების ანაგრამა</Text>
            <Text style={[styles.dailyDesc, { color: '#FFF' }]}>
              ააწყვე არეული ასოები 60 წამში!
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.dailyBtn}
            onPress={() => router.push('/anagram')}
            activeOpacity={0.7}
          >
            <Text style={styles.dailyBtnText}>თამაში</Text>
          </TouchableOpacity>
        </View>

        {/* 1. MINI CROSSWORD */}
        <View style={[styles.dailyCard, { backgroundColor: '#1098AD', borderColor: activeColors.cellBorder, marginTop: 10 }]}>
          <View style={styles.dailyInfo}>
            <Text style={[styles.dailyTitle, { color: '#FFF' }]}>⚡ 5x5 მინი კროსვორდი</Text>
            <Text style={[styles.dailyDesc, { color: '#FFF' }]}>
              სწრაფი 1-წუთიანი კროსვორდი წამზომითა და რეკორდებით
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.dailyBtn}
            onPress={() => router.push('/mini')}
            activeOpacity={0.7}
          >
            <Text style={styles.dailyBtnText}>თამაში</Text>
          </TouchableOpacity>
        </View>

        {/* 3. WORD MARATHON */}
        <View style={[styles.dailyCard, { backgroundColor: '#D9480F', borderColor: activeColors.cellBorder, marginTop: 10 }]}>
          <View style={styles.dailyInfo}>
            <Text style={[styles.dailyTitle, { color: '#FFF' }]}>⏱️ სიტყვების მარათონი</Text>
            <Text style={[styles.dailyDesc, { color: '#FFF' }]}>
              გამოიცანი სიტყვები დროში (+5წმ ყოველ სიტყვაზე!)
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.dailyBtn}
            onPress={() => router.push('/marathon')}
            activeOpacity={0.7}
          >
            <Text style={styles.dailyBtnText}>თამაში</Text>
          </TouchableOpacity>
        </View>

        {/* 4. HERITAGE ALBUM */}
        <View style={[styles.dailyCard, { backgroundColor: '#4C6EF5', borderColor: activeColors.cellBorder, marginTop: 10 }]}>
          <View style={styles.dailyInfo}>
            <Text style={[styles.dailyTitle, { color: '#FFF' }]}>🎴 საქართველოს საგანძური</Text>
            <Text style={[styles.dailyDesc, { color: '#FFF' }]}>
              შეაგროვე 24 კოლექციური ბარათი და ისტორიული ფაქტი
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.dailyBtn}
            onPress={() => router.push('/album')}
            activeOpacity={0.7}
          >
            <Text style={styles.dailyBtnText}>ალბომი</Text>
          </TouchableOpacity>
        </View>

        {/* DAILY ARCHIVE BUTTON */}
        <TouchableOpacity 
          style={[styles.archiveBtn, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}
          onPress={() => setShowArchiveModal(true)}
          activeOpacity={0.7}
        >
          <View style={styles.archiveBtnLeft}>
            <Text style={styles.archiveBtnIcon}>📅</Text>
            <View>
              <Text style={[styles.archiveBtnTitle, { color: activeColors.text }]}>გასული დღეების არქივი</Text>
              <Text style={styles.archiveBtnSubtitle}>გამოტოვებული კროსვორდები და Wordle (14 დღე)</Text>
            </View>
          </View>
          <Text style={[styles.archiveBtnArrow, { color: activeColors.primary }]}>→</Text>
        </TouchableOpacity>

        {crosswordCategories.map(category => (
          <View key={category.id} style={styles.categorySection}>
            <View style={styles.categoryHeader}>
              <Text style={[styles.categoryTitle, { color: activeColors.text }]}>{category.name}</Text>
              <Text style={styles.categoryDesc}>{category.description}</Text>
            </View>

            <View style={styles.grid}>
              {category.levels.map((level) => (
                <LevelButton
                  key={level.id}
                  levelId={level.id}
                  levelNumber={level.levelNumber}
                  isUnlocked={unlockedSet.has(level.id)}
                  stars={levelStars[level.id] || 0}
                  activeColors={activeColors}
                  onPress={handleSelectLevel}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      <AdBanner />

      <Onboarding />

      <DailyArchiveModal
        visible={showArchiveModal}
        onClose={() => setShowArchiveModal(false)}
        onSelectDailyCrossword={(dateStr) => {
          router.push(`/game/daily-${dateStr}`);
        }}
        onSelectDailyWordle={(dateStr) => {
          router.push(`/wordle?date=${dateStr}`);
        }}
      />

      <WordOfTheDayModal
        visible={showWotdModal}
        onClose={() => setShowWotdModal(false)}
        onCoinsUpdated={(reward) => {
          setCoins(c => c + reward);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA', // Soft off-white
  },
  containerDark: {
    backgroundColor: '#121212',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  headerDark: {
    backgroundColor: '#1E1E1E',
    borderBottomColor: '#333333',
  },
  textDark: {
    color: '#FFFFFF',
  },
  nodeDark: {
    backgroundColor: '#2C2C2C',
    borderColor: '#333333',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  settingsBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F1F3F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DEE2E6',
  },
  settingsIcon: {
    fontSize: 18,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streakBadge: {
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF4E6',
    paddingHorizontal: 8,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#FFD8A8',
  },
  streakIcon: {
    fontSize: 14,
    marginRight: 3,
  },
  streakText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#E8590C',
  },
  rewardBtn: {
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E7F5FF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#74C0FC',
  },
  rewardIcon: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1864AB',
  },
  profileSection: {
    paddingHorizontal: 20,
    alignItems: 'flex-start',
  },
  badgeContainer: {
    backgroundColor: '#FFF4E6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 5,
    borderWidth: 1,
    borderColor: '#FFD8A8',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#D9480F',
  },
  coinBadge: {
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9DB',
    paddingHorizontal: 10,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#F0E68C',
  },
  coinIcon: {
    fontSize: 15,
    marginRight: 4,
  },
  coinText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#D4AF37',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#212529',
    marginBottom: 5,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#6C757D',
    fontWeight: '500',
    textAlign: 'center',
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 20,
  },
  dailyCard: {
    backgroundColor: '#3B5BDB',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    shadowColor: '#3B5BDB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  dailyInfo: {
    flex: 1,
  },
  dailyTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  dailyDesc: {
    color: '#D0EBFF',
    fontSize: 13,
    fontWeight: '500',
  },
  dailyBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  dailyBtnCompleted: {
    backgroundColor: '#74C0FC',
  },
  dailyBtnText: {
    color: '#3B5BDB',
    fontWeight: '800',
    fontSize: 14,
  },
  categorySection: {
    marginBottom: 35,
  },
  categoryHeader: {
    marginBottom: 15,
  },
  categoryTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#343A40',
    marginBottom: 4,
  },
  categoryDesc: {
    fontSize: 14,
    color: '#868E96',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
  },
  levelNode: {
    width: 70,
    height: 70,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F3F5',
  },
  unlockedNode: {
    borderColor: '#E3FAFC',
    backgroundColor: '#FFFFFF',
  },
  lockedNode: {
    backgroundColor: '#F1F3F5',
    borderColor: '#E9ECEF',
    shadowOpacity: 0,
    elevation: 0,
  },
  placeholderNode: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#DEE2E6',
    borderStyle: 'dashed',
    shadowOpacity: 0,
    elevation: 0,
  },
  levelNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#495057',
  },
  lockedIcon: {
    fontSize: 20,
    opacity: 0.5,
  },
  placeholderText: {
    fontSize: 11,
    color: '#ADB5BD',
    fontWeight: '600',
  },
  starsContainer: {
    flexDirection: 'row',
    marginTop: 2,
  },
  star: {
    fontSize: 10,
    marginHorizontal: 1,
  },
  archiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 12,
    marginBottom: 5,
  },
  archiveBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  archiveBtnIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  archiveBtnTitle: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  archiveBtnSubtitle: {
    fontSize: 11,
    color: '#868E96',
    marginTop: 2,
  },
  archiveBtnArrow: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  wotdCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 12,
    shadowColor: '#FAB005',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  wotdLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  wotdIcon: {
    fontSize: 26,
    marginRight: 12,
  },
  wotdBadge: {
    fontSize: 11,
    fontWeight: '900',
    color: '#D9480F',
    backgroundColor: '#FFF4E6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  wotdWord: {
    fontSize: 15,
    fontWeight: '900',
  },
  wotdSub: {
    fontSize: 12,
    color: '#868E96',
    marginTop: 4,
  },
  wotdGiftBtn: {
    backgroundColor: '#FFF9DB',
    borderWidth: 1,
    borderColor: '#FAB005',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  wotdGiftText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#E67700',
  },
});
