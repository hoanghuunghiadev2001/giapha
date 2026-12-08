import 'server-only';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { isDemo } from '../supabase/config';
import { supabaseServer } from '../supabase/server';
import type { Clan, ClanData, LifeEvent, Media, MediaKind, Person, Role } from '../types';
import { demoClan, demoData, demoEvents } from './demo';

export type Viewer = { id: string; email: string | null } | null;

// ---------------- Chế độ demo: dữ liệu trong bộ nhớ, file ảnh trong thư mục .demo-uploads ----------------
type DemoState = { data: ClanData; events: LifeEvent[]; media: Media[] };
const g = globalThis as unknown as { __giaphaDemo?: DemoState };
function demo(): DemoState {
  g.__giaphaDemo ??= { data: structuredClone(demoData), events: structuredClone(demoEvents), media: [] };
  return g.__giaphaDemo;
}
export const DEMO_UPLOAD_DIR = path.join(process.cwd(), '.demo-uploads');

const SIGN_SECONDS = 60 * 60;

/** Đổi đường dẫn trong kho thành link xem được. */
async function signPaths(paths: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const list = [...new Set(paths.filter(Boolean))];
  if (!list.length) return out;
  if (isDemo) {
    for (const p of list) out.set(p, `/api/demo-file/${encodeURIComponent(p)}`);
    return out;
  }
  const sb = await supabaseServer();
  const { data } = await sb.storage.from('media').createSignedUrls(list, SIGN_SECONDS);
  for (const r of data ?? []) if (r.path && r.signedUrl) out.set(r.path, r.signedUrl);
  return out;
}

// ---------------- Đọc ----------------
export const getViewer = cache(async (): Promise<Viewer> => {
  if (isDemo) return null;
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
});

export async function listMyClans(): Promise<(Clan & { role: Role })[]> {
  if (isDemo) return [{ ...demoClan, role: 'admin' }];
  const viewer = await getViewer();
  if (!viewer) return [];
  const sb = await supabaseServer();
  const { data, error } = await sb.from('clan_members').select('role, clans(*)').eq('user_id', viewer.id).eq('approved', true);
  if (error) throw error;
  return (data ?? []).flatMap((r) => {
    const c = r.clans as unknown as Clan | null;
    return c ? [{ ...c, role: r.role as Role }] : [];
  });
}

/** Toàn bộ dữ liệu một dòng họ; ảnh đại diện đã đổi sang link xem được. */
export const getClanData = cache(async (slug: string): Promise<ClanData | null> => {
  let data: ClanData;
  if (isDemo) {
    if (slug !== demoClan.slug) return null;
    data = { ...demo().data, persons: demo().data.persons.map((p) => ({ ...p })) };
  } else {
    const sb = await supabaseServer();
    const { data: clan } = await sb.from('clans').select('*').eq('slug', slug).maybeSingle();
    if (!clan) return null;
    const [branches, persons, unions, links] = await Promise.all([
      sb.from('branches').select('*').eq('clan_id', clan.id).order('sort_order'),
      sb.from('persons').select('*').eq('clan_id', clan.id).order('generation').limit(20000),
      sb.from('unions').select('*').eq('clan_id', clan.id),
      sb.from('parent_child').select('*').eq('clan_id', clan.id).limit(40000),
    ]);
    for (const r of [branches, persons, unions, links]) if (r.error) throw r.error;
    data = { clan, branches: branches.data!, persons: persons.data!, unions: unions.data!, links: links.data! };
  }
  const urls = await signPaths(data.persons.map((p) => p.avatar_url ?? ''));
  for (const p of data.persons) {
    p.avatar_path = p.avatar_url;
    if (p.avatar_url) p.avatar_url = urls.get(p.avatar_url) ?? null;
  }
  return data;
});

export const getMyRole = cache(async (clanId: string): Promise<Role | null> => {
  if (isDemo) return 'admin';
  const viewer = await getViewer();
  if (!viewer) return null;
  const sb = await supabaseServer();
  const { data } = await sb.from('clan_members').select('role').eq('clan_id', clanId).eq('user_id', viewer.id).eq('approved', true).maybeSingle();
  return (data?.role as Role) ?? null;
});

