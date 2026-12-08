'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import {
  deleteLifeEvent,
  deleteMedia,
  getClanData,
  getMyRole,
  insertLifeEvent,
  insertPerson,
  linkParents,
  linkSpouse,
  saveMedia,
  updateMedia,
  updatePerson,
  setAvatarFromMedia,
  type PersonFields,
} from '@/lib/data/repo';
import { validateDate, type DateParts } from '@/lib/dates';
import { isDemo } from '@/lib/supabase/config';
import { supabaseServer } from '@/lib/supabase/server';

export type FormState = { error?: string; ok?: string } | undefined;

// ---------------- Đăng nhập, tạo dòng họ (chỉ với Supabase) ----------------
const NEED_SUPABASE = 'Chức năng này cần cấu hình Supabase (xem README).';

export async function sendLoginLink(_: FormState, form: FormData): Promise<FormState> {
  if (isDemo) return { error: NEED_SUPABASE };
  const email = z.email().safeParse(String(form.get('email') ?? '').trim());
  if (!email.success) return { error: 'Email không hợp lệ.' };
  const h = await headers();
  const origin = h.get('origin') ?? `https://${h.get('host')}`;
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithOtp({ email: email.data, options: { emailRedirectTo: `${origin}/auth/callback` } });
  if (error) return { error: 'Không gửi được email: ' + error.message };
  return { ok: 'Đã gửi link đăng nhập. Mở email và bấm vào link để vào.' };
}

export async function signOut() {
  if (!isDemo) await (await supabaseServer()).auth.signOut();
  redirect('/');
}

const clanSchema = z.object({
  name: z.string().trim().min(3, 'Tên dòng họ quá ngắn').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{2,62}$/, 'Địa chỉ chỉ gồm chữ thường không dấu, số và dấu gạch ngang (3–63 ký tự)'),
  origin: z.string().trim().max(200).optional(),
});

export async function createClan(_: FormState, form: FormData): Promise<FormState> {
  if (isDemo) return { error: NEED_SUPABASE };
  const parsed = clanSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const sb = await supabaseServer();
  const { error } = await sb.rpc('create_clan', { p_slug: parsed.data.slug, p_name: parsed.data.name, p_origin: parsed.data.origin || null });
  if (error) return { error: error.code === '23505' ? 'Địa chỉ này đã có dòng họ khác dùng.' : error.message };
  redirect(`/${parsed.data.slug}`);
}

// ---------------- Tiện ích ----------------
/** Lấy dòng họ theo slug và kiểm tra quyền sửa (quản trị hoặc biên tập). */
async function editableClan(slug: string) {
  const data = await getClanData(slug);
  if (!data) throw new Error('Không tìm thấy dòng họ');
  const role = await getMyRole(data.clan.id);
  if (role !== 'admin' && role !== 'editor') throw new Error('Bạn chưa có quyền sửa dòng họ này');
  return data;
}

