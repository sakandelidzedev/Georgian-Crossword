import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const setupDailyNotification = async () => {
  if (Platform.OS === 'web') return;

  try {
    const settings = await Notifications.getPermissionsAsync();
    let isGranted = (settings as any).granted || (settings as any).status === 'granted';

    if (!isGranted) {
      const requested = await Notifications.requestPermissionsAsync();
      isGranted = (requested as any).granted || (requested as any).status === 'granted';
    }

    if (!isGranted) {
      return;
    }

    // Cancel existing scheduled notifications to avoid duplicates
    await Notifications.cancelAllScheduledNotificationsAsync();

    // Schedule daily notification at 19:00 (7:00 PM) with backwards & forwards compatible trigger
    const trigger: any = (Notifications as any).SchedulableTriggerInputTypes?.DAILY
      ? {
          type: (Notifications as any).SchedulableTriggerInputTypes.DAILY,
          hour: 19,
          minute: 0,
        }
      : {
          hour: 19,
          minute: 0,
          repeats: true,
        };

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '⭐ დღის კროსვორდი მზადაა! 🎁',
        body: 'შემოდი, ამოხსენი დღევანდელი კროსვორდი და მიიღე 50 მონეტა!',
        sound: true,
      },
      trigger,
    });
  } catch (error) {
    console.error("Error setting up daily notifications", error);
  }
};
