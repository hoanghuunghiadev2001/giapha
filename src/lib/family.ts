import type { ClanData, Person, Union } from './types';

export type TreeNode = {
  person: Person;
  spouses: { person: Person; union: Union }[];
  children: TreeNode[];
  childCount: number;
};

/** Chỉ mục quan hệ để tra cứu nhanh. */
export function indexFamily(data: ClanData) {
  const byId = new Map(data.persons.map((p) => [p.id, p]));
  const parentsOf = new Map<string, string[]>();
  const childrenOf = new Map<string, string[]>();
  for (const l of data.links) {
    if (!parentsOf.has(l.child_id)) parentsOf.set(l.child_id, []);
    parentsOf.get(l.child_id)!.push(l.parent_id);
    if (!childrenOf.has(l.parent_id)) childrenOf.set(l.parent_id, []);
    childrenOf.get(l.parent_id)!.push(l.child_id);
  }
  const unionsOf = new Map<string, Union[]>();
  for (const u of data.unions) {
    for (const id of [u.partner_a, u.partner_b]) {
      if (!unionsOf.has(id)) unionsOf.set(id, []);
      unionsOf.get(id)!.push(u);
    }
  }
  const sortKids = (ids: string[]) =>
    ids
      .map((id) => byId.get(id))
      .filter((p): p is Person => !!p)
      .sort((a, b) => (a.birth_order ?? 99) - (b.birth_order ?? 99) || (a.birth_year ?? 9999) - (b.birth_year ?? 9999));

  return {
    byId,
    parents: (id: string) => (parentsOf.get(id) ?? []).map((x) => byId.get(x)).filter((p): p is Person => !!p),
    children: (id: string) => sortKids([...new Set(childrenOf.get(id) ?? [])]),
    spouses: (id: string) =>
      (unionsOf.get(id) ?? [])
        .slice()
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((u) => ({ union: u, person: byId.get(u.partner_a === id ? u.partner_b : u.partner_a)! }))
        .filter((s) => !!s.person),
    siblings: (id: string) => {
      const ps = parentsOf.get(id) ?? [];
      const all = new Set<string>();
      for (const p of ps) for (const c of childrenOf.get(p) ?? []) if (c !== id) all.add(c);
      return sortKids([...all]);
    },
  };
}

export type FamilyIndex = ReturnType<typeof indexFamily>;

/** Người gốc: người trong họ, đời nhỏ nhất, không có cha mẹ trong dữ liệu. */
export function findRoots(data: ClanData, idx: FamilyIndex): Person[] {
  return data.persons
    .filter((p) => !p.is_outside_clan && idx.parents(p.id).length === 0)
    .sort((a, b) => (a.generation ?? 99) - (b.generation ?? 99));
}

/**
 * Cây hậu duệ theo dòng người trong họ. Con của người ngoại tộc (dâu/rể) được gắn vào người trong họ.
 * `depth` giới hạn số đời để tải theo nhánh khi cây lớn.
 */
export function buildDescendants(rootId: string, idx: FamilyIndex, depth = 6, seen = new Set<string>()): TreeNode | null {
  const person = idx.byId.get(rootId);
  if (!person || seen.has(rootId)) return null;
  seen.add(rootId);
  const kids = idx.children(rootId);
  const children =
    depth > 1 ? kids.map((k) => buildDescendants(k.id, idx, depth - 1, seen)).filter((n): n is TreeNode => !!n) : [];
  return { person, spouses: idx.spouses(rootId), children, childCount: kids.length };
}

/** Tổ tiên trực hệ theo dòng cha (hoặc người trong họ), từ người gần nhất lên thủy tổ. */
export function ancestorLine(id: string, idx: FamilyIndex): Person[] {
  const line: Person[] = [];
  const seen = new Set<string>([id]);
  let cur = id;
  for (;;) {
    const ps = idx.parents(cur);
    const next = ps.find((p) => !p.is_outside_clan) ?? ps[0];
    if (!next || seen.has(next.id)) break;
    seen.add(next.id);
    line.push(next);
    cur = next.id;
  }
  return line;
}

/** Cách gọi đơn giản theo số đời chênh lệch so với tổ tiên chung (dùng cho hiển thị tóm tắt). */
export function relationLabel(fromId: string, toId: string, idx: FamilyIndex): string | null {
  if (fromId === toId) return 'Chính bạn';
  const up = (id: string) => [idx.byId.get(id)!, ...ancestorLine(id, idx)];
  const a = up(fromId);
  const b = up(toId);
  const ia = new Map(a.map((p, i) => [p.id, i]));
  for (let j = 0; j < b.length; j++) {
    const i = ia.get(b[j].id);
    if (i === undefined) continue;
    // i: số đời từ "tôi" lên tổ tiên chung; j: số đời từ "người kia" lên tổ tiên chung
    const female = idx.byId.get(toId)?.gender === 'female';
    if (j === 0) {
      const names = ['', female ? 'Mẹ' : 'Cha', female ? 'Bà' : 'Ông', female ? 'Cụ bà' : 'Cụ ông', 'Kỵ'];
      return names[i] ?? `Tổ tiên ${i} đời`;
    }
    if (i === 0) {
      const names = ['', 'Con', 'Cháu', 'Chắt', 'Chút', 'Chít'];
      return names[j] ?? `Hậu duệ ${j} đời`;
    }
    if (i === 1 && j === 1) return female ? 'Chị/em gái' : 'Anh/em trai';
    if (i === j) return `Anh chị em họ (chung tổ ${i} đời)`;
    if (i > j) return `Bậc trên ${i - j} đời (họ)`;
    return `Bậc dưới ${j - i} đời (họ)`;
  }
  return null;
}

export function lifeSpan(p: Person): string {
  const b = p.birth_year ? String(p.birth_year) : '?';
  if (p.is_living) return p.birth_year ? `${b} –` : '';
  return `${b} – ${p.death_year ?? '?'}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (parts.at(-1)?.[0] ?? '').toUpperCase();
}
