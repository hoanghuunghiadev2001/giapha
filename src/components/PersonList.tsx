'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { lifeSpan } from '@/lib/family';
import type { Branch, Person } from '@/lib/types';
import { Avatar } from './ui';

export const fold = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export function PersonList({ slug, persons, branches }: { slug: string; persons: Person[]; branches: Branch[] }) {
  const [q, setQ] = useState('');
  const [gen, setGen] = useState('');
  const [branch, setBranch] = useState('');
  const gens = [...new Set(persons.map((p) => p.generation).filter((g): g is number => g != null))].sort((a, b) => a - b);
  const branchName = new Map(branches.map((b) => [b.id, b.name]));

  const list = useMemo(() => {
    const k = fold(q.trim());
    return persons.filter(
      (p) =>
        (!k || fold(p.full_name).includes(k)) &&
        (!gen || String(p.generation) === gen) &&
        (!branch || p.branch_id === branch),
    );
  }, [persons, q, gen, branch]);

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <label className="min-w-60 flex-1">
          <span className="sr-only">Tìm theo tên</span>
          <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên, gõ không dấu cũng được" className="field" />
        </label>
        <label>
          <span className="sr-only">Đời</span>
          <select id="gen" value={gen} onChange={(e) => setGen(e.target.value)} className="field">
            <option value="">Mọi đời</option>
            {gens.map((g) => (
              <option key={g} value={g}>
                Đời {g}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Chi</span>
          <select id="branch" value={branch} onChange={(e) => setBranch(e.target.value)} className="field">
            <option value="">Mọi chi</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-3 text-sm text-xam" aria-live="polite">
        {list.length.toLocaleString('vi-VN')} người
      </p>
      <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.slice(0, 300).map((p) => (
          <li key={p.id}>
            <Link href={`/${slug}/nguoi/${p.id}`} className="card flex items-center gap-3 p-3 hover:border-son">
              <Avatar person={p} size={44} />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{p.full_name}</span>
                <span className="block text-sm text-xam">
                  Đời {p.generation ?? '?'}
                  {p.branch_id && branchName.get(p.branch_id) ? ` · ${branchName.get(p.branch_id)}` : ''}
                  {p.is_outside_clan ? ' · dâu/rể' : ''} · {lifeSpan(p) || 'chưa rõ năm'}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {list.length > 300 && <p className="mt-3 text-sm text-xam">Đang hiện 300 người đầu. Gõ thêm để lọc.</p>}
    </>
  );
}
