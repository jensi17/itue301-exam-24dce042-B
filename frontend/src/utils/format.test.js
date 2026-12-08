import { describe, it, expect } from 'vitest';
import { formatDate, computeFee, TIME_SLOTS } from './format';

describe('formatDate', () => {
  it('formats ISO dates as DD/MM/YYYY', () => {
    expect(formatDate('2026-12-08T00:00:00.000Z')).toBe('08/12/2026');
    expect(formatDate('2027-01-05T00:00:00.000Z')).toBe('05/01/2027');
  });

  it('returns an empty string for invalid input', () => {
    expect(formatDate('not a date')).toBe('');
  });
});

describe('computeFee', () => {
  it('applies 80% for video visits, rounded to nearest rupee', () => {
    expect(computeFee(500, 'video')).toBe(400);
    expect(computeFee(750, 'video')).toBe(600);
    expect(computeFee(555, 'video')).toBe(444);
  });

  it('returns the full fee for in-person visits', () => {
    expect(computeFee(500, 'in-person')).toBe(500);
  });

  it('returns null when no fee is provided', () => {
    expect(computeFee(undefined, 'video')).toBeNull();
  });
});

describe('TIME_SLOTS', () => {
  it('has 8 slots from 09:00 to 12:30', () => {
    expect(TIME_SLOTS).toHaveLength(8);
    expect(TIME_SLOTS[0]).toBe('09:00');
    expect(TIME_SLOTS[TIME_SLOTS.length - 1]).toBe('12:30');
  });
});
