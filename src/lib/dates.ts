// Ngày tháng trong gia phả: nhập theo dương hoặc âm lịch, có thể thiếu ngày/tháng/năm.
// Khi đủ ngày-tháng-năm thì tự quy đổi sang lịch còn lại.
import { canChiYear, jdFromDate, lunarMonthLength, lunarToSolar, solarToLunar, type LunarDate, type SolarDate } from './lunar';
import type { CalendarKind, Person } from './types';

export type DateParts = {
  day: number | null;
  month: number | null;
  year: number | null;
  calendar: CalendarKind;
  leap: boolean;
};

export const emptyDate = (calendar: CalendarKind = 'solar'): DateParts => ({ day: null, month: null, year: null, calendar, leap: false });

export function solarMonthLength(month: number, year: number): number {
  return jdFromDate(1, month === 12 ? 1 : month + 1, month === 12 ? year + 1 : year) - jdFromDate(1, month, year);
}

/** Lỗi nhập liệu bằng tiếng Việt, hoặc null nếu hợp lệ. */
export function validateDate(d: DateParts): string | null {
  if (d.month != null && (d.month < 1 || d.month > 12)) return 'Tháng phải từ 1 đến 12';
  if (d.day != null && (d.day < 1 || d.day > (d.calendar === 'lunar' ? 30 : 31))) return 'Ngày không hợp lệ';
  if (d.year != null && (d.year < 1000 || d.year > 2200)) return 'Năm phải từ 1000 đến 2200';
  if (d.day != null && d.month == null) return 'Có ngày thì cần có tháng';
  if (d.leap && d.calendar !== 'lunar') return 'Chỉ âm lịch mới có tháng nhuận';
  if (d.day != null && d.month != null && d.year != null) {
    if (d.calendar === 'solar') {
      if (d.day > solarMonthLength(d.month, d.year)) return `Tháng ${d.month}/${d.year} chỉ có ${solarMonthLength(d.month, d.year)} ngày`;
    } else {
      const len = lunarMonthLength(d.month, d.year, d.leap);
      if (!len) return `Năm ${d.year} âm lịch không có tháng ${d.month} nhuận`;
      if (d.day > len) return `Tháng ${d.month}${d.leap ? ' nhuận' : ''} năm ${d.year} âm lịch chỉ có ${len} ngày`;
    }
  }
  return null;
}

/** Quy đổi sang cả hai lịch khi đủ ngày-tháng-năm. */
export function convertDate(d: DateParts): { solar: SolarDate | null; lunar: LunarDate | null } {
  if (d.day == null || d.month == null || d.year == null || validateDate(d)) {
    return { solar: null, lunar: null };
  }
  if (d.calendar === 'solar') {
    const solar = { day: d.day, month: d.month, year: d.year };
    return { solar, lunar: solarToLunar(d.day, d.month, d.year) };
  }
  const solar = lunarToSolar(d.day, d.month, d.year, d.leap);
  return { solar, lunar: solar ? { day: d.day, month: d.month, year: d.year, leap: d.leap } : null };
}

export const fmtSolar = (s: SolarDate) => `${s.day}/${s.month}/${s.year}`;
export const fmtLunar = (l: LunarDate) => `${l.day}/${l.month}${l.leap ? ' nhuận' : ''} năm ${canChiYear(l.year)} (${l.year})`;

/** Hai dòng hiển thị: dương lịch và âm lịch (dòng nào không xác định được thì null). */
export function describeDate(d: DateParts): { solar: string | null; lunar: string | null } {
  const c = convertDate(d);
  if (c.solar && c.lunar) return { solar: fmtSolar(c.solar), lunar: fmtLunar(c.lunar) };
  // Thiếu thông tin: hiển thị đúng phần đã biết, theo lịch đã nhập
  const m = d.month != null ? `${d.month}${d.leap ? ' nhuận' : ''}` : null;
  let text: string | null = null;
  if (d.calendar === 'lunar') {
    const y = d.year != null ? `năm ${canChiYear(d.year)} (${d.year})` : null;
    if (d.day != null && m) text = `${d.day}/${m} âm lịch${y ? ` ${y}` : ''}`;
    else if (m) text = `tháng ${m} âm lịch${y ? ` ${y}` : ''}`;
    else if (y) text = y;
  } else {
    if (d.day != null && m) text = d.year != null ? `${d.day}/${m}/${d.year}` : `${d.day}/${m} (chưa rõ năm)`;
    else if (m) text = d.year != null ? `tháng ${m}/${d.year}` : `tháng ${m}`;
    else if (d.year != null) text = `năm ${d.year}`;
  }
  if (!text) return { solar: null, lunar: null };
  return d.calendar === 'lunar' ? { solar: null, lunar: text } : { solar: text, lunar: null };
}

export const personBirth = (p: Person): DateParts => ({
  day: p.birth_day,
  month: p.birth_month,
  year: p.birth_year,
  calendar: p.birth_calendar,
  leap: p.birth_lunar_leap,
});

export const personDeath = (p: Person): DateParts => ({
  day: p.death_day,
  month: p.death_month,
  year: p.death_year,
  calendar: p.death_calendar,
  leap: p.death_lunar_leap,
});

/** Năm dương lịch (để tính tuổi, sắp xếp). Năm âm lịch được quy về năm dương khi đủ ngày. */
export function solarYear(d: DateParts): number | null {
  return convertDate(d).solar?.year ?? d.year;
}

/**
 * Ngày giỗ (âm lịch) của người đã mất.
 * - Nhập âm lịch: dùng ngày/tháng đã nhập (tháng nhuận giỗ vào tháng thường).
 * - Nhập dương lịch đủ ngày-tháng-năm: tự quy đổi sang âm lịch.
 */
export function anniversaryOf(p: Person): { day: number; month: number } | null {
  if (p.is_living) return null;
  const d = personDeath(p);
  if (d.calendar === 'lunar') return d.day && d.month ? { day: d.day, month: d.month } : null;
  const l = convertDate(d).lunar;
  return l ? { day: l.day, month: l.month } : null;
}

/** Tuổi thọ theo cách tính truyền thống (tuổi mụ): năm mất − năm sinh + 1. */
export function ageAtDeath(p: Person): number | null {
  if (p.is_living) return null;
  const b = solarYear(personBirth(p));
  const dth = solarYear(personDeath(p));
  return b && dth && dth >= b ? dth - b + 1 : null;
}
