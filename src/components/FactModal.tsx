import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { Themes } from '../theme';

interface FactModalProps {
  visible: boolean;
  word: string;
  clue: string;
  fact?: string;
  onClose: () => void;
}

export default function FactModal({ visible, word, clue, fact, onClose }: FactModalProps) {
  const { currentTheme } = useAppStore();
  const activeColors = Themes[currentTheme].colors;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: activeColors.headerBackground, borderColor: activeColors.cellBorder }]}>
          
          <View style={styles.header}>
            <Text style={styles.icon}>💡</Text>
            <Text style={[styles.title, { color: activeColors.text }]}>იცით თუ არა?</Text>
          </View>
          
          <View style={[styles.wordContainer, { backgroundColor: activeColors.cellBackground }]}>
            <Text style={[styles.word, { color: activeColors.text }]}>{word}</Text>
            <Text style={styles.clue}>{clue}</Text>
          </View>
          
          {fact ? (
            <Text style={[styles.factText, { color: activeColors.text }]}>{fact}</Text>
          ) : (
            <Text style={[styles.factText, { color: '#868E96', fontStyle: 'italic' }]}>ამ სიტყვის შესახებ დამატებითი ფაქტი ჯერ არ მოგვეპოვება.</Text>
          )}
          
          <TouchableOpacity 
            style={[styles.closeButton, { backgroundColor: activeColors.primary }]}
            onPress={onClose}
          >
            <Text style={styles.closeButtonText}>დახურვა</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  modalContainer: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  icon: {
    fontSize: 48,
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
  },
  wordContainer: {
    width: '100%',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  word: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  clue: {
    fontSize: 14,
    color: '#868E96',
    textAlign: 'center',
  },
  factText: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 24,
  },
  closeButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  closeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
