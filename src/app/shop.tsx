import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppStore } from '../store/useAppStore';
import { Themes, ThemeId } from '../theme';
import { getCoins, setCoins as updateCoinsStorage } from '../utils/storage';
import * as Haptics from 'expo-haptics';

export default function ShopScreen() {
  const router = useRouter();
  const { currentTheme, unlockedThemes, setTheme, unlockTheme } = useAppStore();
  const [coins, setCoins] = useState(0);

  useEffect(() => {
    getCoins().then(c => setCoins(c));
  }, []);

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
        
        if (Platform.OS === 'web') {
          if (window.confirm(`გსურთ იყიდოთ "${theme.name}" ${theme.price} მონეტად?`)) {
            purchase();
          }
        } else {
          Alert.alert(
            "ყიდვა",
            `გსურთ იყიდოთ "${theme.name}" ${theme.price} მონეტად?`,
            [
              { text: "არა", style: "cancel" },
              { 
                text: "ყიდვა", 
                onPress: purchase
              }
            ]
          );
        }
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        if (Platform.OS === 'web') {
          window.alert(`ამ თემის საყიდლად გჭირდებათ ${theme.price} მონეტა.`);
        } else {
          Alert.alert("არასაკმარისი მონეტა", `ამ თემის საყიდლად გჭირდებათ ${theme.price} მონეტა.`);
        }
      }
    }
  };

  const activeColors = Themes[currentTheme].colors;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={currentTheme === 'dark' ? "light" : "dark"} />
      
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
        <Text style={[styles.sectionTitle, { color: activeColors.text }]}>🎨 ფერები და თემები</Text>
        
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
                    <Text style={[styles.statusText, { color: '#FA5252' }]}>🔒 {theme.price} 💰</Text>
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
    paddingTop: 50,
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
});