export async function getLifeEvents(personId: string): Promise<LifeEvent[]> {
  if (isDemo) return demo().events.filter((e) => e.person_id === personId);
  const sb = await supabaseServer();
  const { data, error } = await sb.from('life_events').select('*').eq('person_id', personId).order('year');
  if (error) throw error;
  return data ?? [];
}

export async function listMedia(personId: string): Promise<Media[]> {
  let rows: Omit<Media, 'url'>[];
  if (isDemo) rows = demo().media.filter((m) => m.person_id === personId);
  else {
    const sb = await supabaseServer();
    const { data, error } = await sb.from('media').select('*').eq('person_id', personId).order('year', { nullsFirst: false }).order('created_at');
    if (error) throw error;
    rows = data ?? [];
  }
  const urls = await signPaths(rows.map((r) => r.path));
  return rows.map((r) => ({ ...r, url: urls.get(r.path) ?? '' })).filter((m) => m.url);
}

// ---------------- Ghi ----------------
export type PersonFields = Omit<Person, 'id' | 'clan_id' | 'avatar_url' | 'avatar_path'>;

export async function insertPerson(clanId: string, fields: PersonFields): Promise<string> {
  if (isDemo) {
    const id = randomUUID();
    demo().data.persons.push({ ...fields, id, clan_id: clanId, avatar_url: null });
    return id;
  }
  const sb = await supabaseServer();
  const { data, error } = await sb.from('persons').insert({ ...fields, clan_id: clanId }).select('id').single();
  if (error) throw new Error(error.message);
  return data.id;
}

export async function updatePerson(clanId: string, id: string, fields: PersonFields): Promise<void> {
  if (isDemo) {
    const p = demo().data.persons.find((x) => x.id === id && x.clan_id === clanId);
    if (!p) throw new Error('Không tìm thấy người này');
    Object.assign(p, fields);
    return;
  }
  const sb = await supabaseServer();
  const { error } = await sb.from('persons').update(fields).eq('id', id).eq('clan_id', clanId);
  if (error) throw new Error(error.message);
}

export async function linkParents(clanId: string, childId: string, parentIds: string[]) {
  if (!parentIds.length) return;
  if (isDemo) {
    for (const parent_id of parentIds) demo().data.links.push({ clan_id: clanId, parent_id, child_id: childId, kind: 'biological' });
    return;
  }
  const sb = await supabaseServer();
  const { error } = await sb.from('parent_child').insert(parentIds.map((parent_id) => ({ clan_id: clanId, parent_id, child_id: childId })));
  if (error) throw new Error('Chưa nối được cha mẹ: ' + error.message);
}

export async function linkSpouse(clanId: string, inClanId: string, spouseId: string, marriedYear: number | null) {
  if (isDemo) {
    const n = demo().data.unions.filter((u) => u.partner_a === inClanId || u.partner_b === inClanId).length;
    demo().data.unions.push({
      id: randomUUID(), clan_id: clanId, partner_a: inClanId, partner_b: spouseId,
      kind: n ? 'secondary' : 'primary', sort_order: n + 1, married_year: marriedYear,
    });
    return;
  }
  const sb = await supabaseServer();
  const { count } = await sb.from('unions').select('id', { count: 'exact', head: true }).or(`partner_a.eq.${inClanId},partner_b.eq.${inClanId}`);
  const { error } = await sb.from('unions').insert({
    clan_id: clanId, partner_a: inClanId, partner_b: spouseId,
    kind: count ? 'secondary' : 'primary', sort_order: (count ?? 0) + 1, married_year: marriedYear,
  });
  if (error) throw new Error('Chưa nối được vợ/chồng: ' + error.message);
}

