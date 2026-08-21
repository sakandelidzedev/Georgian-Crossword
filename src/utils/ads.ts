import { InterstitialAd, RewardedAd, TestIds, AdEventType, RewardedAdEventType } from 'react-native-google-mobile-ads';
import { Platform } from 'react-native';

export { AdEventType, RewardedAdEventType };

// Use test IDs for development
const interstitialAdUnitId = __DEV__ ? TestIds.INTERSTITIAL : (Platform.OS === 'ios' ? 'ca-app-pub-8653699399884825/4983503982' : 'ca-app-pub-8653699399884825/2573077035');
const rewardedAdUnitId = __DEV__ ? TestIds.REWARDED : (Platform.OS === 'ios' ? 'ca-app-pub-8653699399884825/2357340646' : 'ca-app-pub-8653699399884825/4133570717');
export const bannerAdUnitId = __DEV__ ? TestIds.BANNER : (Platform.OS === 'ios' ? 'ca-app-pub-8653699399884825/6871300728' : 'ca-app-pub-8653699399884825/3611394753');

export let interstitial: any = null;
export let rewarded: any = null;

let isInitialized = false;

import mobileAds from 'react-native-google-mobile-ads';
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';

export const initializeAds = async () => {
  try {
    if (Platform.OS === 'ios') {
      await requestTrackingPermissionsAsync();
    }
    await mobileAds().initialize();
    isInitialized = true;

    interstitial = InterstitialAd.createForAdRequest(interstitialAdUnitId, {
      keywords: ['crossword', 'puzzle', 'game'],
    });

    rewarded = RewardedAd.createForAdRequest(rewardedAdUnitId, {
      keywords: ['crossword', 'puzzle', 'game'],
    });

    loadAds();
  } catch (error) {
    console.error("Ads initialization failed", error);
  }
};

export const loadAds = () => {
  if (!isInitialized) return;
  if (interstitial && !interstitial.loaded) {
    interstitial.load();
  }
  if (rewarded && !rewarded.loaded) {
    rewarded.load();
  }
};
