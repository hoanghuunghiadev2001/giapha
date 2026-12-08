import { describe, expect, it } from 'vitest';
import { canChiYear, lunarToSolar, nextAnniversary, solarToLunar, weekdayName } from './lunar';

describe('solarToLunar', () => {
  it('Tết các năm', () => {
    expect(solarToLunar(29, 1, 2025)).toEqual({ day: 1, month: 1, year: 2025, leap: false });
    expect(solarToLunar(17, 2, 2026)).toEqual({ day: 1, month: 1, year: 2026, leap: false });
    expect(solarToLunar(6, 2, 2027)).toEqual({ day: 1, month: 1, year: 2027, leap: false });
  });
  it('cuối năm 2026', () => {
    expect(solarToLunar(8, 12, 2026)).toEqual({ day: 30, month: 10, year: 2026, leap: false });
    expect(solarToLunar(9, 12, 2026)).toEqual({ day: 1, month: 11, year: 2026, leap: false });
  });
  it('tháng 6 nhuận năm Ất Tỵ 2025', () => {
    expect(solarToLunar(25, 7, 2025)).toEqual({ day: 1, month: 6, year: 2025, leap: true });
  });
});

describe('lunarToSolar', () => {
  it('đổi ngược', () => {
    expect(lunarToSolar(1, 1, 2027)).toEqual({ day: 6, month: 2, year: 2027 });
    expect(lunarToSolar(1, 6, 2025, true)).toEqual({ day: 25, month: 7, year: 2025 });
  });
  it('tháng nhuận không tồn tại thì trả null', () => {
    expect(lunarToSolar(1, 6, 2026, true)).toBeNull();
  });
});

describe('nextAnniversary', () => {
  const today = { y: 2026, m: 12, d: 8 };
  it('giỗ 6/11 âm rơi vào 14/12/2026', () => {
    const r = nextAnniversary(6, 11, today);
    expect(r.solar).toEqual({ day: 14, month: 12, year: 2026 });
    expect(r.daysLeft).toBe(6);
  });
  it('giỗ đã qua trong năm thì sang năm sau', () => {
    const r = nextAnniversary(12, 3, today);
    expect(r.solar).toEqual({ day: 18, month: 4, year: 2027 });
  });
  it('ngày tiên thường lùi 1 ngày', () => {
    expect(nextAnniversary(6, 11, today, 'eve').solar).toEqual({ day: 13, month: 12, year: 2026 });
  });
  it('hôm nay là ngày giỗ thì còn 0 ngày', () => {
    expect(nextAnniversary(30, 10, today).daysLeft).toBe(0);
  });
});

describe('tiện ích', () => {
  it('can chi', () => {
    expect(canChiYear(2026)).toBe('Bính Ngọ');
    expect(canChiYear(1978)).toBe('Mậu Ngọ');
  });
  it('thứ trong tuần', () => {
    expect(weekdayName({ day: 8, month: 12, year: 2026 })).toBe('Thứ Ba');
  });
});
