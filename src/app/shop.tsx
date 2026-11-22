import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppStore } from '../store/useAppStore';
import { Themes, ThemeId, isDarkThemeId } from '../theme';
import { getCoins, setCoins as updateCoinsStorage, getStreakFreezes, setStreakFreezes, getSkipPasses, setSkipPasses } from '../utils/storage';
import * as Haptics from 'expo-haptics';
import { showAlert, showConfirm } from '../utils/alert';

export default function ShopScreen() {
  const router = useRouter();
  const { currentTheme, unlockedThemes, setTheme, unlockTheme } = useAppStore();
  const [coins, setCoins] = useState(0);
  const [streakFreezes, setStreakFreezesCount] = useState(0);
  const [skipPasses, setSkipPassesCount] = useState(0);

  useEffect(() => {
    getCoins().then(c => setCoins(c));
    getStreakFreezes().then(f => setStreakFreezesCount(f));
    getSkipPasses().then(s => setSkipPassesCount(s));
  }, []);

  const handleBuyStreakFreeze = async () => {
    const FREEZE_PRICE = 100;
    if (streakFreezes >= 2) {
      showAlert("სერიის დამცავი", "თქვენ უკვე გაქვთ მაქსიმალური რაოდენობა (2 დამცავი)!");
      return;
    }
    if (coins < FREEZE_PRICE) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showAlert("არასაკმარისი მონეტა", `სერიის დამცავის საყიდლად გჭირდებათ ${FREEZE_PRICE} მონეტა.`);
      return;
    }

    const buy = async () => {
      const newCoins = coins - FREEZE_PRICE;
      const newCount = streakFreezes + 1;
      setCoins(newCoins);
      setStreakFreezesCount(newCount);
      await updateCoinsStorage(newCoins);
      await setStreakFreezes(newCount);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showAlert("წარმატება", "გილოცავთ! სერიის დამცავი წარმატებით შეიძინეთ 🛡️");
    };

    showConfirm(
      "სერიის დამცავი",
      "გსურთ შეიძინოთ სერიის დამცავი 100 მონეტად? ის გადაარჩენს თქვენს სერიას, თუ თამაშს 1 დღე გამოტოვებთ.",
      buy,
      "ყიდვა",
      "არა"
    );
  };

  const handleBuySkipPass = async () => {
    const SKIP_PRICE = 30;
    if (coins < SKIP_PRICE) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showAlert("არასაკმარისი მონეტა", `გამოტოვების ბილეთისთვის გჭირდებათ ${SKIP_PRICE} მონეტა.`);
      return;
    }

    const buy = async () => {
      const newCoins = coins - SKIP_PRICE;
      const newCount = skipPasses + 1;
      setCoins(newCoins);
      setSkipPassesCount(newCount);
      await updateCoinsStorage(newCoins);
      await setSkipPasses(newCount);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showAlert("წარმატება", "დონის გამოტოვების ბილეთი წარმატებით შეიძინეთ ⏩");
    };

    showConfirm(
      "გამოტოვების ბილეთი",
      "გსურთ შეიძინოთ დონის გამოტოვების ბილეთი 30 მონეტად? ის დაგეხმარებათ გადალახოთ ნებისმიერი რთული დონე.",
      buy,
      "ყიდვა",
      "არა"
    );
  };

  const handleThemePress = async (themeId: ThemeId) => {
    const theme = Themes[themeId];
    const isUnlocked = unlockedThemes.includes(themeId);

    if (isUnlocked) {
      setTheme(themeId);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      if (coins >= theme.price) {
        const purchase = async () => {
          const newCoins = coins - theme.price;
          setCoins(newCoins);
          await updateCoinsStorage(newCoins);
          unlockTheme(themeId);
          setTheme(themeId);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        };
        
        showConfirm(
          "ყიდვა",
          `გსურთ იყიდოთ "${theme.name}" ${theme.price} მონეტად?`,
          purchase,
          "ყიდვა",
          "არა"
        );
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        showAlert("არასაკმარისი მონეტა", `ამ თემის საყიდლად გჭირდებათ ${theme.price} მონეტა.`);
      }
    }
  };

  const activeColors = Themes[currentTheme].colors;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={isDarkThemeId(currentTheme) ? "light" : "dark"} />
      
      <View style={[styles.header, { backgroundColor: activeColors.headerBackground }]}>
        <TouchableOpacity style={[styles.backButton, { borderColor: activeColors.cellBorder }]} onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }}>
          <Text style={[styles.backButtonText, { color: activeColors.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: activeColors.text }]}>მაღაზია</Text>
        <View style={styles.coinBadge}>
          <Text style={styles.coinIcon}>💰</Text>
          <Text style={styles.coinText}>{coins}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.sectionTitle, { color: activeColors.text }]}>🛡️ ბუსტერები და ინვენტარი</Text>
        
        <View style={[styles.itemCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
          <View style={styles.itemIconBox}>
            <Text style={{ fontSize: 30 }}>🛡️</Text>
          </View>
          <View style={styles.itemInfo}>
            <Text style={[styles.itemName, { color: activeColors.text }]}>სერიის დამცავი (Streak Freeze)</Text>
            <Text style={styles.itemDesc}>ავტომატურად გადაარჩენს შენს სერიას, თუ 1 დღეს გამოტოვებ!</Text>
            <Text style={[styles.itemStock, { color: activeColors.primary }]}>მარაგში გაქვთ: {streakFreezes}/2</Text>
          </View>
          <TouchableOpacity 
            style={[styles.buyBtn, { backgroundColor: streakFreezes >= 2 ? '#CED4DA' : '#40C057' }]}
            onPress={handleBuyStreakFreeze}
            disabled={streakFreezes >= 2}
          >
            <Text style={styles.buyBtnText}>{streakFreezes >= 2 ? 'სავსეა' : '100 💰'}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.itemCard, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder, marginTop: 10 }]}>
          <View style={styles.itemIconBox}>
            <Text style={{ fontSize: 30 }}>⏩</Text>
          </View>
          <View style={styles.itemInfo}>
            <Text style={[styles.itemName, { color: activeColors.text }]}>დონის გამოტოვება (Skip Pass)</Text>
            <Text style={styles.itemDesc}>გეხმარებათ გადალახოთ ნებისმიერი რთული დონე და გახსნათ შემდეგი!</Text>
            <Text style={[styles.itemStock, { color: activeColors.primary }]}>მარაგში გაქვთ: {skipPasses}</Text>
          </View>
          <TouchableOpacity 
            style={[styles.buyBtn, { backgroundColor: '#228BE6' }]}
            onPress={handleBuySkipPass}
          >
            <Text style={styles.buyBtnText}>30 💰</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { color: activeColors.text, marginTop: 25 }]}>🎨 ფერები და თემები</Text>
        
        <View style={styles.themesGrid}>
          {(Object.keys(Themes) as ThemeId[]).map(themeId => {
            const theme = Themes[themeId];
            const isUnlocked = unlockedThemes.includes(themeId);
            const isSelected = currentTheme === themeId;

            return (
              <TouchableOpacity 
                key={themeId} 
                style={[
                  styles.themeCard, 
                  { 
                    backgroundColor: theme.colors.headerBackground,
                    borderColor: isSelected ? theme.colors.primary : theme.colors.cellBorder,
                    borderWidth: isSelected ? 3 : 1
                  }
                ]}
                onPress={() => handleThemePress(themeId)}
              >
                <Text style={styles.themeIcon}>{theme.icon}</Text>
                <Text style={[styles.themeName, { color: theme.colors.text }]}>{theme.name}</Text>
                
                <View style={styles.themeStatus}>
                  {isSelected ? (
                    <Text style={[styles.statusText, { color: theme.colors.primary, fontWeight: 'bold' }]}>არჩეული</Text>
                  ) : isUnlocked ? (
                    <Text style={[styles.statusText, { color: theme.colors.text }]}>გახსნილი</Text>
                  ) : (
                    <Text style={[styles.statusText, { color: themeId === 'dark' ? '#FF8787' : '#E03131', fontWeight: '800' }]}>🔒 {theme.price} 💰</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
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
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  backButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9DB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F0E68C',
  },
  coinIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  coinText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#D4AF37',
  },
  content: {
    padding: 20,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 15,
  },
  themesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  themeCard: {
    width: '48%',
    borderRadius: 16,
    padding: 15,
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  themeIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  themeName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
    textAlign: 'center',
  },
  themeStatus: {
    backgroundColor: 'rgba(255,255,255,0.5)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  itemIconBox: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFF4E6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
    marginRight: 10,
  },
  itemName: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 3,
  },
  itemDesc: {
    fontSize: 12,
    color: '#868E96',
    marginBottom: 4,
  },
  itemStock: {
    fontSize: 12,
    fontWeight: '700',
  },
  buyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
});
