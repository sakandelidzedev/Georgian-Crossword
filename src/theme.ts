export type ThemeId = 'default' | 'ocean' | 'forest' | 'dark' | 'neon' | 'gold' | 'heritage';

export const isDarkThemeId = (id: ThemeId): boolean =>
  id === 'dark' || id === 'neon' || id === 'gold';

export interface ThemeColors {
  background: string;
  headerBackground: string;
  text: string;
  primary: string;
  secondary: string;
  cellBackground: string;
  cellBorder: string;
  cellText: string;
  cellActive: string;
  cellCompleted: string;
  keyboardBackground: string;
  keyBackground: string;
  keyText: string;
}

export const Themes: Record<ThemeId, { name: string; price: number; icon: string; colors: ThemeColors }> = {
  default: {
    name: 'კლასიკური',
    price: 0,
    icon: '⚪',
    colors: {
      background: '#F8F9FA',
      headerBackground: '#FFFFFF',
      text: '#212529',
      primary: '#4263EB',
      secondary: '#E9ECEF',
      cellBackground: '#FFFFFF',
      cellBorder: '#DEE2E6',
      cellText: '#495057',
      cellActive: '#E7F5FF',
      cellCompleted: '#EBFAFC',
      keyboardBackground: '#F1F3F5',
      keyBackground: '#FFFFFF',
      keyText: '#212529',
    }
  },
  ocean: {
    name: 'ოკეანე',
    price: 150,
    icon: '🌊',
    colors: {
      background: '#E3FAFC',
      headerBackground: '#C5F6FA',
      text: '#0B7285',
      primary: '#1098AD',
      secondary: '#99E9F2',
      cellBackground: '#FFFFFF',
      cellBorder: '#66D9E8',
      cellText: '#0B7285',
      cellActive: '#E3FAFC',
      cellCompleted: '#C5F6FA',
      keyboardBackground: '#C5F6FA',
      keyBackground: '#E3FAFC',
      keyText: '#0B7285',
    }
  },
  forest: {
    name: 'ტყე',
    price: 200,
    icon: '🌲',
    colors: {
      background: '#EBFBEE',
      headerBackground: '#D3F9D8',
      text: '#2B8A3E',
      primary: '#37B24D',
      secondary: '#B2F2BB',
      cellBackground: '#FFFFFF',
      cellBorder: '#8CE99A',
      cellText: '#2B8A3E',
      cellActive: '#EBFBEE',
      cellCompleted: '#D3F9D8',
      keyboardBackground: '#D3F9D8',
      keyBackground: '#EBFBEE',
      keyText: '#2B8A3E',
    }
  },
  dark: {
    name: 'ბნელი',
    price: 250,
    icon: '🌙',
    colors: {
      background: '#212529',
      headerBackground: '#343A40',
      text: '#F8F9FA',
      primary: '#4DABF7',
      secondary: '#495057',
      cellBackground: '#343A40',
      cellBorder: '#495057',
      cellText: '#F8F9FA',
      cellActive: '#495057',
      cellCompleted: '#2C2E33',
      keyboardBackground: '#212529',
      keyBackground: '#343A40',
      keyText: '#F8F9FA',
    }
  },
  neon: {
    name: 'ნეონი',
    price: 300,
    icon: '🌌',
    colors: {
      background: '#0F0E17',
      headerBackground: '#1B192E',
      text: '#FFFFFE',
      primary: '#FF007F',
      secondary: '#2E2B4D',
      cellBackground: '#1B192E',
      cellBorder: '#FF007F',
      cellText: '#00F0FF',
      cellActive: '#381E48',
      cellCompleted: '#1A3348',
      keyboardBackground: '#131124',
      keyBackground: '#24213D',
      keyText: '#FFFFFE',
    }
  },
  gold: {
    name: 'ოქროსფერი',
    price: 350,
    icon: '👑',
    colors: {
      background: '#141414',
      headerBackground: '#1E1E1E',
      text: '#F5D061',
      primary: '#D4AF37',
      secondary: '#2A2A2A',
      cellBackground: '#222222',
      cellBorder: '#D4AF37',
      cellText: '#F5D061',
      cellActive: '#3A321A',
      cellCompleted: '#2A2412',
      keyboardBackground: '#181818',
      keyBackground: '#2C2C2C',
      keyText: '#F5D061',
    }
  },
  heritage: {
    name: 'ორნამენტი',
    price: 400,
    icon: '🏛️',
    colors: {
      background: '#FDF8F0',
      headerBackground: '#F4ECE1',
      text: '#4A2E18',
      primary: '#C92A2A',
      secondary: '#EADBCE',
      cellBackground: '#FFFFFF',
      cellBorder: '#D4B89C',
      cellText: '#4A2E18',
      cellActive: '#FFF0DF',
      cellCompleted: '#FCE8E6',
      keyboardBackground: '#EADBCE',
      keyBackground: '#FAF5EE',
      keyText: '#4A2E18',
    }
  }
};
