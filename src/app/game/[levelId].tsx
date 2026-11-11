import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, Share, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import CrosswordGrid from '../../components/CrosswordGrid';
import Keyboard from '../../components/Keyboard';
import { getAllLevels, getDailyLevel, getLevelById, CrosswordWord, CrosswordLevel } from '../../data/crosswords';
import { unlockLevel, saveLevelStars, getCoins, setCoins as updateCoinsStorage, getLevelStars, getSavedBoardState, saveBoardState, getSavedTime, saveTime, updateStats } from '../../utils/storage';
import { useAppStore } from '../../store/useAppStore';
import { Themes } from '../../theme';
import * as Haptics from 'expo-haptics';
import { interstitial, AdEventType } from '../../utils/ads';
import ConfettiCannon from 'react-native-confetti-cannon';
import { playCorrectWord, playLevelWin } from '../../utils/audio';
import FactModal from '../../components/FactModal';
import { DICTIONARY } from '../../data/dictionary';
import { updateQuestProgress } from '../../utils/quests';
import { showAlert } from '../../utils/alert';
import ShareCardModal from '../../components/ShareCardModal';

const GEORGIAN_CHARS = 'აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ';
const GEORGIAN_LETTERS_SET = new Set(GEORGIAN_CHARS.split(''));

const EN_TO_KA: Record<string, string> = {
  a: 'ა', b: 'ბ', g: 'გ', d: 'დ', e: 'ე', v: 'ვ', z: 'ზ', t: 'თ', i: 'ი',
  k: 'კ', l: 'ლ', m: 'მ', n: 'ნ', o: 'ო', p: 'პ', j: 'ჟ', r: 'რ', s: 'ს',
  u: 'უ', f: 'ფ', q: 'ქ', y: 'ყ', c: 'ც', w: 'წ', x: 'ხ', h: 'ჰ',
  R: 'ღ', S: 'შ', C: 'ჩ', Z: 'ძ', T: 'თ', W: 'ჭ', J: 'ჟ'
};
export default function GameScreen() {
  const { levelId } = useLocalSearchParams();
  const router = useRouter();
  const { currentTheme } = useAppStore();
  const theme = Themes[currentTheme].colors;
  
  const allLevels = useMemo(() => getAllLevels(), []);
  
  const [level, setLevel] = useState<CrosswordLevel>(() => {
    if (typeof levelId === 'string') {
      if (levelId.startsWith('daily-')) {
        const dateStr = levelId.replace('daily-', '');
        return getDailyLevel(dateStr);
      }
      return getLevelById(levelId) || allLevels[0];
    }
    return allLevels[0];
  });

  useEffect(() => {
    if (typeof levelId === 'string') {
      if (levelId.startsWith('daily-')) {
        const dateStr = levelId.replace('daily-', '');
        setLevel(getDailyLevel(dateStr));
      } else {
        const found = getLevelById(levelId);
        if (found) setLevel(found);
      }
    }
  }, [levelId]);

  const [userInputs, setUserInputs] = useState<Record<string, string>>({});
  const [selectedCell, setSelectedCell] = useState<{ row: number, col: number } | null>(null);
  const [selectedDirection, setSelectedDirection] = useState<'across' | 'down'>('across');
  const [activeWord, setActiveWord] = useState<CrosswordWord | null>(null);
  const [errorCells, setErrorCells] = useState<Set<string>>(new Set());
  
  const [bombedLetters, setBombedLetters] = useState<Set<string>>(new Set());
  const [zoomScale, setZoomScale] = useState<number>(1);
  const errorCountRef = useRef(0);

  const [timeSeconds, setTimeSeconds] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [showWinModal, setShowWinModal] = useState(false);
  const [showFactModal, setShowFactModal] = useState(false);
  const [factData, setFactData] = useState<{word: string, clue: string, fact?: string} | null>(null);
  const [winData, setWinData] = useState({ stars: 0, coins: 0, time: 0, nextLevelId: '', title: '' });

  const allowedLetters = useMemo(() => {
    const letters = new Set<string>();
    level.words.forEach(w => {
      for (let char of w.word) {
        letters.add(char);
      }
    });
    return letters;
  }, [level]);
  
  const [coins, setCoins] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [comboText, setComboText] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const loadedLevelIdRef = useRef<string | null>(null);

  const completedWords = useMemo(() => {
    const completed = new Set<string>();
    level.words.forEach(word => {
      let allCorrect = true;
      let r = word.row;
      let c = word.col;
      for (let i = 0; i < word.word.length; i++) {
        if (userInputs[`${r}-${c}`] !== word.word[i]) {
          allCorrect = false;
          break;
        }
        if (word.direction === 'across') c++; else r++;
      }
      if (allCorrect) {
        completed.add(word.id);
      }
    });
    return completed;
  }, [level, userInputs]);

  useEffect(() => {
    let isCancelled = false;

    // Reset state immediately for the new level
    loadedLevelIdRef.current = null;
    setUserInputs({});
    setErrorCells(new Set());
    setBombedLetters(new Set());
    setIsWon(false);
    setTimeSeconds(0);
    errorCountRef.current = 0;

    if (level && level.words.length > 0) {
      selectWord(level.words[0]);
    }

    // Build valid cells set and full solution for current level
    const validCells = new Set<string>();
    const fullSolution: Record<string, string> = {};
    level.words.forEach(w => {
      let r = w.row;
      let c = w.col;
      for (let i = 0; i < w.word.length; i++) {
        validCells.add(`${r}-${c}`);
        fullSolution[`${r}-${c}`] = w.word[i];
        if (w.direction === 'across') c++; else r++;
      }
    });
    
    Promise.all([
      getSavedBoardState(level.id),
      getLevelStars(),
      getSavedTime(level.id),
      getCoins()
    ]).then(([savedState, starsMap, savedTime, c]) => {
      if (isCancelled) return;

      const isAlreadyWon = Boolean(starsMap && starsMap[level.id] && starsMap[level.id] > 0);
      let cleanState: Record<string, string> = {};

      if (savedState && Object.keys(savedState).length > 0) {
        for (const [key, val] of Object.entries(savedState)) {
          if (validCells.has(key)) {
            cleanState[key] = val;
          }
        }
      }

      // If level was previously completed, ensure the board is fully restored
      if (isAlreadyWon) {
        const hasAllLetters = Array.from(validCells).every(cellKey => cleanState[cellKey] === fullSolution[cellKey]);
        if (!hasAllLetters) {
          cleanState = { ...fullSolution };
          saveBoardState(level.id, cleanState);
        }
        setIsWon(true);
      }

      setUserInputs(cleanState);
      loadedLevelIdRef.current = level.id;

      if (savedTime > 0) {
        setTimeSeconds(savedTime);
      }
      setCoins(c);

      // Only start timer if level is not yet won
      if (!isAlreadyWon) {
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
          setTimeSeconds(s => s + 1);
        }, 1000);
      }
    });

    return () => {
      isCancelled = true;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [level]);

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (loadedLevelIdRef.current === level.id) {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => {
        saveBoardState(level.id, userInputs);
      }, 300);
    }
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [userInputs, level.id]);

  useEffect(() => {
    if (timeSeconds > 0 && timeSeconds % 5 === 0) {
      saveTime(level.id, timeSeconds);
    }
  }, [timeSeconds, level.id]);

  const isCellLocked = useCallback((r: number, c: number) => {
    if (!completedWords || completedWords.size === 0) return false;
    for (const w of level.words) {
      if (completedWords.has(w.id)) {
        if (w.direction === 'across') {
          if (r === w.row && c >= w.col && c < w.col + w.word.length) return true;
        } else {
          if (c === w.col && r >= w.row && r < w.row + w.word.length) return true;
        }
      }
    }
    return false;
  }, [completedWords, level.words]);

  const selectWord = (word: CrosswordWord) => {
    setActiveWord(word);
    setSelectedDirection(word.direction);
    setBombedLetters(new Set()); // Reset bombed letters for new word
    let firstEmpty = null;
    let r = word.row;
    let c = word.col;
    for (let i = 0; i < word.word.length; i++) {
      if (!userInputs[`${r}-${c}`] || !isCellLocked(r, c)) {
        if (!firstEmpty) firstEmpty = { row: r, col: c };
      }
      if (word.direction === 'across') c++; else r++;
    }
    
    if (firstEmpty) {
      setSelectedCell(firstEmpty);
    } else {
      setSelectedCell({ row: word.row, col: word.col });
    }
  };

  const handleCellSelected = React.useCallback((row: number, col: number) => {
    if (isWon) return;
    if (errorCells.size > 0) setErrorCells(new Set());
    
    if (selectedCell?.row === row && selectedCell?.col === col) {
      const newDir = selectedDirection === 'across' ? 'down' : 'across';
      setSelectedDirection(newDir);
      
      const newWord = level.words.find(w => {
        if (w.direction !== newDir) return false;
        if (w.direction === 'across') return row === w.row && col >= w.col && col < w.col + w.word.length;
        return col === w.col && row >= w.row && row < w.row + w.word.length;
      });
      if (newWord) setActiveWord(newWord);
    } else {
      setSelectedCell({ row, col });
      const wordInDir = level.words.find(w => {
        if (w.direction !== selectedDirection) return false;
        if (w.direction === 'across') return row === w.row && col >= w.col && col < w.col + w.word.length;
        return col === w.col && row >= w.row && row < w.row + w.word.length;
      });
      
      if (wordInDir) {
        setActiveWord(wordInDir);
      } else {
        const otherDir = selectedDirection === 'across' ? 'down' : 'across';
        setSelectedDirection(otherDir);
        const otherWord = level.words.find(w => {
          if (w.direction !== otherDir) return false;
          if (w.direction === 'across') return row === w.row && col >= w.col && col < w.col + w.word.length;
          return col === w.col && row >= w.row && row < w.row + w.word.length;
        });
        if (otherWord) setActiveWord(otherWord);
      }
    }
  }, [isWon, errorCells, selectedCell, selectedDirection, level]);

  const calculateStars = (seconds: number) => {
    if (seconds <= 180) return 3; // Up to 3 minutes for 3 stars
    if (seconds <= 360) return 2; // Up to 6 minutes for 2 stars
    return 1;
  };

  const handleWin = useCallback(async () => {
    setIsWon(true);
    playLevelWin();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (timerRef.current) clearInterval(timerRef.current);

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    saveBoardState(level.id, userInputs);
    
    const stars = calculateStars(timeSeconds);
    const currentIndex = allLevels.findIndex(l => l.id === level.id);
    const oldStarsMap = await getLevelStars();
    const isNewLevel = !oldStarsMap[level.id];

    await saveLevelStars(level.id, stars);
    
    const wasFlawless = errorCountRef.current === 0;
    const wasFast = timeSeconds <= 60;
    await updateStats({ 
      levelsCompleted: 1, 
      totalPlayTime: timeSeconds,
      ...(wasFlawless ? { flawlessWins: 1 } : {}),
      ...(wasFast ? { fastWins: 1 } : {})
    });
    
    // level.id is usually "category-index", e.g., "geography-1"
    const category = level.id.split('-')[0];
    await updateQuestProgress('levels', 1, category);
    await updateQuestProgress('time', timeSeconds);
    
    let coinReward = stars === 3 ? 15 : stars === 2 ? 10 : 5;
    if (level.id.startsWith('daily-')) {
      coinReward = 50;
    }

    let titleEarned = '';
    if (isNewLevel) {
      const newTotal = Object.keys(oldStarsMap).length + 1;
      if (newTotal === 10) titleEarned = '🔍 მაძიებელი';
      else if (newTotal === 50) titleEarned = '🧠 მოაზროვნე';
      else if (newTotal === 100) titleEarned = '🦉 გენიოსი';
      
      if (titleEarned) {
        coinReward += 100; // Bonus for reaching a new rank!
      }
    }

    const newCoins = coins + coinReward;
    setCoins(newCoins);
    await updateCoinsStorage(newCoins);
    
    let nextLevelId = '';
    if (currentIndex < allLevels.length - 1) {
      nextLevelId = allLevels[currentIndex + 1].id;
      await unlockLevel(nextLevelId);
    }
    
    setWinData({ 
      stars, 
      coins: coinReward, 
      time: timeSeconds,
      nextLevelId, 
      title: titleEarned 
    });
    setShowWinModal(true);
  }, [level.id, userInputs, timeSeconds, allLevels, coins]);

  const checkWinCondition = useCallback((newInputs: Record<string, string>) => {
    let allCorrect = true;
    for (const word of level.words) {
      let r = word.row;
      let c = word.col;
      for (let i = 0; i < word.word.length; i++) {
        if (newInputs[`${r}-${c}`] !== word.word[i]) {
          allCorrect = false;
          break;
        }
        if (word.direction === 'across') c++; else r++;
      }
      if (!allCorrect) break;
    }

    if (allCorrect) {
      handleWin();
    }
  }, [level.words, handleWin]);

  const handleKeyPress = useCallback((key: string) => {
    if (!selectedCell || !activeWord || isWon) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (errorCells.size > 0) setErrorCells(new Set());
    
    const keyStr = `${selectedCell.row}-${selectedCell.col}`;
    const locked = isCellLocked(selectedCell.row, selectedCell.col);
    
    let newInputs = userInputs;
    if (!locked) {
      newInputs = { ...userInputs, [keyStr]: key };
      setUserInputs(newInputs);
    }

    let nextRow = selectedCell.row;
    let nextCol = selectedCell.col;
    let foundNext = false;

    if (selectedDirection === 'across') {
      for (let c = nextCol + 1; c < activeWord.col + activeWord.word.length; c++) {
        if (!newInputs[`${nextRow}-${c}`] || !isCellLocked(nextRow, c)) {
          setSelectedCell({ row: nextRow, col: c });
          foundNext = true;
          break;
        }
      }
    } else {
      for (let r = nextRow + 1; r < activeWord.row + activeWord.word.length; r++) {
        if (!newInputs[`${r}-${nextCol}`] || !isCellLocked(r, nextCol)) {
          setSelectedCell({ row: r, col: nextCol });
          foundNext = true;
          break;
        }
      }
    }

    if (!foundNext) {
      let wordComplete = true;
      let r = activeWord.row;
      let c = activeWord.col;
      for (let i = 0; i < activeWord.word.length; i++) {
        if (!newInputs[`${r}-${c}`]) {
          wordComplete = false;
          break;
        }
        if (activeWord.direction === 'across') c++; else r++;
      }

      if (wordComplete) {
        let wordHasError = false;
        const newErrorCells = new Set(errorCells);
        let checkR = activeWord.row;
        let checkC = activeWord.col;
        for (let i = 0; i < activeWord.word.length; i++) {
          const key = `${checkR}-${checkC}`;
          if (newInputs[key] && newInputs[key] !== activeWord.word[i]) {
            newErrorCells.add(key);
            wordHasError = true;
          }
          if (activeWord.direction === 'across') checkC++; else checkR++;
        }

        if (wordHasError) {
          errorCountRef.current++;
          setErrorCells(newErrorCells);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          setCombo(0);
        } else {
          playCorrectWord();
          updateStats({ wordsGuessed: 1 });
          updateQuestProgress('words', 1);
          setCombo(prev => {
            const next = prev + 1;
            if (next >= 2) {
              const titles = ['🔥 x2 შესანიშნავია!', '⚡ x3 ბრწყინვალეა!', '💥 x4 ცეცხლი ხარ!', '🌟 x5 ლეგენდა!'];
              const msg = titles[Math.min(next - 2, titles.length - 1)] + ` (+${next} 💰)`;
              setComboText(msg);
              setTimeout(() => setComboText(null), 2200);

              getCoins().then(async c => {
                const updated = c + next;
                setCoins(updated);
                await updateCoinsStorage(updated);
              });
            }
            return next;
          });
        }

        const nextWord = level.words.find(w => {
          if (w.id === activeWord.id) return false;
          let r = w.row;
          let c = w.col;
          for (let i = 0; i < w.word.length; i++) {
            if (!newInputs[`${r}-${c}`]) return true;
            if (w.direction === 'across') c++; else r++;
          }
          return false;
        });
        
        if (nextWord) {
          setActiveWord(nextWord);
          setSelectedDirection(nextWord.direction);
          setBombedLetters(new Set());
          let r = nextWord.row;
          let c = nextWord.col;
          for (let i = 0; i < nextWord.word.length; i++) {
            if (!newInputs[`${r}-${c}`]) {
              setSelectedCell({ row: r, col: c });
              break;
            }
            if (nextWord.direction === 'across') c++; else r++;
          }
        }
      }
    }

    if (!locked) {
      checkWinCondition(newInputs);
    }
  }, [selectedCell, activeWord, isWon, errorCells, isCellLocked, userInputs, selectedDirection, level.words, checkWinCondition]);

  const handleBackspace = useCallback(() => {
    if (!selectedCell || !activeWord || isWon) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (errorCells.size > 0) setErrorCells(new Set());
    
    const keyStr = `${selectedCell.row}-${selectedCell.col}`;
    const locked = isCellLocked(selectedCell.row, selectedCell.col);
    
    if (userInputs[keyStr] && !locked) {
      const newInputs = { ...userInputs };
      delete newInputs[keyStr];
      setUserInputs(newInputs);
    } else {
      // Find previous cell within activeWord and clear it
      let prevRow = selectedCell.row;
      let prevCol = selectedCell.col;
      
      if (selectedDirection === 'across') {
        for (let c = prevCol - 1; c >= activeWord.col; c--) {
          if (!isCellLocked(prevRow, c)) {
            setSelectedCell({ row: prevRow, col: c });
            const prevKey = `${prevRow}-${c}`;
            if (userInputs[prevKey]) {
              const newInputs = { ...userInputs };
              delete newInputs[prevKey];
              setUserInputs(newInputs);
            }
            break;
          }
        }
      } else {
        for (let r = prevRow - 1; r >= activeWord.row; r--) {
          if (!isCellLocked(r, prevCol)) {
            setSelectedCell({ row: r, col: prevCol });
            const prevKey = `${r}-${prevCol}`;
            if (userInputs[prevKey]) {
              const newInputs = { ...userInputs };
              delete newInputs[prevKey];
              setUserInputs(newInputs);
            }
            break;
          }
        }
      }
    }
  }, [selectedCell, activeWord, isWon, errorCells, isCellLocked, userInputs, selectedDirection]);

  const navigateClue = useCallback((direction: 1 | -1) => {
    if (!activeWord || isWon) return;
    if (errorCells.size > 0) setErrorCells(new Set());
    const currentIndex = level.words.findIndex(w => w.id === activeWord.id);
    let nextIndex = currentIndex + direction;
    if (nextIndex >= level.words.length) nextIndex = 0;
    if (nextIndex < 0) nextIndex = level.words.length - 1;
    selectWord(level.words[nextIndex]);
  }, [activeWord, isWon, errorCells, level.words]);

  const isCellInLevel = (r: number, c: number) => {
    return level.words.some(w => {
      if (w.direction === 'across') return r === w.row && c >= w.col && c < w.col + w.word.length;
      return c === w.col && r >= w.row && r < w.row + w.word.length;
    });
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isWon) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        navigateClue(e.shiftKey ? -1 : 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        if (selectedCell) {
          handleCellSelected(selectedCell.row, selectedCell.col);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (selectedCell && isCellInLevel(selectedCell.row, selectedCell.col + 1)) {
          handleCellSelected(selectedCell.row, selectedCell.col + 1);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (selectedCell && isCellInLevel(selectedCell.row, selectedCell.col - 1)) {
          handleCellSelected(selectedCell.row, selectedCell.col - 1);
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (selectedCell && isCellInLevel(selectedCell.row + 1, selectedCell.col)) {
          handleCellSelected(selectedCell.row + 1, selectedCell.col);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (selectedCell && isCellInLevel(selectedCell.row - 1, selectedCell.col)) {
          handleCellSelected(selectedCell.row - 1, selectedCell.col);
        }
      } else {
        const key = e.key;
        if (GEORGIAN_LETTERS_SET.has(key)) {
          e.preventDefault();
          handleKeyPress(key);
        } else if (EN_TO_KA[key]) {
          e.preventDefault();
          handleKeyPress(EN_TO_KA[key]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isWon, selectedCell, handleBackspace, navigateClue, handleCellSelected, handleKeyPress, level]);

  const useHint = async () => {
    if (!selectedCell || !activeWord || isWon) return;

    let targetRow = selectedCell.row;
    let targetCol = selectedCell.col;
    let targetLetter = '';

    // Check if currently selected cell needs a hint
    const currentKey = `${targetRow}-${targetCol}`;
    let r = activeWord.row;
    let c = activeWord.col;
    let currentNeedsHint = false;

    for (let i = 0; i < activeWord.word.length; i++) {
      if (r === targetRow && c === targetCol) {
        if (!isCellLocked(r, c) && userInputs[currentKey] !== activeWord.word[i]) {
          currentNeedsHint = true;
          targetLetter = activeWord.word[i];
        }
        break;
      }
      if (activeWord.direction === 'across') c++; else r++;
    }

    // If current selected cell already has the correct letter or is locked, find the next one in the word
    if (!currentNeedsHint) {
      r = activeWord.row;
      c = activeWord.col;
      for (let i = 0; i < activeWord.word.length; i++) {
        const k = `${r}-${c}`;
        if (!isCellLocked(r, c) && userInputs[k] !== activeWord.word[i]) {
          targetRow = r;
          targetCol = c;
          targetLetter = activeWord.word[i];
          break;
        }
        if (activeWord.direction === 'across') c++; else r++;
      }
    }

    if (!targetLetter) {
      showAlert("ყურადღება", "ამ სიტყვის ყველა ასო უკვე სწორად არის გამოცნობილი! 🎉");
      return;
    }

    if (coins < 10) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showAlert("არასაკმარისი მონეტა", "მინიშნებისთვის გჭირდებათ 10 მონეტა.");
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const newCoins = coins - 10;
    setCoins(newCoins);
    await updateCoinsStorage(newCoins);

    setSelectedCell({ row: targetRow, col: targetCol });
    handleKeyPress(targetLetter);
  };

  const useMagnifier = async () => {
    if (!selectedCell || !activeWord || isWon) return;
    if (completedWords.has(activeWord.id)) return;

    if (coins < 5) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showAlert("არასაკმარისი მონეტა", "ლუპისთვის გჭირდებათ 5 მონეტა.");
      return;
    }

    const firstChar = activeWord.word[0];
    const lastChar = activeWord.word[activeWord.word.length - 1];

    let rFirst = activeWord.row;
    let cFirst = activeWord.col;
    let rLast = activeWord.row;
    let cLast = activeWord.col;

    if (activeWord.direction === 'across') {
      cLast = activeWord.col + activeWord.word.length - 1;
    } else {
      rLast = activeWord.row + activeWord.word.length - 1;
    }

    const kFirst = `${rFirst}-${cFirst}`;
    const kLast = `${rLast}-${cLast}`;

    if (userInputs[kFirst] === firstChar && userInputs[kLast] === lastChar) {
      showAlert("ყურადღება", "ამ სიტყვის პირველი და ბოლო ასო უკვე გამოცნობილია!");
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const newCoins = coins - 5;
    setCoins(newCoins);
    await updateCoinsStorage(newCoins);

    const newInputs = { ...userInputs };
    newInputs[kFirst] = firstChar;
    newInputs[kLast] = lastChar;
    setUserInputs(newInputs);
    playCorrectWord();
    checkWinCondition(newInputs);
  };

  const useBomb = async () => {
    if (!activeWord || isWon) return;
    if (completedWords.has(activeWord.id)) return;
    if (coins < 15) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showAlert("არასაკმარისი მონეტა", "ბომბისთვის გჭირდებათ 15 მონეტა.");
      return;
    }
    
    const wordChars = new Set(activeWord.word.split(''));
    const wrongLetters = Array.from(allowedLetters).filter(l => !wordChars.has(l) && !bombedLetters.has(l));
    
    if (wrongLetters.length === 0) {
      showAlert("ყურადღება", "ამ სიტყვისთვის ყველა ზედმეტი ასო უკვე ამოღებულია!");
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const newCoins = coins - 15;
    setCoins(newCoins);
    await updateCoinsStorage(newCoins);

    const shuffled = wrongLetters.sort(() => 0.5 - Math.random());
    const toBomb = shuffled.slice(0, 4);
    const nextBombed = new Set(bombedLetters);
    toBomb.forEach(l => nextBombed.add(l));
    setBombedLetters(nextBombed);
  };

  const useMagicWand = async () => {
    if (!selectedCell || !activeWord || isWon) return;
    if (completedWords.has(activeWord.id)) return;
    
    if (coins < 50) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showAlert("არასაკმარისი მონეტა", "ჯადოსნური ჯოხისთვის გჭირდებათ 50 მონეტა.");
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const newCoins = coins - 50;
    setCoins(newCoins);
    await updateCoinsStorage(newCoins);

    const newInputs = { ...userInputs };
    let r = activeWord.row;
    let c = activeWord.col;
    for (let i = 0; i < activeWord.word.length; i++) {
      newInputs[`${r}-${c}`] = activeWord.word[i];
      if (activeWord.direction === 'across') c++; else r++;
    }
    
    setUserInputs(newInputs);
    if (errorCells.size > 0) setErrorCells(new Set());
    
    playCorrectWord();
    updateStats({ wordsGuessed: 1 });
    updateQuestProgress('words', 1);

    const nextWord = level.words.find(w => {
      if (w.id === activeWord.id) return false;
      let r = w.row;
      let c = w.col;
      for (let i = 0; i < w.word.length; i++) {
        if (!newInputs[`${r}-${c}`]) return true;
        if (w.direction === 'across') c++; else r++;
      }
      return false;
    });

    if (nextWord) {
      selectWord(nextWord);
    }

    checkWinCondition(newInputs);
  };

  const replayLevel = async () => {
    setUserInputs({});
    setErrorCells(new Set());
    setBombedLetters(new Set());
    setIsWon(false);
    setTimeSeconds(0);
    errorCountRef.current = 0;
    await saveBoardState(level.id, {});
    if (level.words.length > 0) selectWord(level.words[0]);

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeSeconds(s => s + 1);
    }, 1000);
  };

  const checkErrors = async () => {
    if (isWon) return;
    if (coins < 5) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showAlert("არასაკმარისი მონეტა", "შეცდომების შესამოწმებლად გჭირდებათ 5 მონეტა.");
      return;
    }

    const newCoins = coins - 5;
    setCoins(newCoins);
    await updateCoinsStorage(newCoins);

    const newErrorCells = new Set<string>();
    
    level.words.forEach(word => {
      let r = word.row;
      let c = word.col;
      for (let i = 0; i < word.word.length; i++) {
        const key = `${r}-${c}`;
        if (userInputs[key] && userInputs[key] !== word.word[i]) {
          newErrorCells.add(key);
        }
        if (word.direction === 'across') c++; else r++;
      }
    });

    if (newErrorCells.size > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErrorCells(newErrorCells);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const formatTime = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const navigateNextLevel = async () => {
    setShowWinModal(false);
    
    const goNext = () => {
      if (winData.nextLevelId) {
        router.replace(`/game/${winData.nextLevelId}`);
      } else {
        router.replace('/');
      }
    };

    const shouldShowAd = true;

    if (shouldShowAd && interstitial && interstitial.loaded) {
      let unsubscribeClosed: (() => void) | null = null;
      
      const cleanup = () => {
        if (typeof unsubscribeClosed === 'function') {
          unsubscribeClosed();
          unsubscribeClosed = null;
        }
      };

      const closedEventType = (AdEventType && AdEventType.CLOSED) || 'closed';

      unsubscribeClosed = interstitial?.addAdEventListener(closedEventType as any, () => {
        try {
          interstitial?.load();
        } catch (e) {}
        cleanup();
        goNext();
      }) || null;
      
      try {
        interstitial?.show();
      } catch (error) {
        cleanup();
        goNext();
      }
    } else {
      if (shouldShowAd) {
        try { interstitial?.load(); } catch (e) {}
      }
      goNext();
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar style={currentTheme === 'dark' ? "light" : "dark"} />
      
      <View style={[styles.header, { backgroundColor: theme.headerBackground }]}>
        <TouchableOpacity style={[styles.backButton, { borderColor: theme.cellBorder }]} onPress={() => router.replace('/')}>
          <Text style={[styles.backButtonText, { color: theme.text }]}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>დონე {level.levelNumber}</Text>
          <View style={[styles.timerContainer, { borderColor: theme.cellBorder, backgroundColor: theme.keyboardBackground }]}>
            <Text style={[styles.timerText, { color: theme.text }]}>⏱️ {formatTime(timeSeconds)}</Text>
          </View>
        </View>

        <View style={styles.coinBadge}>
          <Text style={styles.coinIcon}>💰</Text>
          <Text style={styles.coinText}>{coins}</Text>
        </View>
      </View>

      <View style={styles.clueContainer}>
        <TouchableOpacity style={styles.arrowButton} onPress={() => navigateClue(-1)}>
          <Text style={styles.arrowText}>◀</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.clueContent} 
          activeOpacity={0.7}
          onPress={() => {
            if (activeWord && completedWords.has(activeWord.id)) {
              const dictWord = DICTIONARY.find(w => w.word === activeWord.word);
              setFactData({
                word: activeWord.word,
                clue: activeWord.clue,
                fact: dictWord?.fact
              });
              setShowFactModal(true);
            }
          }}
        >
          <Text style={[styles.clueDirection, { color: theme.primary }]}>
            {activeWord?.number} {selectedDirection === 'across' ? 'თარაზულად:' : 'შვეულად:'}
            {activeWord && completedWords.has(activeWord.id) ? ' ✅' : ''}
          </Text>
          <Text style={[
            styles.clueText, 
            { color: theme.text },
            activeWord && completedWords.has(activeWord.id) && { textDecorationLine: 'line-through', opacity: 0.5 }
          ]}>{activeWord?.clue || ''}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.arrowButton} onPress={() => navigateClue(1)}>
          <Text style={styles.arrowText}>▶</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.actionsContainer}>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#E7F5FF', borderColor: '#339AF0' }]} onPress={useHint}>
          <Text style={[styles.actionBtnText, { color: '#1864AB' }]}>💡 ასო (10)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FFF4E6', borderColor: '#FF922B' }]} onPress={useMagnifier}>
          <Text style={[styles.actionBtnText, { color: '#D9480F' }]}>🔍 ლუპა (5)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FFF5F5', borderColor: '#FF8787' }]} onPress={useBomb}>
          <Text style={[styles.actionBtnText, { color: '#E03131' }]}>💣 ბომბი (15)</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#7950F2', borderColor: '#6741D9' }]} onPress={useMagicWand}>
          <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>🪄 სიტყვა (50)</Text>
        </TouchableOpacity>
        {isWon && (
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FFF9DB', borderColor: '#FAB005' }]} onPress={replayLevel}>
            <Text style={[styles.actionBtnText, { color: '#F08C00' }]}>🔄 თავიდან</Text>
          </TouchableOpacity>
        )}
      </View>

      {comboText && (
        <View style={styles.comboBanner}>
          <Text style={styles.comboBannerText}>{comboText}</Text>
        </View>
      )}

      <View style={styles.gridContainer}>
        {/* ZOOM CONTROLS */}
        <View style={styles.zoomControls}>
          <TouchableOpacity 
            style={[styles.zoomBtn, { backgroundColor: theme.headerBackground, borderColor: theme.cellBorder }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setZoomScale(z => Math.min(Number((z + 0.2).toFixed(1)), 2.0));
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.zoomBtnText, { color: theme.text }]}>➕</Text>
          </TouchableOpacity>

          {zoomScale !== 1 && (
            <TouchableOpacity 
              style={[styles.zoomBtn, { backgroundColor: theme.headerBackground, borderColor: theme.cellBorder }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setZoomScale(1);
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.zoomBtnText, { color: theme.primary, fontSize: 10, fontWeight: 'bold' }]}>1x</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity 
            style={[styles.zoomBtn, { backgroundColor: theme.headerBackground, borderColor: theme.cellBorder }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setZoomScale(z => Math.max(Number((z - 0.2).toFixed(1)), 0.6));
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.zoomBtnText, { color: theme.text }]}>➖</Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}
          keyboardShouldPersistTaps="handled"
        >
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}
            keyboardShouldPersistTaps="handled"
          >
            <CrosswordGrid
              level={level as any}
              userInputs={userInputs}
              selectedCell={selectedCell}
              selectedDirection={selectedDirection}
              onCellSelected={handleCellSelected}
              errorCells={errorCells}
              completedWords={completedWords}
              zoomScale={zoomScale}
            />
          </ScrollView>
        </ScrollView>
      </View>

      <View style={styles.keyboardContainer}>
        <Keyboard 
          onKeyPress={handleKeyPress} 
          onBackspace={handleBackspace} 
          allowedLetters={allowedLetters}
          bombedLetters={bombedLetters}
        />
      </View>

      {/* WIN MODAL */}
      <Modal visible={showWinModal} transparent={true} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>გილოცავთ! 🎉</Text>
            
            <View style={styles.modalStars}>
              {[1, 2, 3].map(i => (
                <Text key={i} style={[styles.modalStar, { color: i <= winData.stars ? '#D4AF37' : '#E9ECEF' }]}>
                  ★
                </Text>
              ))}
            </View>
            
            {winData.title ? (
              <View style={{ backgroundColor: '#FFF4E6', padding: 10, borderRadius: 10, marginVertical: 10 }}>
                <Text style={{ fontSize: 14, color: '#D9480F', fontWeight: 'bold', textAlign: 'center' }}>
                  ახალი ტიტული! 🏆
                </Text>
                <Text style={{ fontSize: 18, color: '#D9480F', fontWeight: 'bold', textAlign: 'center' }}>
                  {winData.title}
                </Text>
              </View>
            ) : null}

            <Text style={styles.modalTime}>დრო: {formatTime(timeSeconds)}</Text>
            
            <View style={styles.modalRewardBox}>
              <Text style={styles.modalRewardText}>ჯილდო:</Text>
              <Text style={styles.modalRewardAmount}>+{winData.coins} 💰</Text>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalBtnSecondary} onPress={() => {
                setShowWinModal(false);
                router.push('/');
              }}>
                <Text style={styles.modalBtnSecondaryText}>მენიუ</Text>
              </TouchableOpacity>
              
              {winData.nextLevelId && (
                <TouchableOpacity style={styles.modalBtnPrimary} onPress={navigateNextLevel}>
                  <Text style={styles.modalBtnPrimaryText}>შემდეგი დონე ▶</Text>
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity 
              style={[styles.modalBtnPrimary, { backgroundColor: '#4263EB', marginTop: 10, width: '100%', flex: 0 }]} 
              onPress={() => {
                setShowWinModal(false);
                setShowShareModal(true);
              }}
            >
              <Text style={[styles.modalBtnPrimaryText, { color: '#FFFFFF' }]}>📤 გაზიარება</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ShareCardModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        gameType="crossword"
        title={`კროსვორდი #${level.levelNumber}`}
        statsText={`დრო: ${formatTime(timeSeconds)} | ვარსკვლავები: ${winData.stars} ⭐`}
      />

      {isWon && (
        <ConfettiCannon
          count={200}
          origin={{ x: -10, y: 0 }}
          autoStart={true}
          fadeOut={true}
        />
      )}

      {factData && (
        <FactModal
          visible={showFactModal}
          word={factData.word}
          clue={factData.clue}
          fact={factData.fact}
          onClose={() => setShowFactModal(false)}
        />
      )}


    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F3F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DEE2E6',
  },
  backButtonText: {
    color: '#495057',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#212529',
    marginBottom: 2,
  },
  timerContainer: {
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DEE2E6',
  },
  timerText: {
    color: '#868E96',
    fontWeight: '700',
    fontSize: 11,
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9DB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F0E68C',
  },
  coinIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  coinText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#D4AF37',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 5,
    marginTop: 5,
  },
  actionBtn: {
    backgroundColor: '#FFF5F5',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFC9C9',
    flex: 1,
    marginHorizontal: 4,
  },
  actionBtnText: {
    color: '#FA5252',
    fontWeight: '700',
    fontSize: 10,
  },
  clueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 5,
    minHeight: 65,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  arrowButton: {
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    color: '#868E96',
    fontSize: 16,
  },
  clueContent: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 5,
    alignItems: 'center',
  },
  clueDirection: {
    color: '#D4AF37',
    fontWeight: '800',
    fontSize: 13,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  clueText: {
    color: '#343A40',
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    fontWeight: '500',
  },
  gridContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyboardContainer: {
    justifyContent: 'flex-end',
  },
  
  /* Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#212529',
    marginBottom: 10,
  },
  modalStars: {
    flexDirection: 'row',
    marginBottom: 5,
  },
  modalStar: {
    fontSize: 45,
    marginHorizontal: 5,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  modalTime: {
    fontSize: 14,
    fontWeight: '600',
    color: '#868E96',
    marginBottom: 10,
  },
  modalRewardBox: {
    backgroundColor: '#FFF9DB',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#F0E68C',
  },
  modalRewardText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#495057',
    marginRight: 10,
  },
  modalRewardAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: '#D4AF37',
  },
  modalButtons: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    gap: 15,
  },
  modalBtnSecondary: {
    flex: 1,
    backgroundColor: '#F1F3F5',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalBtnSecondaryText: {
    color: '#495057',
    fontSize: 16,
    fontWeight: '700',
  },
  modalBtnPrimary: {
    flex: 1.5,
    backgroundColor: '#FFD43B',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#FAB005',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  modalBtnPrimaryText: {
    color: '#212529',
    fontSize: 16,
    fontWeight: '800',
  },
  zoomControls: {
    position: 'absolute',
    right: 14,
    top: 14,
    zIndex: 10,
    gap: 6,
  },
  zoomBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  zoomBtnText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  comboBanner: {
    backgroundColor: '#FFF4E6',
    borderWidth: 1.5,
    borderColor: '#FD7E14',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'center',
    marginVertical: 4,
    shadowColor: '#FD7E14',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  comboBannerText: {
    color: '#D9480F',
    fontSize: 14,
    fontWeight: '900',
  },
});
