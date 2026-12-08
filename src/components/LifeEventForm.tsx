'use client';

import { useState, useTransition } from 'react';
import { addLifeEvent, removeLifeEvent } from '@/app/actions';
import { EVENT_KINDS } from '@/lib/events';
import { DateInput } from './DateInput';
import { ActionForm, Field } from './forms';


export function LifeEventForm({ slug, personId }: { slug: string; personId: string }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost self-start border-dashed">
        Thêm sự kiện trong đời
      </button>
    );
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-serif text-lg font-bold">Thêm sự kiện</h3>
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-xam underline">
          Đóng
        </button>
      </div>
      <ActionForm
        key={key}
        action={async (s, f) => {
          const r = await addLifeEvent(slug, personId, s, f);
          if (!r?.error) setKey((k) => k + 1);
          return r;
        }}
        submitLabel="Thêm vào dòng đời"
      >
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
          <Field label="Sự kiện">
            <input name="title" required maxLength={200} placeholder="Ví dụ: Đỗ Cử nhân khoa Mậu Ngọ" className="field" />
          </Field>
          <Field label="Loại">
            <select name="kind" defaultValue="other" className="field">
              {EVENT_KINDS.map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <DateInput name="ev" label="Thời gian" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Địa điểm">
            <input name="place" maxLength={300} className="field" />
          </Field>
          <Field label="Nguồn tư liệu" hint="Gia phả chữ Hán, lời kể, giấy tờ…">
            <input name="source" maxLength={300} className="field" />
          </Field>
        </div>
        <Field label="Mô tả">
          <textarea name="description" rows={3} maxLength={5000} className="field py-2" />
        </Field>
      </ActionForm>
    </div>
  );
}

export function DeleteEventButton({ slug, eventId }: { slug: string; eventId: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string>();
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => confirm('Xóa sự kiện này?') && start(async () => setErr((await removeLifeEvent(slug, eventId))?.error))}
        className="text-sm text-son underline disabled:opacity-50"
      >
        {pending ? 'Đang xóa…' : 'Xóa'}
      </button>
      {err && <span className="text-sm text-son"> {err}</span>}
    </>
  );
}
