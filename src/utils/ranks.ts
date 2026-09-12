export interface LeagueTier {
  id: 'bronze' | 'silver' | 'gold' | 'diamond' | 'legend';
  name: string;
  icon: string;
  minStars: number;
  maxStars: number;
  title: string;
  color: string;
  borderColor: string;
  bgColor: string;
}

export const LEAGUES: LeagueTier[] = [
  { id: 'bronze', name: 'ბრინჯაოს ლიგა', icon: '🥉', minStars: 0, maxStars: 30, title: 'დამწყები', color: '#CD7F32', borderColor: '#E8B991', bgColor: '#FFF9F5' },
  { id: 'silver', name: 'ვერცხლის ლიგა', icon: '🥈', minStars: 31, maxStars: 100, title: 'მაძიებელი', color: '#707E94', borderColor: '#BAC7D5', bgColor: '#F8FAFC' },
  { id: 'gold', name: 'ოქროს ლიგა', icon: '🥇', minStars: 101, maxStars: 250, title: 'მოაზროვნე', color: '#D4AF37', borderColor: '#F5D061', bgColor: '#FFFDF0' },
  { id: 'diamond', name: 'ალმასის ლიგა', icon: '💎', minStars: 251, maxStars: 500, title: 'გენიოსი', color: '#0284C7', borderColor: '#7DD3FC', bgColor: '#F0F9FF' },
  { id: 'legend', name: 'ლეგენდის ლიგა', icon: '👑', minStars: 501, maxStars: 9999, title: 'დიდოსტატი', color: '#7C3AED', borderColor: '#C4B5FD', bgColor: '#FAF5FF' },
];

export const getCurrentLeague = (stars: number): { current: LeagueTier; next: LeagueTier | null; progress: number; starsToNext: number } => {
  let current = LEAGUES[0];
  for (let i = 0; i < LEAGUES.length; i++) {
    if (stars >= LEAGUES[i].minStars) {
      current = LEAGUES[i];
    }
  }

  const currentIndex = LEAGUES.findIndex(l => l.id === current.id);
  const next = currentIndex < LEAGUES.length - 1 ? LEAGUES[currentIndex + 1] : null;

  let progress = 1;
  let starsToNext = 0;

  if (next) {
    const range = next.minStars - current.minStars;
    const currentInRange = Math.max(0, stars - current.minStars);
    progress = Math.min(1, Math.max(0, currentInRange / range));
    starsToNext = Math.max(0, next.minStars - stars);
  }

  return { current, next, progress, starsToNext };
};
