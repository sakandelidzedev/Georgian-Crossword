import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function PrivacyPolicyScreen() {
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/settings');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={handleBack}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>კონფიდენციალურობა</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>კონფიდენციალურობის პოლიტიკა</Text>
        <Text style={styles.date}>ბოლო განახლება: 2026 წლის 22 ივლისი</Text>

        <Text style={styles.paragraph}>
          აპლიკაცია „ქართული კროსვორდი“ პატივს სცემს თქვენს კონფიდენციალურობას. ეს პოლიტიკა განმარტავს, თუ რა მონაცემები გამოიყენება აპლიკაციაში.
        </Text>

        <Text style={styles.subheading}>1. მონაცემთა შეგროვება და შენახვა</Text>
        <Text style={styles.paragraph}>
          • აპლიკაცია არ ითხოვს რეგისტრაციას და არ აგროვებს თქვენს პირად მონაცემებს (სახელი, ელფოსტა, ტელეფონის ნომერი).{"\n"}
          • თამაშის პროგრესი, გახსნილი დონეები, ვარსკვლავები და მონეტები ინახება მხოლოდ ლოკალურად თქვენს მოწყობილობაზე (AsyncStorage).
        </Text>

        <Text style={styles.subheading}>2. სარეკლამო სერვისები (Google AdMob)</Text>
        <Text style={styles.paragraph}>
          აპლიკაციაში ინტეგრირებულია Google AdMob სარეკლამო ქსელი. სარეკლამო სერვისმა შესაძლოა გამოიყენოს მოწყობილობის ანონიმური იდენტიფიკატორები შესაბამისი რეკლამების საჩვენებლად. Google-ის კონფიდენციალურობის პოლიტიკის სანახავად ეწვიეთ Google Safety Center-ს.
        </Text>

        <Text style={styles.subheading}>3. ლოკალური შეტყობინებები</Text>
        <Text style={styles.paragraph}>
          აპლიკაცია შესაძლოა იყენებდეს ლოკალურ შეტყობინებებს თქვენს მოწყობილობაზე ყოველდღიური კროსვორდის შეხსენებისთვის. შეტყობინებების გათიშვა შეგიძლიათ ნებისმიერ დროს მოწყობილობის პარამეტრებიდან.
        </Text>

        <Text style={styles.subheading}>4. ცვლილებები პოლიტიკაში</Text>
        <Text style={styles.paragraph}>
          კონფიდენციალურობის პოლიტიკა შესაძლოა პერიოდულად განახლდეს. ნებისმიერი ცვლილება აისახება ამ გვერდზე.
        </Text>

        <Text style={styles.subheading}>5. კონტაქტი</Text>
        <Text style={styles.paragraph}>
          თუ გაქვთ შეკითხვები კონფიდენციალურობის პოლიტიკასთან დაკავშირებით, დაგვიკავშირდით ელფოსტაზე: info@twincode.ge
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
    fontSize: 18,
    fontWeight: '800',
    color: '#212529',
  },
  content: {
    padding: 20,
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#212529',
    marginBottom: 5,
  },
  date: {
    fontSize: 12,
    color: '#868E96',
    marginBottom: 20,
  },
  subheading: {
    fontSize: 16,
    fontWeight: '700',
    color: '#343A40',
    marginTop: 15,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 14,
    color: '#495057',
    lineHeight: 22,
    marginBottom: 10,
  },
});