/** Lưu một file ảnh (đã nén ở trình duyệt) và ghi nhận vào thư viện ảnh của người. */
export async function saveMedia(
  clanId: string,
  personId: string,
  file: File,
  meta: { kind: MediaKind; caption: string | null; year: number | null; width: number | null; height: number | null },
): Promise<Media> {
  const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : file.type === 'image/jpeg' ? 'jpg' : 'webp';
  const filePath = `${clanId}/${personId}/${randomUUID()}.${ext}`;
  const row = { id: randomUUID(), clan_id: clanId, person_id: personId, path: filePath, ...meta, created_at: new Date().toISOString() };
  if (isDemo) {
    const disk = path.join(DEMO_UPLOAD_DIR, filePath);
    await mkdir(path.dirname(disk), { recursive: true });
    await writeFile(disk, Buffer.from(await file.arrayBuffer()));
    demo().media.push({ ...row, url: '' });
  } else {
    const sb = await supabaseServer();
    const up = await sb.storage.from('media').upload(filePath, file, { contentType: file.type, upsert: false });
    if (up.error) throw new Error('Không tải được ảnh lên: ' + up.error.message);
    const { error } = await sb.from('media').insert(row);
    if (error) {
      await sb.storage.from('media').remove([filePath]);
      throw new Error(error.message);
    }
  }
  if (meta.kind === 'avatar') await setAvatarPath(clanId, personId, filePath);
  const urls = await signPaths([filePath]);
  return { ...row, url: urls.get(filePath) ?? '' };
}

export async function setAvatarPath(clanId: string, personId: string, filePath: string | null) {
  if (isDemo) {
    const p = demo().data.persons.find((x) => x.id === personId && x.clan_id === clanId);
    if (p) p.avatar_url = filePath;
    return;
  }
  const sb = await supabaseServer();
  const { error } = await sb.from('persons').update({ avatar_url: filePath }).eq('id', personId).eq('clan_id', clanId);
  if (error) throw new Error(error.message);
}

/** Dùng một ảnh trong thư viện làm ảnh đại diện. */
export async function setAvatarFromMedia(clanId: string, mediaId: string) {
  const m = await getMediaRow(clanId, mediaId);
  if (!m?.person_id) throw new Error('Không tìm thấy ảnh');
  await setAvatarPath(clanId, m.person_id, m.path);
}

async function getMediaRow(clanId: string, mediaId: string) {
  if (isDemo) return demo().media.find((m) => m.id === mediaId && m.clan_id === clanId) ?? null;
  const sb = await supabaseServer();
  const { data } = await sb.from('media').select('*').eq('id', mediaId).eq('clan_id', clanId).maybeSingle();
  return data as Omit<Media, 'url'> | null;
}

export async function updateMedia(clanId: string, mediaId: string, fields: { caption: string | null; year: number | null }) {
  if (isDemo) {
    const m = demo().media.find((x) => x.id === mediaId && x.clan_id === clanId);
    if (m) Object.assign(m, fields);
    return;
  }
  const sb = await supabaseServer();
  const { error } = await sb.from('media').update(fields).eq('id', mediaId).eq('clan_id', clanId);
  if (error) throw new Error(error.message);
}

export async function deleteMedia(clanId: string, mediaId: string) {
  const m = await getMediaRow(clanId, mediaId);
  if (!m) return;
  if (isDemo) {
    const st = demo();
    st.media = st.media.filter((x) => x.id !== mediaId);
    for (const p of st.data.persons) if (p.avatar_url === m.path) p.avatar_url = null;
    await unlink(path.join(DEMO_UPLOAD_DIR, m.path)).catch(() => {});
    return;
  }
  const sb = await supabaseServer();
  await sb.from('persons').update({ avatar_url: null }).eq('clan_id', clanId).eq('avatar_url', m.path);
  const { error } = await sb.from('media').delete().eq('id', mediaId).eq('clan_id', clanId);
  if (error) throw new Error(error.message);
  await sb.storage.from('media').remove([m.path]);
}

export async function insertLifeEvent(clanId: string, ev: Omit<LifeEvent, 'id'>) {
  if (isDemo) {
    demo().events.push({ ...ev, id: randomUUID() });
    return;
  }
  const sb = await supabaseServer();
  const { error } = await sb.from('life_events').insert({ ...ev, clan_id: clanId });
  if (error) throw new Error(error.message);
}

export async function deleteLifeEvent(clanId: string, id: string) {
  if (isDemo) {
    demo().events = demo().events.filter((e) => e.id !== id);
    return;
  }
  const sb = await supabaseServer();
  const { error } = await sb.from('life_events').delete().eq('id', id).eq('clan_id', clanId);
  if (error) throw new Error(error.message);
}
