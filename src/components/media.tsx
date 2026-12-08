'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { editMedia, makeAvatar, removeMedia, uploadPhotos, type FormState } from '@/app/actions';
import { AVATAR_SIDE, PHOTO_SIDE, compressImage, type Compressed } from '@/lib/image';
import type { Media } from '@/lib/types';

function Notice({ state }: { state: FormState }) {
  if (!state) return null;
  return state.error ? (
    <p role="alert" className="rounded-lg bg-[#F8E3E0] px-3 py-2 text-son">
      {state.error}
    </p>
  ) : (
    <p role="status" className="rounded-lg bg-[#EAF2E3] px-3 py-2 text-[#2F5A1E]">
      {state.ok}
    </p>
  );
}

/** Chọn ảnh đại diện trong form thêm/sửa người: nén, cắt vuông và gắn vào ô file "avatar". */
export function AvatarPicker({ current }: { current?: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [img, setImg] = useState<Compressed | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onPick(f: File | undefined) {
    setErr(null);
    if (!f) return;
    setBusy(true);
    try {
      const c = await compressImage(f, AVATAR_SIDE, true);
      const dt = new DataTransfer();
      dt.items.add(c.file);
      input.current!.files = dt.files;
      setImg(c);
    } catch (e) {
      input.current!.value = '';
      setImg(null);
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const src = img?.preview ?? current;
  return (
    <div className="flex items-center gap-4">
      <div className="grid size-28 flex-none place-items-center overflow-hidden rounded-xl border-2 border-dashed border-vien bg-white text-center text-sm text-xam">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt="Ảnh đại diện" className="size-full object-cover" /> : 'Chưa có ảnh'}
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="font-semibold">Ảnh đại diện</span>
        <input ref={input} type="file" name="avatar" accept="image/jpeg,image/png,image/webp" onChange={(e) => onPick(e.target.files?.[0])} className="text-sm" />
        <input type="hidden" name="avatar_w" value={img?.width ?? ''} />
        <input type="hidden" name="avatar_h" value={img?.height ?? ''} />
        <span className="text-sm text-xam">{busy ? 'Đang nén ảnh…' : 'JPG/PNG, tự cắt vuông và nén nhỏ trước khi tải lên.'}</span>
        {err && <span className="text-sm text-son">{err}</span>}
      </div>
    </div>
  );
}

/** Nút đổi ảnh đại diện ngay trên đầu trang hồ sơ. */
export function ChangeAvatarButton({ slug, personId }: { slug: string; personId: string }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormState>();
  const ref = useRef<HTMLInputElement>(null);
  async function onPick(f: File | undefined) {
    if (!f) return;
    try {
      const c = await compressImage(f, AVATAR_SIDE, true);
      const fd = new FormData();
      fd.append('photos', c.file);
      fd.append('dims', `${c.width}x${c.height}`);
      fd.append('kind', 'avatar');
      start(async () => setState(await uploadPhotos(slug, personId, undefined, fd)));
    } catch (e) {
      setState({ error: (e as Error).message });
    } finally {
      if (ref.current) ref.current.value = '';
    }
  }
  return (
    <div className="flex flex-col gap-1">
      <label className={`btn cursor-pointer border border-[#E9C9A8] ${pending ? 'opacity-60' : ''}`}>
        {pending ? 'Đang tải ảnh…' : 'Đổi ảnh đại diện'}
        <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={pending} onChange={(e) => onPick(e.target.files?.[0])} />
      </label>
      {state?.error && <span className="text-sm text-dong-nhat">{state.error}</span>}
    </div>
  );
}

/** Thư viện ảnh đời sống và tư liệu của một người: tải nhiều ảnh, xem lớn, sửa chú thích, đặt làm ảnh đại diện, xóa. */
export function PhotoGallery({
  slug,
  personId,
  media,
  avatarPath,
  canEdit,
}: {
  slug: string;
  personId: string;
  media: Media[];
  avatarPath: string | null;
  canEdit: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'photo' | 'document'>('all');
  const shown = media.filter((m) => filter === 'all' || (filter === 'photo' ? m.kind !== 'document' : m.kind === 'document'));
  const years = [...new Set(shown.map((m) => m.year ?? 0))].sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-6">
      {canEdit && <UploadPanel slug={slug} personId={personId} />}

      <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Lọc ảnh">
        {(
          [
            ['all', `Tất cả (${media.length})`],
            ['photo', 'Ảnh đời sống'],
            ['document', 'Tư liệu, giấy tờ'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={filter === k}
            onClick={() => setFilter(k)}
            className={`min-h-10 rounded-full border px-4 text-sm ${filter === k ? 'border-son bg-son text-white' : 'border-vien bg-white hover:bg-son-nhat'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="text-xam">{media.length ? 'Không có ảnh trong mục này.' : 'Chưa có ảnh nào. Con cháu có thể góp ảnh chân dung, ảnh gia đình, giấy tờ, sắc phong…'}</p>
      ) : (
        years.map((y) => (
          <section key={y}>
            <h3 className="mb-2 font-serif text-lg font-bold text-son">{y ? `Năm ${y}` : 'Chưa rõ năm'}</h3>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
              {shown
                .filter((m) => (m.year ?? 0) === y)
                .map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => setOpen(shown.indexOf(m))} className="group relative block w-full overflow-hidden rounded-xl border border-vien bg-white text-left">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.url} alt={m.caption ?? ''} loading="lazy" className="aspect-square w-full object-cover transition group-hover:scale-105" />
                      {m.path === avatarPath && <span className="absolute top-1.5 left-1.5 rounded-full bg-dong px-2 py-0.5 text-xs font-semibold text-muc">Ảnh đại diện</span>}
                      {m.kind === 'document' && <span className="absolute top-1.5 right-1.5 rounded-full bg-muc/80 px-2 py-0.5 text-xs text-white">Tư liệu</span>}
                      {m.caption && <span className="block truncate px-2 py-1.5 text-sm">{m.caption}</span>}
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}

      {open != null && shown[open] && (
        <Lightbox
          slug={slug}
          items={shown}
          index={open}
          setIndex={setOpen}
          canEdit={canEdit}
          isAvatar={shown[open].path === avatarPath}
        />
      )}
    </div>
  );
}

function UploadPanel({ slug, personId }: { slug: string; personId: string }) {
  const [files, setFiles] = useState<Compressed[]>([]);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<FormState>();
  const [pending, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  async function onPick(list: FileList | null) {
    setState(undefined);
    if (!list?.length) return;
    setBusy(true);
    const ok: Compressed[] = [];
    const errs: string[] = [];
    for (const f of Array.from(list).slice(0, 20)) {
      try {
        ok.push(await compressImage(f, PHOTO_SIDE));
      } catch (e) {
        errs.push((e as Error).message);
      }
    }
    setFiles((x) => [...x, ...ok].slice(0, 20));
    if (errs.length) setState({ error: errs.join(' ') });
    setBusy(false);
  }

  function submit(form: FormData) {
    if (!files.length) return setState({ error: 'Chọn ít nhất một ảnh.' });
    form.delete('picker');
    for (const c of files) form.append('photos', c.file);
    form.set('dims', files.map((c) => `${c.width}x${c.height}`).join(';'));
    start(async () => {
      const r = await uploadPhotos(slug, personId, undefined, form);
      setState(r);
      if (!r?.error) {
        files.forEach((c) => URL.revokeObjectURL(c.preview));
        setFiles([]);
        formRef.current?.reset();
      }
    });
  }

  return (
    <form ref={formRef} action={submit} className="card flex flex-col gap-3 p-4">
      <div className="font-serif text-lg font-bold">Tải ảnh lên</div>
      <label className="grid min-h-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-vien bg-white px-4 py-5 text-center hover:bg-son-nhat">
        <span>
          <b className="text-son">Bấm để chọn ảnh</b> (chọn được nhiều ảnh, tối đa 20)
          <br />
          <span className="text-sm text-xam">JPG, PNG, WebP. Ảnh được nén nhỏ trước khi tải lên.</span>
        </span>
        <input name="picker" type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onPick(e.target.files)} />
      </label>
      {busy && <p className="text-sm text-xam">Đang nén ảnh…</p>}
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {files.map((c, i) => (
            <li key={c.preview} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.preview} alt="" className="size-20 rounded-lg object-cover" />
              <button
                type="button"
                aria-label="Bỏ ảnh này"
                onClick={() => setFiles((x) => x.filter((_, j) => j !== i))}
                className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-muc text-white"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px_200px]">
        <label className="flex flex-col gap-1 text-sm">
          Chú thích (chung cho các ảnh)
          <input name="caption" maxLength={300} placeholder="Ví dụ: Lễ mừng thọ 80 tuổi tại nhà thờ họ" className="field" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Năm chụp
          <input name="year" type="number" min={1000} max={2200} className="field" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Loại
          <select name="kind" className="field">
            <option value="photo">Ảnh đời sống</option>
            <option value="document">Tư liệu, giấy tờ, sắc phong</option>
            <option value="avatar">Ảnh đại diện (ảnh đầu tiên)</option>
          </select>
        </label>
      </div>
      <Notice state={state} />
      <button className="btn btn-primary self-start" disabled={pending || busy || !files.length}>
        {pending ? 'Đang tải lên…' : files.length ? `Tải lên ${files.length} ảnh` : 'Tải lên'}
      </button>
    </form>
  );
}

function Lightbox({
  slug,
  items,
  index,
  setIndex,
  canEdit,
  isAvatar,
}: {
  slug: string;
  items: Media[];
  index: number;
  setIndex: (i: number | null) => void;
  canEdit: boolean;
  isAvatar: boolean;
}) {
  const m = items[index];
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormState>();
  const [caption, setCaption] = useState(m.caption ?? '');
  const [year, setYear] = useState(m.year?.toString() ?? '');

  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    setCaption(m.caption ?? '');
    setYear(m.year?.toString() ?? '');
    setState(undefined);
  }, [m]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') setIndex((index + 1) % items.length);
      if (e.key === 'ArrowLeft') setIndex((index - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, items.length, setIndex]);

  const act = (fn: () => Promise<FormState>, close = false) =>
    start(async () => {
      const r = await fn();
      setState(r);
      if (close && !r?.error) setIndex(null);
    });

  return (
    <dialog
      ref={dialog}
      onClose={() => setIndex(null)}
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      aria-label={m.caption ?? 'Ảnh'}
      className="m-auto max-h-[95vh] w-[min(1100px,95vw)] overflow-hidden rounded-2xl bg-muc p-0 text-white backdrop:bg-black/70"
    >
      <div className="grid max-h-[95vh] lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative grid min-h-[50vh] place-items-center bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={m.url} alt={m.caption ?? ''} className="max-h-[80vh] w-auto object-contain" />
          {items.length > 1 && (
            <>
              <button type="button" aria-label="Ảnh trước" onClick={() => setIndex((index - 1 + items.length) % items.length)} className="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-2xl hover:bg-white/30">
                ‹
              </button>
              <button type="button" aria-label="Ảnh sau" onClick={() => setIndex((index + 1) % items.length)} className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-2xl hover:bg-white/30">
                ›
              </button>
            </>
          )}
        </div>
        <div className="flex flex-col gap-3 overflow-y-auto p-5">
          <div className="flex items-start justify-between gap-2">
            <span className="text-sm text-dong-nhat">
              Ảnh {index + 1}/{items.length}
              {m.width && m.height ? ` · ${m.width}×${m.height}` : ''}
            </span>
            <button type="button" aria-label="Đóng" onClick={() => dialog.current?.close()} className="grid size-9 place-items-center rounded-full bg-white/10 text-xl hover:bg-white/25">
              ×
            </button>
          </div>
          {canEdit ? (
            <>
              <label className="flex flex-col gap-1 text-sm">
                Chú thích
                <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={3} maxLength={300} className="rounded-lg bg-white/10 p-2 text-white" />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Năm chụp
                <input value={year} onChange={(e) => setYear(e.target.value)} type="number" min={1000} max={2200} className="rounded-lg bg-white/10 p-2 text-white" />
              </label>
              <button type="button" disabled={pending} onClick={() => act(() => editMedia(slug, m.id, caption, year))} className="btn btn-gold">
                Lưu chú thích
              </button>
              <button type="button" disabled={pending || isAvatar} onClick={() => act(() => makeAvatar(slug, m.id))} className="btn border border-white/30">
                {isAvatar ? 'Đang là ảnh đại diện' : 'Đặt làm ảnh đại diện'}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => confirm('Xóa ảnh này khỏi gia phả? Không thể hoàn tác.') && act(() => removeMedia(slug, m.id), true)}
                className="btn border border-[#E9A8A8] text-[#FFD9D9]"
              >
                Xóa ảnh
              </button>
            </>
          ) : (
            <>
              <p>{m.caption || 'Không có chú thích'}</p>
              {m.year && <p className="text-sm text-dong-nhat">Năm {m.year}</p>}
            </>
          )}
          <a href={m.url} target="_blank" rel="noreferrer" className="text-sm text-dong-nhat underline">
            Mở ảnh gốc
          </a>
          {state?.error && <p className="text-sm text-[#FFD9D9]">{state.error}</p>}
          {state?.ok && <p className="text-sm text-[#CFE8BF]">{state.ok}</p>}
        </div>
      </div>
    </dialog>
  );
}
