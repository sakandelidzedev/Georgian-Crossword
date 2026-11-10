import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Switch, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { clearAllProgress } from '../utils/storage';
import { useAppStore, loadSettings } from '../store/useAppStore';
import { Themes } from '../theme';

export default function SettingsScreen() {
  const router = useRouter();
  const { currentTheme, isSmartKeyboard, toggleSmartKeyboard, soundEnabled, toggleSound } = useAppStore();
  const activeColors = Themes[currentTheme].colors;

  useEffect(() => {
    loadSettings();
  }, []);

  const handleClearProgress = async () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm("დარწმუნებული ხართ, რომ გსურთ პროგრესის განულება? ეს წაშლის ყველა გახსნილ დონეს, ვარსკვლავს და მონეტას.");
      if (confirmed) {
        await clearAllProgress();
        alert("პროგრესი განულებულია.");
        window.location.href = '/';
      }
    } else {
      Alert.alert(
        "პროგრესის განულება",
        "დარწმუნებული ხართ, რომ გსურთ პროგრესის განულება? ეს წაშლის ყველა გახსნილ დონეს, ვარსკვლავს და მონეტას.",
        [
          { text: "გაუქმება", style: "cancel" },
          { 
            text: "წაშლა", 
            style: "destructive",
            onPress: async () => {
              await clearAllProgress();
              Alert.alert("წარმატება", "პროგრესი განულებულია.", [
                { text: "ოკ", onPress: () => router.replace('/') }
              ]);
            }
          }
        ]
      );
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeColors.background }]}>
      <StatusBar style={currentTheme === 'dark' ? "light" : "dark"} />
      <View style={[styles.header, { backgroundColor: activeColors.headerBackground, borderBottomColor: activeColors.cellBorder }]}>
        <TouchableOpacity style={[styles.backButton, { borderColor: activeColors.cellBorder }]} onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); }}>
          <Text style={[styles.backButtonText, { color: activeColors.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: activeColors.text }]}>პარამეტრები</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>პარამეტრები</Text>
          <View style={[styles.settingRow, { backgroundColor: activeColors.cellBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={[styles.settingLabel, { color: activeColors.text }]}>🔊 ხმოვანი ეფექტები</Text>
            <Switch
              value={soundEnabled}
              onValueChange={toggleSound}
              trackColor={{ false: activeColors.cellBorder, true: activeColors.primary }}
              thumbColor={'#FFFFFF'}
            />
          </View>
          <View style={[styles.settingRow, { backgroundColor: activeColors.cellBackground, borderColor: activeColors.cellBorder, marginTop: 10 }]}>
            <Text style={[styles.settingLabel, { color: activeColors.text }]}>⌨️ ჭკვიანი კლავიატურა</Text>
            <Switch
              value={isSmartKeyboard}
              onValueChange={toggleSmartKeyboard}
              trackColor={{ false: activeColors.cellBorder, true: activeColors.primary }}
              thumbColor={'#FFFFFF'}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>მონაცემები</Text>
          <TouchableOpacity style={styles.dangerButton} onPress={handleClearProgress}>
            <Text style={styles.dangerButtonText}>🗑 პროგრესის განულება</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>შესახებ</Text>
          <View style={[styles.infoBox, { backgroundColor: activeColors.cellBackground, borderColor: activeColors.cellBorder }]}>
            <Text style={[styles.infoText, { color: activeColors.text }]}>ქართული კროსვორდი</Text>
            <Text style={styles.infoSubtext}>ვერსია 1.2.0</Text>
            <TouchableOpacity 
              style={{ marginTop: 15, paddingVertical: 8, paddingHorizontal: 15, backgroundColor: '#E7F5FF', borderRadius: 8 }}
              onPress={() => router.push('/privacy')}
            >
              <Text style={{ color: '#1C7ED6', fontWeight: '600', fontSize: 14 }}>📜 კონფიდენციალურობის პოლიტიკა</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 15,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F3F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DEE2E6',
  },
  backButtonText: {
    color: '#495057',
    fontSize: 20,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#212529',
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#868E96',
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  settingLabel: {
    fontSize: 16,
    color: '#343A40',
    fontWeight: '600',
  },
  dangerButton: {
    backgroundColor: '#FFF5F5',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFC9C9',
    flexDirection: 'row',
    alignItems: 'center',
  },
  dangerButtonText: {
    color: '#FA5252',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#343A40',
    marginBottom: 5,
  },
  infoSubtext: {
    fontSize: 14,
    color: '#ADB5BD',
  },
});
