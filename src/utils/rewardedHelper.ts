import * as Haptics from 'expo-haptics';
import { rewarded, RewardedAdEventType, AdEventType } from './ads';
import { showAlert } from './alert';

export function showRewardedAd(onEarned: () => Promise<void> | void) {
  if (rewarded && rewarded.loaded) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    let unsubscribeEarned: (() => void) | null = null;
    let unsubscribeClosed: (() => void) | null = null;

    const cleanup = () => {
      if (typeof unsubscribeEarned === 'function') {
        unsubscribeEarned();
        unsubscribeEarned = null;
      }
      if (typeof unsubscribeClosed === 'function') {
        unsubscribeClosed();
        unsubscribeClosed = null;
      }
    };

    const earnedEventType =
      (RewardedAdEventType && RewardedAdEventType.EARNED_REWARD) || 'rewarded_earned_reward';
    const closedEventType = (AdEventType && AdEventType.CLOSED) || 'closed';

    unsubscribeEarned =
      rewarded?.addAdEventListener(earnedEventType as any, async () => {
        try {
          await onEarned();
        } catch (e) {
          console.error('Error handling rewarded ad callback:', e);
        }
      }) || null;

    unsubscribeClosed =
      rewarded?.addAdEventListener(closedEventType as any, () => {
        try {
          rewarded?.load();
        } catch (e) {}
        cleanup();
      }) || null;

    try {
      rewarded?.show();
    } catch (error) {
      console.error('Error showing rewarded ad:', error);
      showAlert('შეცდომა', 'შეცდომა რეკლამის გაშვებისას. სცადეთ მოგვიანებით.');
      cleanup();
    }
  } else {
    showAlert('ყურადღება', 'რეკლამა ჯერ არ ჩატვირთულა. სცადეთ რამდენიმე წამში...');
    try {
      rewarded?.load();
    } catch (e) {}
  }
}
