import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { crosswordCategories, getDailyLevel } from '../data/crosswords';
import { StatusBar } from 'expo-status-bar';
import { getUnlockedLevels, getLevelStars, getCoins, setCoins as updateCoinsStorage, setUnlockedLevelsStorage, checkAndUpdateDailyStreak, getStreakData, getWordleState, getMysteryChestStatus } from '../utils/storage';
import { addSpins, getSpins, getQuests } from '../utils/quests';
import Onboarding from '../components/Onboarding';
import { useAppStore, loadSettings } from '../store/useAppStore';
import AdBanner from '../components/AdBanner';
import { bannerAdUnitId, rewarded, loadAds, RewardedAdEventType, AdEventType } from '../utils/ads';
import * as Haptics from 'expo-haptics';
import * as StoreReview from 'expo-store-review';
import { Themes, isDarkThemeId } from '../theme';

import { getCurrentLeague } from '../utils/ranks';
import DailyArchiveModal from '../components/DailyArchiveModal';
import { showAlert } from '../utils/alert';
import WordOfTheDayModal from '../components/WordOfTheDayModal';
import { getWordOfTheDay } from '../data/wordOfTheDay';
import { getAchievements } from '../utils/achievements';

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
  const isCompleted = stars > 0;
  return (
    <TouchableOpacity
      style={[
        styles.levelNode,
        isUnlocked ? styles.unlockedNode : styles.lockedNode,
        {
          backgroundColor: isUnlocked ? activeColors.cellBackground : activeColors.headerBackground,
          borderColor: isCompleted ? activeColors.primary : activeColors.cellBorder,
          borderBottomColor: isCompleted ? activeColors.primary : activeColors.cellBorder,
          borderBottomWidth: isUnlocked ? 3 : 1,
        },
        !isUnlocked && { opacity: 0.55 },
      ]}
      activeOpacity={isUnlocked ? 0.72 : 1}
      onPress={() => {
        if (isUnlocked) onPress(levelId);
      }}
    >
      {isUnlocked ? (
        <>
          <Text style={[styles.levelNumber, { color: isCompleted ? activeColors.primary : activeColors.text }]}>
            {levelNumber}
          </Text>
          <View style={styles.starsContainer}>
            <Text style={[styles.star, { color: stars >= 1 ? '#FAB005' : activeColors.cellBorder }]}>★</Text>
            <Text style={[styles.star, { color: stars >= 2 ? '#FAB005' : activeColors.cellBorder }]}>★</Text>
            <Text style={[styles.star, { color: stars >= 3 ? '#FAB005' : activeColors.cellBorder }]}>★</Text>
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
  const [hasWheelBadge, setHasWheelBadge] = useState<boolean>(false);
  const [hasStatsBadge, setHasStatsBadge] = useState<boolean>(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const todayWotd = React.useMemo(() => getWordOfTheDay(), []);
  const dailyLevel = React.useMemo(() => getDailyLevel(), []);
  const unlockedSet = React.useMemo(() => new Set(unlockedLevels), [unlockedLevels]);

  const continueTarget = React.useMemo(() => {
    let fallback: { levelId: string; levelNumber: number; categoryName: string } | null = null;
    for (const cat of crosswordCategories) {
      for (const lvl of cat.levels) {
        if (unlockedSet.has(lvl.id)) {
          fallback = { levelId: lvl.id, levelNumber: lvl.levelNumber, categoryName: cat.name };
          if (!levelStars[lvl.id]) {
            return fallback;
          }
        }
      }
    }
    return fallback;
  }, [unlockedSet, levelStars]);

  const visibleCategories = React.useMemo(() => {
    if (selectedCategoryFilter === 'all') return crosswordCategories;
    return crosswordCategories.filter(c => c.id === selectedCategoryFilter);
  }, [selectedCategoryFilter]);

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

        // Check if wheel spins, daily quests, mystery chest, or achievements have claimable rewards
        try {
          const [spinsCount, questsList, chestStatus, achievementsList] = await Promise.all([
            getSpins(),
            getQuests(),
            getMysteryChestStatus(),
            getAchievements(),
          ]);
          const hasClaimableQuest = questsList.some(q => q.completed && !q.claimed);
          setHasWheelBadge(spinsCount > 0 || hasClaimableQuest || chestStatus.canClaim);
          setHasStatsBadge(achievementsList.some(a => a.isUnlocked && !a.isClaimed));
        } catch {}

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

  const isDarkTheme = isDarkThemeId(currentTheme);

  const gameModes = [
    {
      id: 'wordsearch',
      route: '/wordsearch',
      icon: '🔍',
      title: 'სიტყვების ძიება',
      subtitle: 'იპოვე ასოების ბადეში',
      badge: '+15 💰',
      accent: '#0CA678',
      tint: isDarkTheme ? 'rgba(12, 166, 120, 0.18)' : '#E6FCF5',
    },
    {
      id: 'proverbs',
      route: '/proverbs',
      icon: '📜',
      title: 'ანდაზები',
      subtitle: 'ხალხური სიბრძნის ფრაზები',
      badge: '+10 💰',
      accent: '#7048E8',
      tint: isDarkTheme ? 'rgba(112, 72, 232, 0.2)' : '#F3F0FF',
    },
    {
      id: 'anagram',
      route: '/anagram',
      icon: '🎯',
      title: 'ანაგრამა',
      subtitle: 'ააწყვე არეული ასოები',
      badge: '60 წმ',
      accent: '#E8590C',
      tint: isDarkTheme ? 'rgba(232, 89, 12, 0.2)' : '#FFF4E6',
    },
    {
      id: 'mini',
      route: '/mini',
      icon: '⚡',
      title: '5×5 მინი',
      subtitle: 'სწრაფი კროსვორდი დროზე',
      badge: 'რეკორდი',
      accent: '#1098AD',
      tint: isDarkTheme ? 'rgba(16, 152, 173, 0.2)' : '#E3FAFC',
    },
    {
      id: 'marathon',
      route: '/marathon',
      icon: '⏱️',
      title: 'მარათონი',
      subtitle: 'სისწრაფის გამოწვევა',
      badge: '+5წმ',
      accent: '#E03131',
      tint: isDarkTheme ? 'rgba(224, 49, 49, 0.2)' : '#FFF5F5',
    },
    {
      id: 'album',
      route: '/album',
      icon: '🎴',
      title: 'საგანძური',
      subtitle: 'კოლექცია და ფაქტები',
      badge: '24 ბარათი',
      accent: '#4263EB',
      tint: isDarkTheme ? 'rgba(66, 99, 235, 0.2)' : '#EDF2FF',
    },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={isDarkTheme ? "light" : "dark"} />
      <View style={[styles.header, { backgroundColor: activeColors.headerBackground, borderBottomColor: activeColors.cellBorder }]}>
        <View style={styles.headerInner}>
          <View style={styles.headerTop}>
            <View style={styles.topLeft}>
              <TouchableOpacity style={[styles.settingsBtn, { backgroundColor: activeColors.background, borderColor: activeColors.cellBorder }]} onPress={() => router.push('/settings')}>
                <Text style={styles.settingsIcon}>⚙️</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.settingsBtn, { backgroundColor: activeColors.background, borderColor: activeColors.cellBorder }]} onPress={() => router.push('/stats')}>
                <Text style={styles.settingsIcon}>📊</Text>
                {hasStatsBadge && <View style={styles.notifDot} />}
              </TouchableOpacity>
              <TouchableOpacity style={[styles.settingsBtn, { backgroundColor: activeColors.background, borderColor: activeColors.cellBorder }]} onPress={() => router.push('/wheel')}>
                <Text style={styles.settingsIcon}>🎡</Text>
                {hasWheelBadge && <View style={styles.notifDot} />}
              </TouchableOpacity>
              <TouchableOpacity style={[styles.settingsBtn, { backgroundColor: activeColors.background, borderColor: activeColors.cellBorder }]} onPress={() => router.push('/shop')}>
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
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: activeColors.text }]}>ქართული კროსვორდი</Text>
            </View>
            <View style={styles.leagueRow}>
              <TouchableOpacity 
                style={[styles.badgeContainer, { backgroundColor: userLeague.current.bgColor, borderColor: userLeague.current.borderColor }]}
                onPress={() => router.push('/stats')}
                activeOpacity={0.8}
              >
                <Text style={[styles.badgeText, { color: userLeague.current.color }]}>
                  {userLeague.current.icon} {userLeague.current.name} • {userLeague.current.title}
                </Text>
              </TouchableOpacity>
              <View style={[styles.starTotalPill, { backgroundColor: activeColors.background, borderColor: activeColors.cellBorder }]}>
                <Text style={[styles.starTotalText, { color: activeColors.text }]}>⭐ {totalStars}</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.listContainer} showsVerticalScrollIndicator={false}>
        <View style={styles.contentWrapper}>
          {/* CONTINUE PLAYING QUICK LAUNCH */}
          {continueTarget && (
            <TouchableOpacity
              style={[
                styles.continueCard,
                {
                  backgroundColor: activeColors.headerBackground,
                  borderColor: activeColors.primary,
                },
              ]}
              onPress={() => handleSelectLevel(continueTarget.levelId)}
              activeOpacity={0.82}
            >
              <View style={[styles.continueIconWrap, { backgroundColor: activeColors.primary }]}>
                <Text style={styles.continuePlayIcon}>▶</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.continueLabel, { color: activeColors.primary }]}>გაგრძელება</Text>
                <Text style={[styles.continueTitle, { color: activeColors.text }]} numberOfLines={1}>
                  {continueTarget.categoryName} • დონე {continueTarget.levelNumber}
                </Text>
              </View>
              <View style={[styles.continueBtn, { backgroundColor: activeColors.primary }]}>
                <Text style={styles.continueBtnText}>თამაში</Text>
              </View>
            </TouchableOpacity>
          )}

          {/* WORD OF THE DAY EDITORIAL CARD */}
          <TouchableOpacity 
            style={[
              styles.wotdCard,
              {
                backgroundColor: activeColors.headerBackground,
                borderColor: isDarkTheme ? '#E67700' : '#FFD43B',
              }
            ]}
            onPress={() => setShowWotdModal(true)}
            activeOpacity={0.82}
          >
            <View style={styles.wotdAccentBar} />
            <View style={styles.wotdLeft}>
              <View style={styles.wotdIconCircle}>
                <Text style={styles.wotdIcon}>📖</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={styles.wotdBadge}>დღის სიტყვა</Text>
                  <Text style={[styles.wotdWord, { color: activeColors.primary }]}>„{todayWotd.word}“</Text>
                </View>
                <Text style={[styles.wotdSub, { color: isDarkTheme ? '#CED4DA' : '#6C757D' }]} numberOfLines={2}>
                  {todayWotd.meaning}
                </Text>
              </View>
            </View>
            <View style={styles.wotdGiftBtn}>
              <Text style={styles.wotdGiftText}>+5 💰</Text>
            </View>
          </TouchableOpacity>

          {/* DAILY CHALLENGES SECTION */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionHeading, { color: activeColors.text }]}>დღის გამოწვევები</Text>
            <TouchableOpacity
              style={[styles.archiveChip, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}
              onPress={() => setShowArchiveModal(true)}
              activeOpacity={0.75}
            >
              <Text style={[styles.archiveChipText, { color: activeColors.primary }]}>📅 არქივი (14 დღე)</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.dailyDuoRow}>
            <TouchableOpacity
              style={[styles.dailyHeroCard, { backgroundColor: activeColors.primary }]}
              onPress={() => router.push(`/game/${dailyLevel.id}`)}
              activeOpacity={0.85}
            >
              <View style={styles.dailyHeroTop}>
                <Text style={styles.dailyHeroEmoji}>⭐</Text>
                <View style={styles.dailyHeroRewardPill}>
                  <Text style={styles.dailyHeroRewardText}>
                    {levelStars[dailyLevel.id] ? '✓ მზადაა' : '+30 💰'}
                  </Text>
                </View>
              </View>
              <Text style={styles.dailyHeroTitle}>დღის კროსვორდი</Text>
              <Text style={styles.dailyHeroDesc} numberOfLines={2}>
                {levelStars[dailyLevel.id] ? 'დღეს უკვე შეასრულეთ' : 'ახალი თავსატეხი ყოველდღე'}
              </Text>
              <View style={[styles.dailyHeroCta, Boolean(levelStars[dailyLevel.id]) && styles.dailyHeroCtaDone]}>
                <Text style={[styles.dailyHeroCtaText, { color: levelStars[dailyLevel.id] ? '#FFFFFF' : activeColors.primary }]}>
                  {levelStars[dailyLevel.id] ? 'ნახვა ✓' : 'თამაში →'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dailyHeroCard, { backgroundColor: '#2B8A3E' }]}
              onPress={() => router.push('/wordle')}
              activeOpacity={0.85}
            >
              <View style={styles.dailyHeroTop}>
                <Text style={styles.dailyHeroEmoji}>🟩</Text>
                <View style={styles.dailyHeroRewardPill}>
                  <Text style={styles.dailyHeroRewardText}>
                    {wordleCompleted ? '✓ მზადაა' : '+25 💰'}
                  </Text>
                </View>
              </View>
              <Text style={styles.dailyHeroTitle}>Wordle</Text>
              <Text style={styles.dailyHeroDesc} numberOfLines={2}>
                {wordleCompleted ? 'დღეს უკვე გამოიცანით' : 'გამოიცანი 5-ასოიანი სიტყვა'}
              </Text>
              <View style={[styles.dailyHeroCta, wordleCompleted && styles.dailyHeroCtaDone]}>
                <Text style={[styles.dailyHeroCtaText, { color: wordleCompleted ? '#FFFFFF' : '#2B8A3E' }]}>
                  {wordleCompleted ? 'ნახვა ✓' : 'თამაში →'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* GAME MODES 2-COLUMN BENTO GRID */}
          <View style={[styles.sectionHeaderRow, { marginTop: 22 }]}>
            <Text style={[styles.sectionHeading, { color: activeColors.text }]}>თამაშის რეჟიმები</Text>
            <Text style={styles.sectionSubCount}>{gameModes.length} რეჟიმი</Text>
          </View>

          <View style={styles.modesGrid}>
            {gameModes.map((mode) => (
              <TouchableOpacity
                key={mode.id}
                style={[
                  styles.modeCard,
                  {
                    backgroundColor: activeColors.headerBackground,
                    borderColor: activeColors.cellBorder,
                  }
                ]}
                onPress={() => router.push(mode.route as any)}
                activeOpacity={0.78}
              >
                <View style={styles.modeCardTop}>
                  <View style={[styles.modeIconWrap, { backgroundColor: mode.tint }]}>
                    <Text style={styles.modeIcon}>{mode.icon}</Text>
                  </View>
                  <View style={[styles.modeBadge, { backgroundColor: mode.tint }]}>
                    <Text style={[styles.modeBadgeText, { color: mode.accent }]}>{mode.badge}</Text>
                  </View>
                </View>
                <Text style={[styles.modeTitle, { color: activeColors.text }]} numberOfLines={1}>
                  {mode.title}
                </Text>
                <Text style={styles.modeSubtitle} numberOfLines={1}>
                  {mode.subtitle}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* CROSSWORD LEVELS */}
          <View style={[styles.sectionHeaderRow, { marginTop: 26, marginBottom: 10 }]}>
            <Text style={[styles.sectionHeading, { color: activeColors.text }]}>კროსვორდების დონეები</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryFilterRow}
            style={{ marginBottom: 14 }}
          >
            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor: selectedCategoryFilter === 'all' ? activeColors.primary : activeColors.headerBackground,
                  borderColor: selectedCategoryFilter === 'all' ? activeColors.primary : activeColors.cellBorder,
                },
              ]}
              onPress={() => setSelectedCategoryFilter('all')}
              activeOpacity={0.75}
            >
              <Text style={[styles.filterChipText, { color: selectedCategoryFilter === 'all' ? '#FFFFFF' : activeColors.text }]}>
                ყველა
              </Text>
            </TouchableOpacity>
            {crosswordCategories.map((cat) => {
              const active = selectedCategoryFilter === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? activeColors.primary : activeColors.headerBackground,
                      borderColor: active ? activeColors.primary : activeColors.cellBorder,
                    },
                  ]}
                  onPress={() => setSelectedCategoryFilter(cat.id)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.filterChipText, { color: active ? '#FFFFFF' : activeColors.text }]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {visibleCategories.map(category => {
            const completedInCat = category.levels.filter(l => (levelStars[l.id] || 0) > 0).length;
            return (
              <View
                key={category.id}
                style={[
                  styles.categorySection,
                  {
                    backgroundColor: activeColors.headerBackground,
                    borderColor: activeColors.cellBorder,
                  }
                ]}
              >
                <View style={styles.categoryHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.categoryTitle, { color: activeColors.text }]}>{category.name}</Text>
                    <Text style={styles.categoryDesc}>{category.description}</Text>
                  </View>
                  <View style={[styles.categoryProgressPill, { backgroundColor: activeColors.background, borderColor: activeColors.cellBorder }]}>
                    <Text style={[styles.categoryProgressText, { color: activeColors.primary }]}>
                      {completedInCat}/{category.levels.length}
                    </Text>
                  </View>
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
            );
          })}
        </View>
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
    paddingTop: 10,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  headerInner: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  contentWrapper: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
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
    paddingHorizontal: 14,
    marginBottom: 14,
    alignItems: 'center',
    gap: 8,
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F1F3F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DEE2E6',
  },
  settingsIcon: {
    fontSize: 16,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streakBadge: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF4E6',
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFD8A8',
  },
  streakIcon: {
    fontSize: 13,
    marginRight: 3,
  },
  streakText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#E8590C',
  },
  rewardBtn: {
    height: 36,
    borderRadius: 12,
    backgroundColor: '#E7F5FF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: '#74C0FC',
  },
  rewardIcon: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1864AB',
  },
  profileSection: {
    paddingHorizontal: 16,
    alignItems: 'flex-start',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  leagueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  badgeContainer: {
    backgroundColor: '#FFF4E6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FFD8A8',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D9480F',
  },
  starTotalPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  starTotalText: {
    fontSize: 12,
    fontWeight: '800',
  },
  coinBadge: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9DB',
    paddingHorizontal: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F0E68C',
  },
  coinIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  coinText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#D4AF37',
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#212529',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 14,
    color: '#6C757D',
    fontWeight: '500',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 44,
    paddingTop: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 4,
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.1,
  },
  sectionSubCount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#868E96',
  },
  archiveChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  archiveChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  dailyDuoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dailyHeroCard: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 4,
  },
  dailyHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  dailyHeroEmoji: {
    fontSize: 22,
  },
  dailyHeroRewardPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  dailyHeroRewardText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  dailyHeroTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 3,
  },
  dailyHeroDesc: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
    marginBottom: 12,
  },
  dailyHeroCta: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    borderRadius: 11,
    alignItems: 'center',
  },
  dailyHeroCtaDone: {
    backgroundColor: 'rgba(255,255,255,0.24)',
  },
  dailyHeroCtaText: {
    fontSize: 13,
    fontWeight: '900',
  },
  modesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  modeCard: {
    width: '48.5%',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  modeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modeIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeIcon: {
    fontSize: 20,
  },
  modeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  modeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  modeTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  modeSubtitle: {
    fontSize: 11,
    color: '#868E96',
    fontWeight: '500',
  },
  categorySection: {
    marginBottom: 16,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 10,
  },
  categoryTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#343A40',
    marginBottom: 2,
  },
  categoryDesc: {
    fontSize: 12,
    color: '#868E96',
  },
  categoryProgressPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  categoryProgressText: {
    fontSize: 12,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  levelNode: {
    width: 64,
    height: 64,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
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
    fontSize: 21,
    fontWeight: '800',
    color: '#495057',
  },
  lockedIcon: {
    fontSize: 18,
    opacity: 0.55,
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
  wotdCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingRight: 12,
    paddingLeft: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 18,
    overflow: 'hidden',
    shadowColor: '#FAB005',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  wotdAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: '#FAB005',
  },
  wotdLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  wotdIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFF9DB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  wotdIcon: {
    fontSize: 20,
  },
  wotdBadge: {
    fontSize: 10,
    fontWeight: '900',
    color: '#D9480F',
    backgroundColor: '#FFF4E6',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  wotdWord: {
    fontSize: 15,
    fontWeight: '900',
  },
  wotdSub: {
    fontSize: 12,
    color: '#6C757D',
    marginTop: 3,
    lineHeight: 16,
  },
  wotdGiftBtn: {
    backgroundColor: '#FFF9DB',
    borderWidth: 1,
    borderColor: '#FAB005',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
  },
  wotdGiftText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#E67700',
  },
  notifDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FA5252',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  continueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  continueIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continuePlayIcon: {
    color: '#FFFFFF',
    fontSize: 16,
    marginLeft: 2,
  },
  continueLabel: {
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  continueTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 1,
  },
  continueBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 11,
  },
  continueBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  categoryFilterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
