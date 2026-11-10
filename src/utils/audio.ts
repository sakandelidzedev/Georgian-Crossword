import { Audio } from 'expo-av';
import { Platform } from 'react-native';
import { useAppStore } from '../store/useAppStore';

let clickSound: Audio.Sound | null = null;
let correctSound: Audio.Sound | null = null;
let winSound: Audio.Sound | null = null;

export const initAudio = async () => {
  try {
    if (Platform.OS !== 'web') {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });
    }

    const { sound: click } = await Audio.Sound.createAsync(
      require('../../assets/audio/click.wav')
    );
    clickSound = click;

    const { sound: correct } = await Audio.Sound.createAsync(
      require('../../assets/audio/correct.wav')
    );
    correctSound = correct;

    const { sound: win } = await Audio.Sound.createAsync(
      require('../../assets/audio/win.wav')
    );
    winSound = win;
  } catch (error) {
    console.error('Failed to initialize audio', error);
  }
};

export const playClick = async () => {
  if (!useAppStore.getState().soundEnabled) return;
  try {
    if (clickSound) {
      await clickSound.replayAsync();
    }
  } catch (e) {
    // ignore
  }
};

export const playCorrectWord = async () => {
  if (!useAppStore.getState().soundEnabled) return;
  try {
    if (correctSound) {
      await correctSound.replayAsync();
    }
  } catch (e) {
    // ignore
  }
};

export const playLevelWin = async () => {
  if (!useAppStore.getState().soundEnabled) return;
  try {
    if (winSound) {
      await winSound.replayAsync();
    }
  } catch (e) {
    // ignore
  }
};

export const unloadAudio = async () => {
  if (clickSound) await clickSound.unloadAsync();
  if (correctSound) await correctSound.unloadAsync();
  if (winSound) await winSound.unloadAsync();
};
