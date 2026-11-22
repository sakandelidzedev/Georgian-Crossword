import { useRouter, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../store/useAppStore';
import { Themes, isDarkThemeId } from '../theme';
import { AppStats, getLevelStars, getStats, getCoins } from '../utils/storage';
import { getCurrentLeague, LEAGUES, LeagueTier } from '../utils/ranks';
import { getAchievements, claimAchievementReward, Achievement } from '../utils/achievements';
import * as Haptics from 'expo-haptics';
import { showAlert } from '../utils/alert';

export default function StatsScreen() {
  const router = useRouter();
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;

  const [stats, setStats] = useState<AppStats | null>(null);
  const [totalStars, setTotalStars] = useState(0);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [coins, setCoins] = useState<number>(0);

  const loadData = React.useCallback(async () => {
    const s = await getStats();
    setStats(s);

    const allStars = await getLevelStars();
    const starsSum = Object.values(allStars).reduce((sum, val) => sum + val, 0);
    setTotalStars(starsSum);

    const achs = await getAchievements();
    setAchievements(achs);

    const c = await getCoins();
    setCoins(c);
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleClaimAchievement = async (achId: string) => {
    const res = await claimAchievementReward(achId);
    if (res.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showAlert("გილოცავთ!", `მიღწევა შესრულებულია: +${res.rewardCoins} მონეტა 🎉`);
      await loadData();
    }
  };

  const unclaimedCount = useMemo(() => {
    return achievements.filter(a => a.isUnlocked && !a.isClaimed).length;
  }, [achievements]);

  const leagueData = useMemo(() => getCurrentLeague(totalStars), [totalStars]);

  const formatTime = (totalSeconds: number) => {
    if (totalSeconds < 60) return `${totalSeconds} წამი`;
    const m = Math.floor(totalSeconds / 60);
    const h = Math.floor(m / 60);
    if (h > 0) {
      return `${h} სთ ${m % 60} წთ`;
    }
    return `${m} წთ`;
  };

  const completedCount = stats?.levelsCompleted || 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={isDarkThemeId(currentTheme) ? "light" : "dark"} />
      <View style={[styles.header, { backgroundColor: activeColors.headerBackground, borderBottomColor: activeColors.cellBorder }]}>
        <TouchableOpacity style={[styles.backButton, { borderColor: activeColors.cellBorder }]} onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }}>
          <Text style={[styles.backButtonText, { color: activeColors.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: activeColors.text }]}>სტატისტიკა და მიღწევები</Text>
        <View style={styles.coinBadge}>
          <Text style={styles.coinIcon}>💰</Text>
          <Text style={styles.coinText}>{coins}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* LEAGUE HERO CARD */}
        <View style={[styles.leagueHeroCard, { backgroundColor: leagueData.current.bgColor, borderColor: leagueData.current.borderColor }]}>
          <View style={styles.leagueHeroHeader}>
            <View style={styles.leagueHeroIconBox}>
              <Text style={styles.leagueHeroIcon}>{leagueData.current.icon}</Text>
            </View>
            <View style={styles.leagueHeroInfo}>
              <Text style={[styles.leagueHeroName, { color: leagueData.current.color }]}>
                {leagueData.current.name}
              </Text>
              <Text style={styles.leagueHeroTitle}>
                რანგი: <Text style={{ fontWeight: 'bold', color: activeColors.text }}>{leagueData.current.title}</Text>
              </Text>
            </View>
          </View>

          {/* PROGRESS TOWARDS NEXT LEAGUE */}
          {leagueData.next ? (
            <View style={styles.progressSection}>
              <View style={styles.progressLabels}>
                <Text style={styles.progressLabelLeft}>⭐ {totalStars} ვარსკვლავი</Text>
                <Text style={[styles.progressLabelRight, { color: leagueData.next.color }]}>
                  შემდეგი: {leagueData.next.icon} ({leagueData.next.minStars} ⭐)
                </Text>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${Math.round(leagueData.progress * 100)}%`, backgroundColor: leagueData.current.color }]} />
              </View>
              <Text style={styles.starsToNextText}>
                დაგრჩათ კიდევ <Text style={{ fontWeight: 'bold', color: activeColors.primary }}>{leagueData.starsToNext} ⭐</Text> {leagueData.next.name}-მდე!
              </Text>
            </View>
          ) : (
            <View style={styles.maxLeagueBadge}>
              <Text style={styles.maxLeagueText}>👑 თქვენ მიაღწიეთ უმაღლეს ლიგას!</Text>
            </View>
          )}
        </View>

        {/* QUICK STATS GRID */}
        <View style={styles.grid}>
          <View style={[styles.statBox, { backgroundColor: activeColors.cellBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={styles.statIcon}>🎯</Text>
            <Text style={[styles.statValue, { color: activeColors.text }]}>{stats?.wordsGuessed || 0}</Text>
            <Text style={styles.statLabel}>სიტყვა</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: activeColors.cellBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={styles.statIcon}>✅</Text>
            <Text style={[styles.statValue, { color: activeColors.text }]}>{stats?.levelsCompleted || 0}</Text>
            <Text style={styles.statLabel}>დონე</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: activeColors.cellBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={styles.statIcon}>⭐</Text>
            <Text style={[styles.statValue, { color: activeColors.text }]}>{totalStars}</Text>
            <Text style={styles.statLabel}>ვარსკვლავი</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: activeColors.cellBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={styles.statIcon}>⏱️</Text>
            <Text style={[styles.statValue, { color: activeColors.text }]}>{formatTime(stats?.totalPlayTime || 0)}</Text>
            <Text style={styles.statLabel}>დრო</Text>
          </View>
        </View>

        {/* LEAGUES LADDER */}
        <View style={styles.leaguesSection}>
          <Text style={[styles.sectionTitle, { color: activeColors.text }]}>🏆 ლიგების საფეხურები</Text>
          
          {LEAGUES.map((league, index) => {
            const isCurrent = league.id === leagueData.current.id;
            const isPassed = totalStars >= league.maxStars && !isCurrent;
            const isLocked = totalStars < league.minStars;

            return (
              <View 
                key={league.id} 
                style={[
                  styles.leagueRow, 
                  { 
                    backgroundColor: isCurrent ? league.bgColor : activeColors.headerBackground,
                    borderColor: isCurrent ? league.borderColor : activeColors.cellBorder,
                    borderWidth: isCurrent ? 2 : 1
                  }
                ]}
              >
                <View style={[styles.leagueIconBox, { backgroundColor: isCurrent ? '#FFFFFF' : '#F1F3F5' }]}>
                  <Text style={styles.leagueRowIcon}>{league.icon}</Text>
                </View>
                <View style={styles.leagueRowInfo}>
                  <Text style={[styles.leagueRowName, { color: isCurrent ? league.color : activeColors.text, fontWeight: 'bold' }]}>
                    {league.name}
                  </Text>
                  <Text style={styles.leagueRowRequirements}>
                    {league.maxStars > 1000 ? `${league.minStars}+` : `${league.minStars} - ${league.maxStars}`} ⭐ • {league.title}
                  </Text>
                </View>

                <View style={styles.leagueRowStatus}>
                  {isCurrent ? (
                    <View style={[styles.currentBadge, { backgroundColor: league.color }]}>
                      <Text style={styles.currentBadgeText}>მიმდინარე</Text>
                    </View>
                  ) : isPassed ? (
                    <Text style={styles.passedText}>✓ გავლილი</Text>
                  ) : (
                    <Text style={styles.lockedText}>🔒 {league.minStars} ⭐</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        {/* ACHIEVEMENTS */}
        <View style={styles.achievementsSection}>
          <View style={styles.achievementsHeaderRow}>
            <Text style={[styles.sectionTitle, { color: activeColors.text, marginBottom: 0 }]}>
              🎖️ მიღწევები ({achievements.filter(a => a.isClaimed).length}/{achievements.length})
            </Text>
            {unclaimedCount > 0 && (
              <View style={styles.unclaimedBadge}>
                <Text style={styles.unclaimedBadgeText}>{unclaimedCount} ასაღები!</Text>
              </View>
            )}
          </View>

          {achievements.map((ach) => {
            const isCompleted = ach.isUnlocked;
            const progressPercent = Math.min(100, Math.round((ach.current / ach.target) * 100));

            return (
              <View 
                key={ach.id} 
                style={[
                  styles.achievementRow, 
                  { 
                    backgroundColor: activeColors.headerBackground, 
                    borderColor: ach.isClaimed ? '#51CF66' : isCompleted ? '#FAB005' : activeColors.cellBorder 
                  }
                ]}
              >
                <View style={[styles.iconBox, { backgroundColor: isCompleted ? '#FFF9DB' : '#F1F3F5' }]}>
                  <Text style={{ fontSize: 24, opacity: isCompleted ? 1 : 0.4 }}>{ach.icon}</Text>
                </View>

                <View style={styles.achText}>
                  <Text style={[styles.achTitle, { color: activeColors.text }]}>{ach.title}</Text>
                  <Text style={styles.achDesc}>{ach.description}</Text>

                  {/* Progress bar */}
                  <View style={styles.achProgressBg}>
                    <View 
                      style={[
                        styles.achProgressFill, 
                        { 
                          width: `${progressPercent}%`, 
                          backgroundColor: ach.isClaimed ? '#40C057' : isCompleted ? '#FAB005' : activeColors.primary 
                        }
                      ]} 
                    />
                  </View>
                  <Text style={styles.achProgressText}>{ach.current} / {ach.target}</Text>
                </View>

                {ach.isClaimed ? (
                  <View style={styles.claimedBadgeBox}>
                    <Text style={styles.claimedBadgeText}>✓</Text>
                  </View>
                ) : isCompleted ? (
                  <TouchableOpacity 
                    style={[styles.claimAchBtn, { backgroundColor: '#40C057' }]}
                    onPress={() => handleClaimAchievement(ach.id)}
                  >
                    <Text style={styles.claimAchBtnText}>+{ach.rewardCoins} 💰</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.lockedAchBadge}>
                    <Text style={styles.lockedAchBadgeText}>+{ach.rewardCoins} 💰</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

      </ScrollView>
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
  },
  backButton: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#F1F3F5', borderWidth: 1,
    justifyContent: 'center', alignItems: 'center',
  },
  backButtonText: { fontSize: 18, fontWeight: 'bold' },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  content: { padding: 20, width: '100%', maxWidth: 640, alignSelf: 'center' },
  leagueHeroCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 2,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  leagueHeroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  leagueHeroIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  leagueHeroIcon: {
    fontSize: 34,
  },
  leagueHeroInfo: {
    flex: 1,
  },
  leagueHeroName: {
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 2,
  },
  leagueHeroTitle: {
    fontSize: 14,
    color: '#6C757D',
  },
  progressSection: {
    width: '100%',
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabelLeft: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#495057',
  },
  progressLabelRight: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  progressBarBg: {
    height: 10,
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 5,
  },
  starsToNextText: {
    fontSize: 12,
    color: '#6C757D',
    textAlign: 'center',
    marginTop: 2,
  },
  maxLeagueBadge: {
    backgroundColor: '#FAF5FF',
    padding: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  maxLeagueText: {
    color: '#7C3AED',
    fontWeight: 'bold',
    fontSize: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 25,
  },
  statBox: {
    width: '48%',
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  statIcon: { fontSize: 22, marginBottom: 6 },
  statValue: { fontSize: 22, fontWeight: '800', marginBottom: 2 },
  statLabel: { fontSize: 12, color: '#868E96', fontWeight: '600' },
  leaguesSection: {
    marginBottom: 25,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 14 },
  leagueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
  },
  leagueIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  leagueRowIcon: {
    fontSize: 22,
  },
  leagueRowInfo: {
    flex: 1,
  },
  leagueRowName: {
    fontSize: 15,
    marginBottom: 2,
  },
  leagueRowRequirements: {
    fontSize: 12,
    color: '#868E96',
  },
  leagueRowStatus: {
    alignItems: 'flex-end',
  },
  currentBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  currentBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  passedText: {
    color: '#40C057',
    fontSize: 12,
    fontWeight: 'bold',
  },
  lockedText: {
    color: '#ADB5BD',
    fontSize: 12,
    fontWeight: '600',
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9DB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FAB005',
  },
  coinIcon: { fontSize: 16, marginRight: 4 },
  coinText: { fontSize: 15, fontWeight: '800', color: '#E67700' },
  achievementsSection: { marginBottom: 30 },
  achievementsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  unclaimedBadge: {
    backgroundColor: '#FA5252',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  unclaimedBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  achievementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  iconBox: {
    width: 48, height: 48, borderRadius: 24,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  achText: { flex: 1, marginRight: 8 },
  achTitle: { fontSize: 15, fontWeight: 'bold', marginBottom: 2 },
  achDesc: { fontSize: 12, color: '#868E96', marginBottom: 6 },
  achProgressBg: {
    height: 6,
    backgroundColor: '#E9ECEF',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 3,
  },
  achProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  achProgressText: {
    fontSize: 11,
    color: '#ADB5BD',
    fontWeight: '600',
  },
  claimedBadgeBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EBFBEE',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#40C057',
  },
  claimedBadgeText: {
    color: '#40C057',
    fontSize: 16,
    fontWeight: 'bold',
  },
  claimAchBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  claimAchBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  lockedAchBadge: {
    backgroundColor: '#F1F3F5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  lockedAchBadgeText: {
    color: '#868E96',
    fontWeight: '600',
    fontSize: 12,
  },
});