const str = (form: FormData, k: string, max = 500) => {
  const v = String(form.get(k) ?? '').trim();
  return v ? v.slice(0, max) : null;
};
const int = (form: FormData, k: string, min: number, max: number, label = k) => {
  const raw = String(form.get(k) ?? '').trim();
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${label} phải là số từ ${min} đến ${max}`);
  return n;
};
const bool = (form: FormData, k: string) => form.get(k) === 'on' || form.get(k) === 'true';

/** Đọc bộ ô ngày (DateInput) có tiền tố, ví dụ birth_day, birth_month, birth_year, birth_calendar, birth_leap. */
function readDate(form: FormData, prefix: string, label: string): DateParts {
  const d: DateParts = {
    day: int(form, `${prefix}_day`, 1, 31, `${label} (ngày)`),
    month: int(form, `${prefix}_month`, 1, 12, `${label} (tháng)`),
    year: int(form, `${prefix}_year`, 1000, 2200, `${label} (năm)`),
    calendar: form.get(`${prefix}_calendar`) === 'lunar' ? 'lunar' : 'solar',
    leap: bool(form, `${prefix}_leap`),
  };
  if (d.calendar !== 'lunar') d.leap = false;
  const err = validateDate(d);
  if (err) throw new Error(`${label}: ${err}`);
  return d;
}

const imageFile = (v: FormDataEntryValue | null): File | null =>
  v instanceof File && v.size > 0 && /^image\/(webp|jpeg|png)$/.test(v.type) ? v : null;

const run = async (fn: () => Promise<FormState>): Promise<FormState> => {
  try {
    return await fn();
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Có lỗi xảy ra' };
  }
};

// ---------------- Người ----------------
/** Thêm mới (personId = null) hoặc sửa hồ sơ một người. */
export async function savePerson(slug: string, personId: string | null, _: FormState, form: FormData): Promise<FormState> {
  let targetId = personId;
  const res = await run(async () => {
    const data = await editableClan(slug);
    const ids = new Set(data.persons.map((p) => p.id));
    const ref = (k: string) => {
      const v = str(form, k, 64);
      if (v && !ids.has(v)) throw new Error('Người được chọn không thuộc dòng họ này');
      return v;
    };
    const fullName = str(form, 'full_name', 200);
    if (!fullName) throw new Error('Cần nhập họ tên');
    const gender = String(form.get('gender'));
    const branch = str(form, 'branch_id', 64);
    if (branch && !data.branches.some((b) => b.id === branch)) throw new Error('Chi không hợp lệ');
    const birth = readDate(form, 'birth', 'Ngày sinh');
    const isLiving = bool(form, 'is_living');
    const death = readDate(form, 'death', 'Ngày mất');
    if (isLiving && (death.year || death.month || death.day)) throw new Error('Người còn sống thì không nhập ngày mất (bỏ chọn "Còn sống")');

    const fields: PersonFields = {
      full_name: fullName,
      taboo_name: str(form, 'taboo_name', 100),
      posthumous_name: str(form, 'posthumous_name', 200),
      han_name: str(form, 'han_name', 50),
      gender: gender === 'female' ? 'female' : gender === 'male' ? 'male' : 'unknown',
      generation: int(form, 'generation', 1, 99, 'Đời thứ'),
      birth_order: int(form, 'birth_order', 1, 50, 'Con thứ'),
      branch_id: branch,
      is_living: isLiving,
      is_outside_clan: bool(form, 'is_outside_clan'),
      natal_family: str(form, 'natal_family'),
      birth_day: birth.day, birth_month: birth.month, birth_year: birth.year, birth_calendar: birth.calendar, birth_lunar_leap: birth.leap,
      birth_place: str(form, 'birth_place', 300),
      death_day: death.day, death_month: death.month, death_year: death.year, death_calendar: death.calendar, death_lunar_leap: death.leap,
      burial_place: str(form, 'burial_place', 300),
      occupation: str(form, 'occupation', 200),
      biography: str(form, 'biography', 20000),
    };

    if (personId) {
      if (!ids.has(personId)) throw new Error('Không tìm thấy người này');
      await updatePerson(data.clan.id, personId, fields);
    } else {
      targetId = await insertPerson(data.clan.id, fields);
      await linkParents(data.clan.id, targetId, [ref('father_id'), ref('mother_id')].filter((x): x is string => !!x));
      const spouseOf = ref('spouse_of');
      if (spouseOf) await linkSpouse(data.clan.id, spouseOf, targetId, int(form, 'married_year', 1000, 2200, 'Năm kết hôn'));
    }
    const avatar = imageFile(form.get('avatar'));
    if (avatar) {
      await saveMedia(data.clan.id, targetId!, avatar, {
        kind: 'avatar', caption: 'Ảnh đại diện', year: null,
        width: int(form, 'avatar_w', 1, 10000), height: int(form, 'avatar_h', 1, 10000),
      });
    }
    return undefined;
  });
  if (res?.error) return res;
  revalidatePath(`/${slug}`, 'layout');
  redirect(`/${slug}/nguoi/${targetId}`);
}

// ---------------- Ảnh ----------------
export async function uploadPhotos(slug: string, personId: string, _: FormState, form: FormData): Promise<FormState> {
  return run(async () => {
    const data = await editableClan(slug);
    if (!data.persons.some((p) => p.id === personId)) throw new Error('Không tìm thấy người này');
    const files = form.getAll('photos').map(imageFile).filter((f): f is File => !!f);
    if (!files.length) throw new Error('Chọn ít nhất một ảnh (JPG, PNG, WebP)');
    if (files.length > 20) throw new Error('Mỗi lần tải tối đa 20 ảnh');
    const dims = String(form.get('dims') ?? '').split(';');
    const kind = form.get('kind') === 'avatar' ? 'avatar' : form.get('kind') === 'document' ? 'document' : 'photo';
    const caption = str(form, 'caption', 300);
    const year = int(form, 'year', 1000, 2200, 'Năm chụp');
    for (let i = 0; i < files.length; i++) {
      const [w, h] = (dims[i] ?? '').split('x').map(Number);
      await saveMedia(data.clan.id, personId, files[i], {
        kind: kind === 'avatar' && i > 0 ? 'photo' : kind,
        caption,
        year,
        width: w || null,
        height: h || null,
      });
    }
    revalidatePath(`/${slug}`, 'layout');
    return { ok: kind === 'avatar' ? 'Đã cập nhật ảnh đại diện.' : `Đã tải lên ${files.length} ảnh.` };
  });
}

export async function makeAvatar(slug: string, mediaId: string): Promise<FormState> {
  return run(async () => {
    const data = await editableClan(slug);
    await setAvatarFromMedia(data.clan.id, mediaId);
    revalidatePath(`/${slug}`, 'layout');
    return { ok: 'Đã đặt làm ảnh đại diện.' };
  });
}

export async function editMedia(slug: string, mediaId: string, caption: string, year: string): Promise<FormState> {
  return run(async () => {
    const data = await editableClan(slug);
    const y = year.trim() ? Number(year) : null;
    if (y != null && (!Number.isInteger(y) || y < 1000 || y > 2200)) throw new Error('Năm không hợp lệ');
    await updateMedia(data.clan.id, mediaId, { caption: caption.trim().slice(0, 300) || null, year: y });
    revalidatePath(`/${slug}`, 'layout');
    return { ok: 'Đã lưu.' };
  });
}

export async function removeMedia(slug: string, mediaId: string): Promise<FormState> {
  return run(async () => {
    const data = await editableClan(slug);
    await deleteMedia(data.clan.id, mediaId);
    revalidatePath(`/${slug}`, 'layout');
    return { ok: 'Đã xóa ảnh.' };
  });
}

// ---------------- Sự kiện trong đời ----------------
export async function addLifeEvent(slug: string, personId: string, _: FormState, form: FormData): Promise<FormState> {
  return run(async () => {
    const data = await editableClan(slug);
    if (!data.persons.some((p) => p.id === personId)) throw new Error('Không tìm thấy người này');
    const title = str(form, 'title', 200);
    if (!title) throw new Error('Cần nhập tên sự kiện');
    const d = readDate(form, 'ev', 'Ngày sự kiện');
    await insertLifeEvent(data.clan.id, {
      person_id: personId,
      kind: str(form, 'kind', 30) ?? 'other',
      title,
      day: d.day, month: d.month, year: d.year, calendar: d.calendar, lunar_leap: d.leap,
      place: str(form, 'place', 300),
      description: str(form, 'description', 5000),
      source: str(form, 'source', 300),
    });
    revalidatePath(`/${slug}`, 'layout');
    return { ok: 'Đã thêm sự kiện.' };
  });
}

export async function removeLifeEvent(slug: string, eventId: string): Promise<FormState> {
  return run(async () => {
    const data = await editableClan(slug);
    await deleteLifeEvent(data.clan.id, eventId);
    revalidatePath(`/${slug}`, 'layout');
    return { ok: 'Đã xóa sự kiện.' };
  });
}
