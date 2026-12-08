import { describe, expect, it } from 'vitest';
import { anniversaryOf, convertDate, describeDate, validateDate, type DateParts } from './dates';
import { demoData } from './data/demo';

const d = (day: number | null, month: number | null, year: number | null, calendar: 'solar' | 'lunar' = 'solar', leap = false): DateParts => ({
  day,
  month,
  year,
  calendar,
  leap,
});

describe('convertDate', () => {
  it('dương sang âm', () => {
    expect(convertDate(d(18, 4, 2027)).lunar).toEqual({ day: 12, month: 3, year: 2027, leap: false });
  });
  it('âm sang dương', () => {
    expect(convertDate(d(12, 3, 2027, 'lunar')).solar).toEqual({ day: 18, month: 4, year: 2027 });
  });
  it('tháng nhuận', () => {
    expect(convertDate(d(1, 6, 2025, 'lunar', true)).solar).toEqual({ day: 25, month: 7, year: 2025 });
  });
  it('thiếu năm thì không quy đổi', () => {
    expect(convertDate(d(12, 3, null, 'lunar'))).toEqual({ solar: null, lunar: null });
  });
});

describe('validateDate', () => {
  it('ngày không tồn tại', () => {
    expect(validateDate(d(30, 2, 2024))).toMatch(/29 ngày/);
    expect(validateDate(d(29, 2, 2024))).toBeNull();
    expect(validateDate(d(1, 6, 2026, 'lunar', true))).toMatch(/không có tháng 6 nhuận/);
    expect(validateDate(d(1, 6, 2026, 'solar', true))).toMatch(/Chỉ âm lịch/);
  });
});

describe('describeDate', () => {
  it('đủ ngày thì hiện cả hai lịch', () => {
    expect(describeDate(d(9, 12, 2026))).toEqual({ solar: '9/12/2026', lunar: '1/11 năm Bính Ngọ (2026)' });
  });
  it('thiếu thông tin', () => {
    expect(describeDate(d(12, 3, null, 'lunar'))).toEqual({ solar: null, lunar: '12/3 âm lịch' });
    expect(describeDate(d(null, null, 1902))).toEqual({ solar: 'năm 1902', lunar: null });
  });
});

describe('anniversaryOf', () => {
  const an = demoData.persons.find((p) => p.id === 'an')!;
  it('ngày mất âm lịch', () => {
    expect(anniversaryOf(an)).toEqual({ day: 12, month: 3 });
  });
  it('ngày mất dương lịch đủ ngày được đổi sang âm', () => {
    expect(anniversaryOf({ ...an, death_calendar: 'solar', death_day: 18, death_month: 4, death_year: 2027 })).toEqual({ day: 12, month: 3 });
  });
  it('người còn sống không có ngày giỗ', () => {
    expect(anniversaryOf({ ...an, is_living: true })).toBeNull();
  });
});
