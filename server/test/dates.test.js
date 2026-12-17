import { describe, expect, it } from 'vitest';
import { isValidIsoDate, monthToDateRange, previousMonthRange, todayIn } from '../src/lib/dates.js';

describe('report date ranges', () => {
  it('month-to-date runs from the 1st to the selected date', () => {
    expect(monthToDateRange('2026-10-15')).toEqual({ from: '2026-10-01', to: '2026-10-15' });
  });

  it('monthly is the whole previous month (the example in the assignment)', () => {
    expect(previousMonthRange('2026-10-15')).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  it('monthly in January is December of the previous year', () => {
    expect(previousMonthRange('2027-01-10')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('monthly handles February in leap and normal years', () => {
    expect(previousMonthRange('2028-03-05').to).toBe('2028-02-29');
    expect(previousMonthRange('2027-03-05').to).toBe('2027-02-28');
  });
});

describe('dates', () => {
  it('accepts real dates only', () => {
    expect(isValidIsoDate('2026-02-28')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('15/10/2026')).toBe(false);
  });

  it("uses the configured time zone for today's date", () => {
    // 20:00 UTC on 15 Oct is already 16 Oct in India
    const instant = new Date('2026-10-15T20:00:00Z');
    expect(todayIn('Asia/Kolkata', instant)).toBe('2026-10-16');
    expect(todayIn('UTC', instant)).toBe('2026-10-15');
  });
});
