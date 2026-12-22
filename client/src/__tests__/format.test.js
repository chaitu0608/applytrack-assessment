import { describe, it, expect, vi, afterEach } from 'vitest';
import { formatDate, toInputDate, todayInputDate } from '../utils/format.js';

const originalTz = process.env.TZ;
afterEach(() => {
  vi.useRealTimers();
  if (originalTz === undefined) delete process.env.TZ;
  else process.env.TZ = originalTz;
});

describe('date helpers', () => {
  it('formats dates for display and handles empty/invalid values', () => {
    expect(formatDate('2026-03-04T00:00:00Z')).toBe('4 Mar 2026');
    expect(formatDate(null)).toBe('—');
    expect(formatDate('garbage')).toBe('—');
  });

  it('shows the chosen calendar day in time zones behind UTC', () => {
    process.env.TZ = 'America/New_York';
    expect(formatDate('2026-03-04T00:00:00Z')).toBe('4 Mar 2026');
  });

  it('converts dates to YYYY-MM-DD for date inputs', () => {
    expect(toInputDate('2026-03-04T00:00:00Z')).toBe('2026-03-04');
    expect(toInputDate('')).toBe('');
  });

  it("uses the user's local day for today's default", () => {
    process.env.TZ = 'Asia/Kolkata';
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-03T20:00:00Z')); // 01:30 on 4 March in India
    expect(todayInputDate()).toBe('2026-03-04');
  });
});
