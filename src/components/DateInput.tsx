'use client';

import { useId, useState } from 'react';
import { convertDate, fmtLunar, fmtSolar, validateDate, type DateParts } from '@/lib/dates';
import { canChiYear, weekdayName } from '@/lib/lunar';

const num = (v: string) => (v.trim() === '' ? null : Number(v));

/**
 * Nhập ngày theo dương lịch hoặc âm lịch, có thể bỏ trống ngày/tháng/năm.
 * Khi đủ ngày-tháng-năm thì hiện ngay ngày tương ứng ở lịch còn lại, và có nút đổi qua lại.
 * Gửi lên server các ô: {name}_day, {name}_month, {name}_year, {name}_calendar, {name}_leap.
 */
export function DateInput({
  name,
  label,
  defaultValue,
  hint,
}: {
  name: string;
  label: string;
  defaultValue?: DateParts;
  hint?: string;
}) {
  const id = useId();
  const [d, setD] = useState<DateParts>(defaultValue ?? { day: null, month: null, year: null, calendar: 'solar', leap: false });
  const set = (patch: Partial<DateParts>) => setD((x) => ({ ...x, ...patch }));
  const error = validateDate(d);
  const conv = convertDate(d);
  const lunar = d.calendar === 'lunar';

  function switchCalendar(to: 'solar' | 'lunar') {
    if (to === d.calendar) return;
    // Đủ ngày thì quy đổi luôn giá trị; thiếu thì chỉ đổi loại lịch
    if (to === 'lunar' && conv.lunar) setD({ ...conv.lunar, calendar: 'lunar' });
    else if (to === 'solar' && conv.solar) setD({ ...conv.solar, calendar: 'solar', leap: false });
    else set({ calendar: to, leap: false });
  }

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={`${id}-out`}>
      <legend className="mb-1 font-semibold">{label}</legend>
      <input type="hidden" name={`${name}_calendar`} value={d.calendar} />
      <div className="flex flex-wrap items-end gap-2">
        <div role="radiogroup" aria-label="Loại lịch" className="flex rounded-lg border border-vien bg-white p-0.5">
          {(['solar', 'lunar'] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={d.calendar === c}
              onClick={() => switchCalendar(c)}
              className={`min-h-10 rounded-md px-3 text-sm font-semibold ${d.calendar === c ? 'bg-son text-white' : 'text-xam hover:bg-son-nhat'}`}
            >
              {c === 'solar' ? 'Dương lịch' : 'Âm lịch'}
            </button>
          ))}
        </div>
        <label className="flex flex-col text-sm text-xam">
          Ngày
          <input
            name={`${name}_day`}
            inputMode="numeric"
            type="number"
            min={1}
            max={lunar ? 30 : 31}
            value={d.day ?? ''}
            onChange={(e) => set({ day: num(e.target.value) })}
            className="field w-20 text-muc"
          />
        </label>
        <label className="flex flex-col text-sm text-xam">
          Tháng
          <input
            name={`${name}_month`}
            inputMode="numeric"
            type="number"
            min={1}
            max={12}
            value={d.month ?? ''}
            onChange={(e) => set({ month: num(e.target.value) })}
            className="field w-20 text-muc"
          />
        </label>
        <label className="flex flex-col text-sm text-xam">
          Năm
          <input
            name={`${name}_year`}
            inputMode="numeric"
            type="number"
            min={1000}
            max={2200}
            value={d.year ?? ''}
            onChange={(e) => set({ year: num(e.target.value) })}
            className="field w-28 text-muc"
          />
        </label>
        {lunar && (
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name={`${name}_leap`} checked={d.leap} onChange={(e) => set({ leap: e.target.checked })} className="size-5 accent-son" />
            Tháng nhuận
          </label>
        )}
      </div>
      <output id={`${id}-out`} aria-live="polite" className="text-sm">
        {error ? (
          <span className="text-son">{error}</span>
        ) : conv.solar && conv.lunar ? (
          lunar ? (
            <span className="text-[#2F5A1E]">
              Dương lịch: <b>{weekdayName(conv.solar)}, {fmtSolar(conv.solar)}</b>
            </span>
          ) : (
            <span className="text-[#2F5A1E]">
              Âm lịch: <b>{fmtLunar(conv.lunar)}</b> · {weekdayName(conv.solar)}
            </span>
          )
        ) : d.year != null ? (
          <span className="text-xam">
            {lunar ? `Năm ${canChiYear(d.year)}. ` : ''}Nhập đủ ngày, tháng, năm để tự đổi sang {lunar ? 'dương' : 'âm'} lịch.
          </span>
        ) : (
          <span className="text-xam">{hint ?? 'Có thể chỉ nhập năm nếu không rõ ngày tháng.'}</span>
        )}
      </output>
    </fieldset>
  );
}
