import { useRouter, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../store/useAppStore';
import { Themes } from '../theme';
import { AppStats, getLevelStars, getStats } from '../utils/storage';

export default function StatsScreen() {
  const router = useRouter();
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;

  const [stats, setStats] = useState<AppStats | null>(null);
  const [totalStars, setTotalStars] = useState(0);

  useFocusEffect(
    React.useCallback(() => {
      const loadStats = async () => {
        const s = await getStats();
        setStats(s);

        const allStars = await getLevelStars();
        const starsSum = Object.values(allStars).reduce((sum, val) => sum + val, 0);
        setTotalStars(starsSum);
      };
      loadStats();
    }, [])
  );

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
  let title = '🥚 დამწყები';
  if (completedCount >= 100) title = '🦉 გენიოსი';
  else if (completedCount >= 50) title = '🧠 მოაზროვნე';
  else if (completedCount >= 10) title = '🔍 მაძიებელი';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={currentTheme === 'dark' ? "light" : "dark"} />
      <View style={[styles.header, { backgroundColor: activeColors.headerBackground }]}>
        <TouchableOpacity style={[styles.backButton, { borderColor: activeColors.cellBorder }]} onPress={() => router.push('/')}>
          <Text style={[styles.backButtonText, { color: activeColors.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: activeColors.text }]}>სტატისტიკა</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.profileCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{title.split(' ')[0]}</Text>
          </View>
          <Text style={[styles.titleText, { color: activeColors.text }]}>{title.substring(2)}</Text>
          <Text style={styles.subtitleText}>თქვენი მიმდინარე წოდება</Text>
        </View>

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

        <View style={styles.achievementsSection}>
          <Text style={[styles.sectionTitle, { color: activeColors.text }]}>მიღწევები</Text>

          <View style={[styles.achievementRow, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <View style={[styles.iconBox, { backgroundColor: completedCount >= 10 ? '#E7F5FF' : '#F1F3F5' }]}>
              <Text style={{ opacity: completedCount >= 10 ? 1 : 0.3 }}>🔍</Text>
            </View>
            <View style={styles.achText}>
              <Text style={[styles.achTitle, { color: activeColors.text }]}>მაძიებელი</Text>
              <Text style={styles.achDesc}>დაასრულეთ 10 დონე</Text>
            </View>
            {completedCount >= 10 ? <Text style={styles.check}>✓</Text> : <Text style={styles.progress}>{Math.min(completedCount, 10)}/10</Text>}
          </View>

          <View style={[styles.achievementRow, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <View style={[styles.iconBox, { backgroundColor: completedCount >= 50 ? '#FFF4E6' : '#F1F3F5' }]}>
              <Text style={{ opacity: completedCount >= 50 ? 1 : 0.3 }}>🧠</Text>
            </View>
            <View style={styles.achText}>
              <Text style={[styles.achTitle, { color: activeColors.text }]}>მოაზროვნე</Text>
              <Text style={styles.achDesc}>დაასრულეთ 50 დონე</Text>
            </View>
            {completedCount >= 50 ? <Text style={styles.check}>✓</Text> : <Text style={styles.progress}>{Math.min(completedCount, 50)}/50</Text>}
          </View>

          <View style={[styles.achievementRow, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
            <View style={[styles.iconBox, { backgroundColor: completedCount >= 100 ? '#FFF9DB' : '#F1F3F5' }]}>
              <Text style={{ opacity: completedCount >= 100 ? 1 : 0.3 }}>🦉</Text>
            </View>
            <View style={styles.achText}>
              <Text style={[styles.achTitle, { color: activeColors.text }]}>გენიოსი</Text>
              <Text style={styles.achDesc}>დაასრულეთ 100 დონე</Text>
            </View>
            {completedCount >= 100 ? <Text style={styles.check}>✓</Text> : <Text style={styles.progress}>{Math.min(completedCount, 100)}/100</Text>}
          </View>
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
    borderBottomColor: '#E9ECEF',
  },
  backButton: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#F1F3F5', borderWidth: 1,
    justifyContent: 'center', alignItems: 'center',
  },
  backButtonText: { fontSize: 18, fontWeight: 'bold' },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  content: { padding: 20 },
  profileCard: {
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  avatarPlaceholder: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#FFF4E6',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2, borderColor: '#FFD8A8',
  },
  avatarText: { fontSize: 40 },
  titleText: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  subtitleText: { fontSize: 14, color: '#868E96' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 30,
  },
  statBox: {
    width: '48%',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  statIcon: { fontSize: 24, marginBottom: 8 },
  statValue: { fontSize: 22, fontWeight: '800', marginBottom: 2 },
  statLabel: { fontSize: 12, color: '#868E96', fontWeight: '600' },
  achievementsSection: { marginBottom: 20 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15 },
  achievementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  iconBox: {
    width: 50, height: 50, borderRadius: 25,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 15,
  },
  achText: { flex: 1 },
  achTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 2 },
  achDesc: { fontSize: 13, color: '#868E96' },
  check: { fontSize: 18, color: '#40C057', fontWeight: 'bold' },
  progress: { fontSize: 14, color: '#ADB5BD', fontWeight: '600' },
});
