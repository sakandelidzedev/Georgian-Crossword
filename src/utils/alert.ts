import { Alert, Platform } from 'react-native';

export const showAlert = (title: string, message?: string, onOk?: () => void) => {
  if (Platform.OS === 'web') {
    const fullMsg = message ? `${title}\n${message}` : title;
    if (typeof window !== 'undefined' && window.alert) {
      window.alert(fullMsg);
    }
    if (onOk) onOk();
  } else {
    Alert.alert(title, message, onOk ? [{ text: 'კარგი', onPress: onOk }] : undefined);
  }
};

export const showConfirm = (
  title: string,
  message: string,
  onConfirm: () => void,
  confirmText: string = 'დიახ',
  cancelText: string = 'გაუქმება'
) => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm) {
      if (window.confirm(`${title}\n${message}`)) {
        onConfirm();
      }
    } else {
      onConfirm();
    }
  } else {
    Alert.alert(title, message, [
      { text: cancelText, style: 'cancel' },
      { text: confirmText, onPress: onConfirm },
    ]);
  }
};
