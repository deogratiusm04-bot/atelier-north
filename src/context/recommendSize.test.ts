import { describe, expect, it } from 'vitest';
import { recommendSize } from './StudioContext';

const letters = ['XS', 'S', 'M', 'L', 'XL'];

describe('recommendSize', () => {
  it('returns null without a fit profile', () => {
    expect(recommendSize(null, letters)).toBeNull();
  });

  it('returns null for pieces without letter sizes', () => {
    expect(recommendSize({ heightCm: 175, chestCm: 96, preference: 'true' }, ['One size'])).toBeNull();
    expect(recommendSize({ heightCm: 175, chestCm: 96, preference: 'true' }, ['36', '37', '38'])).toBeNull();
  });

  it('picks the size whose chest is closest', () => {
    expect(recommendSize({ heightCm: 170, chestCm: 84, preference: 'true' }, letters)).toBe('XS');
    expect(recommendSize({ heightCm: 170, chestCm: 97, preference: 'true' }, letters)).toBe('M');
    expect(recommendSize({ heightCm: 181, chestCm: 103, preference: 'true' }, letters)).toBe('L');
  });

  it('shifts with fit preference', () => {
    const base = { heightCm: 172, chestCm: 100 };
    expect(recommendSize({ ...base, preference: 'close' }, letters)).toBe('M');
    expect(recommendSize({ ...base, preference: 'relaxed' }, letters)).toBe('L');
  });

  it('sizes up a tall frame that falls between two sizes', () => {
    // 100.5 cm sits exactly between M (97) and L (104).
    expect(recommendSize({ heightCm: 170, chestCm: 100.5, preference: 'true' }, letters)).toBe('M');
    expect(recommendSize({ heightCm: 190, chestCm: 100.5, preference: 'true' }, letters)).toBe('L');
  });

  it('only recommends sizes the piece is made in', () => {
    expect(recommendSize({ heightCm: 170, chestCm: 120, preference: 'relaxed' }, ['XS', 'S', 'M', 'L'])).toBeNull();
  });
});
