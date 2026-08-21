import React, { useState, useEffect } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Onboarding() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const checkFirstLaunch = async () => {
      const hasLaunched = await AsyncStorage.getItem('@crossword_has_launched');
      if (!hasLaunched) {
        setVisible(true);
      }
    };
    checkFirstLaunch();
  }, []);

  const handleFinish = async () => {
    setVisible(false);
    await AsyncStorage.setItem('@crossword_has_launched', 'true');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>მოგესალმებით! 👋</Text>
          <Text style={styles.text}>
            ეს არის ქართული კროსვორდის აპლიკაცია. თამაშის წესები მარტივია:
          </Text>
          <View style={styles.list}>
            <Text style={styles.listItem}>• აირჩიეთ უჯრა და ჩაწერეთ შესაბამისი ასო</Text>
            <Text style={styles.listItem}>• გამოიყენეთ 💡 მინიშნება თუ გაიჭედეთ</Text>
            <Text style={styles.listItem}>• გამოიყენეთ 🔎 შემოწმება შეცდომების სანახავად</Text>
            <Text style={styles.listItem}>• ყოველდღიური კროსვორდის ამოხსნით მიიღებთ 50 მონეტას!</Text>
          </View>
          <TouchableOpacity style={styles.button} onPress={handleFinish}>
            <Text style={styles.buttonText}>დაწყება</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 30,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 12,
    color: '#212529',
    textAlign: 'center',
  },
  text: {
    fontSize: 16,
    color: '#495057',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 22,
  },
  list: {
    marginBottom: 24,
  },
  listItem: {
    fontSize: 15,
    color: '#343A40',
    marginBottom: 12,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#3B5BDB',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
