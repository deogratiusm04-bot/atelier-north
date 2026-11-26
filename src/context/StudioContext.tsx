import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type FitPreference = 'close' | 'true' | 'relaxed';

export type FitProfile = {
  heightCm: number;
  chestCm: number;
  preference: FitPreference;
};

type StudioValue = {
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isSaved: (productId: string) => boolean;
  fitProfile: FitProfile | null;
  setFitProfile: (profile: FitProfile | null) => void;
  /** The colourway index chosen for each product, shared by the rail, inspector and grid. */
  colorways: Record<string, number>;
  setColorway: (productId: string, index: number) => void;
};

const StudioContext = createContext<StudioValue | null>(null);

function read<T>(key: string, fallback: T, valid: (value: unknown) => value is T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const value: unknown = JSON.parse(raw);
    return valid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === 'string');
const isProfile = (value: unknown): value is FitProfile | null =>
  value === null ||
  (typeof value === 'object' && value !== null &&
    typeof (value as FitProfile).heightCm === 'number' &&
    typeof (value as FitProfile).chestCm === 'number' &&
    ['close', 'true', 'relaxed'].includes((value as FitProfile).preference));
const isColorways = (value: unknown): value is Record<string, number> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && Object.values(value).every((item) => typeof item === 'number');

const KEYS = { wishlist: 'atelier-north-wishlist', fit: 'atelier-north-fit', colorways: 'atelier-north-colorways' };

export function StudioProvider({ children }: { children: ReactNode }) {
  const [wishlist, setWishlist] = useState<string[]>(() => read(KEYS.wishlist, [], isStringArray));
  const [fitProfile, setFitProfileState] = useState<FitProfile | null>(() => read(KEYS.fit, null, isProfile));
  const [colorways, setColorways] = useState<Record<string, number>>(() => read(KEYS.colorways, {}, isColorways));

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((current) => {
      const next = current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId];
      localStorage.setItem(KEYS.wishlist, JSON.stringify(next));
      return next;
    });
  }, []);

  const setFitProfile = useCallback((profile: FitProfile | null) => {
    setFitProfileState(profile);
    localStorage.setItem(KEYS.fit, JSON.stringify(profile));
  }, []);

  const setColorway = useCallback((productId: string, index: number) => {
    setColorways((current) => {
      const next = { ...current, [productId]: index };
      localStorage.setItem(KEYS.colorways, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo<StudioValue>(() => ({
    wishlist,
    toggleWishlist,
    isSaved: (productId) => wishlist.includes(productId),
    fitProfile,
    setFitProfile,
    colorways,
    setColorway,
  }), [wishlist, toggleWishlist, fitProfile, setFitProfile, colorways, setColorway]);

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const context = useContext(StudioContext);
  if (!context) throw new Error('useStudio must be used within a StudioProvider');
  return context;
}

const LETTER_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
// Chest measurement (cm) at the middle of each letter size.
const CHEST_BY_SIZE = [84, 90, 97, 104, 112];

/**
 * Recommends a size from chest measurement and fit preference. Only letter-sized pieces get a
 * recommendation; numeric and one-size pieces return null.
 */
export function recommendSize(profile: FitProfile | null, sizes: string[]) {
  if (!profile || !sizes.some((size) => LETTER_SIZES.includes(size))) return null;
  const ease = profile.preference === 'close' ? -3 : profile.preference === 'relaxed' ? 4 : 0;
  const target = profile.chestCm + ease;
  let best = 0;
  CHEST_BY_SIZE.forEach((chest, index) => {
    if (Math.abs(chest - target) < Math.abs(CHEST_BY_SIZE[best] - target)) best = index;
  });
  // Taller frames get length from going up a size when they sit between two sizes.
  const between = Math.abs(CHEST_BY_SIZE[best] - target) > 3;
  if (between && profile.heightCm > 185 && best < LETTER_SIZES.length - 1) best += 1;
  const size = LETTER_SIZES[best];
  return sizes.includes(size) ? size : null;
}
