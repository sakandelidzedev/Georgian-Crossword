import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { Themes } from '../theme';
import { getLevelStars, getWordleState, WordleState } from '../utils/storage';

interface DailyArchiveModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectDailyCrossword: (dateStr: string) => void;
  onSelectDailyWordle: (dateStr: string) => void;
}

interface DayItem {
  dateStr: string;
  dayLabel: string;
  isToday: boolean;
  crosswordStars: number;
  wordleState: WordleState | null;
}

const GEORGIAN_DAYS = ['კვირა', 'ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი'];
const GEORGIAN_MONTHS = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];

export default function DailyArchiveModal({
  visible,
  onClose,
  onSelectDailyCrossword,
  onSelectDailyWordle,
}: DailyArchiveModalProps) {
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;

  const [days, setDays] = useState<DayItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!visible) return;

    const loadArchive = async () => {
      setLoading(true);
      const starsMap = await getLevelStars();

      const items: DayItem[] = [];
      const now = new Date();

      // Show past 14 days
      for (let i = 0; i < 14; i++) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);

        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${day}`;

        const isToday = i === 0;
        const isYesterday = i === 1;

        let dayLabel = `${GEORGIAN_DAYS[d.getDay()]}, ${d.getDate()} ${GEORGIAN_MONTHS[d.getMonth()]}`;
        if (isToday) dayLabel = `დღეს • ${dayLabel}`;
        else if (isYesterday) dayLabel = `გუშინ • ${dayLabel}`;

        const crosswordStars = starsMap[`daily-${dateStr}`] || 0;
        const wordleState = await getWordleState(dateStr);

        items.push({
          dateStr,
          dayLabel,
          isToday,
          crosswordStars,
          wordleState,
        });
      }

      setDays(items);
      setLoading(false);
    };

    loadArchive();
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
          
          {/* HEADER */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: activeColors.text }]}>📅 დღიური თამაშების არქივი</Text>
              <Text style={styles.subtitle}>ითამაშე გასული 14 დღის კროსვორდები და Wordle</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* LIST */}
          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {days.map((item) => (
              <View 
                key={item.dateStr} 
                style={[
                  styles.dayCard, 
                  { 
                    backgroundColor: item.isToday ? activeColors.cellBackground : activeColors.background,
                    borderColor: item.isToday ? activeColors.primary : activeColors.cellBorder,
                    borderWidth: item.isToday ? 2 : 1
                  }
                ]}
              >
                <View style={styles.dayInfo}>
                  <Text style={[styles.dayLabel, { color: activeColors.text, fontWeight: item.isToday ? 'bold' : '600' }]}>
                    {item.dayLabel}
                  </Text>
                  <Text style={styles.dateSubtext}>{item.dateStr}</Text>
                </View>

                <View style={styles.actionsRow}>
                  {/* CROSSWORD BUTTON */}
                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      item.crosswordStars > 0 ? styles.actionBtnDone : { backgroundColor: activeColors.primary }
                    ]}
                    onPress={() => {
                      onClose();
                      onSelectDailyCrossword(item.dateStr);
                    }}
                  >
                    <Text style={styles.actionBtnText}>
                      {item.crosswordStars > 0 ? `⭐ ${item.crosswordStars}` : '🧩 კროსვორდი'}
                    </Text>
                  </TouchableOpacity>

                  {/* WORDLE BUTTON */}
                  <TouchableOpacity
                    style={[
                      styles.actionBtn,
                      item.wordleState?.isOver
                        ? (item.wordleState.isWon ? styles.actionBtnDone : styles.actionBtnLost)
                        : { backgroundColor: '#2B8A3E' }
                    ]}
                    onPress={() => {
                      onClose();
                      onSelectDailyWordle(item.dateStr);
                    }}
                  >
                    <Text style={styles.actionBtnText}>
                      {item.wordleState?.isOver
                        ? (item.wordleState.isWon ? '🟩 მოგებული' : '❌ წაგებული')
                        : '🟩 Wordle'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>

        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    maxHeight: '85%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    color: '#868E96',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F3F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    fontSize: 16,
    color: '#495057',
    fontWeight: 'bold',
  },
  list: {
    paddingBottom: 20,
  },
  dayCard: {
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
  },
  dayInfo: {
    marginBottom: 10,
  },
  dayLabel: {
    fontSize: 15,
  },
  dateSubtext: {
    fontSize: 11,
    color: '#ADB5BD',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnDone: {
    backgroundColor: '#EBFBEE',
    borderWidth: 1,
    borderColor: '#40C057',
  },
  actionBtnLost: {
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FA5252',
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
