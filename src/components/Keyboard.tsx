import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { Themes } from '../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { playClick } from '../utils/audio';

const KEYBOARD_ROWS = [
  ['ქ','წ','ე','რ','ტ','ყ','უ','ი','ო','პ'],
  ['ა','ს','დ','ფ','გ','ჰ','ჯ','კ','ლ'],
  ['ზ','ხ','ც','ვ','ბ','ნ','მ'],
  ['ჭ','ღ','შ','ჩ','ძ','ჟ','თ']
];

interface KeyButtonProps {
  letter: string;
  isAllowed: boolean;
  theme: any;
  keyWidth: number;
  onKeyPress: (key: string) => void;
}

const KeyButton = React.memo(({ letter, isAllowed, theme, keyWidth, onKeyPress }: KeyButtonProps) => {
  if (!isAllowed) {
    return (
      <View style={[styles.key, styles.disabledKey, { width: keyWidth, backgroundColor: theme.keyboardBackground }]}>
        <Text style={[styles.keyText, styles.disabledText]}>{letter}</Text>
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.key, { width: keyWidth, backgroundColor: theme.keyBackground }]}
      onPress={() => {
        playClick();
        onKeyPress(letter);
      }}
    >
      <Text style={[styles.keyText, { color: theme.keyText }]}>{letter}</Text>
    </TouchableOpacity>
  );
});

interface KeyboardProps {
  onKeyPress: (key: string) => void;
  onBackspace: () => void;
  allowedLetters?: Set<string>;
  bombedLetters?: Set<string>;
}

function Keyboard({ onKeyPress, onBackspace, allowedLetters, bombedLetters }: KeyboardProps) {
  const { isSmartKeyboard, currentTheme } = useAppStore();
  const theme = Themes[currentTheme].colors;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const effectiveWidth = Math.min(width, 500);
  const keyWidth = Math.max(28, Math.floor((effectiveWidth - 20) / 10) - 4);

  return (
    <View style={[styles.container, { backgroundColor: theme.keyboardBackground, borderColor: theme.cellBorder, paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.innerWrapper}>
        {KEYBOARD_ROWS.map((row, i) => (
          <View key={i} style={styles.row}>
            {row.map((letter) => {
              const isBombed = bombedLetters && bombedLetters.has(letter);
              const isAllowed = !isBombed && (!isSmartKeyboard || !allowedLetters || allowedLetters.has(letter));
              return (
                <KeyButton
                  key={letter}
                  letter={letter}
                  isAllowed={isAllowed}
                  theme={theme}
                  keyWidth={keyWidth}
                  onKeyPress={onKeyPress}
                />
              );
            })}
            {i === KEYBOARD_ROWS.length - 1 && (
              <TouchableOpacity 
                style={[styles.backspaceKey, { width: keyWidth * 2, backgroundColor: theme.keyBackground }]} 
                onPress={() => {
                  playClick();
                  onBackspace();
                }}
              >
                <Text style={[styles.backspaceText, { color: theme.keyText }]}>⌫</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

export default React.memo(Keyboard);

const styles = StyleSheet.create({
  container: {
    paddingTop: 10,
    backgroundColor: '#E9ECEF',
    borderTopWidth: 1,
    borderColor: '#DEE2E6',
    alignItems: 'center',
  },
  innerWrapper: {
    width: '100%',
    maxWidth: 500,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 8,
  },
  key: {
    height: 45,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 2,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
  },
  disabledKey: {
    backgroundColor: '#E9ECEF',
    elevation: 0,
    shadowOpacity: 0,
  },
  keyText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212529',
  },
  disabledText: {
    color: '#ADB5BD',
  },
  backspaceKey: {
    height: 45,
    backgroundColor: '#868E96',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 2,
  },
  backspaceText: {
    fontSize: 16,
    color: '#FFFFFF',
  }
});
