'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { TreeNode } from '@/lib/family';
import { lifeSpan } from '@/lib/family';

type Props = { slug: string; root: TreeNode };

export function FamilyTree({ slug, root }: Props) {
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<TreeNode>(root);
  const [zoom, setZoom] = useState(0.9);

  const toggle = (id: string) => setClosed((c) => ({ ...c, [id]: !c[id] }));

  const renderNode = (n: TreeNode): React.ReactNode => {
    const p = n.person;
    const open = !closed[p.id];
    const on = selected.person.id === p.id;
    return (
      <li key={p.id}>
        <button
          type="button"
          onClick={() => setSelected(n)}
          aria-pressed={on}
          className={`flex w-44 flex-col items-center gap-0.5 rounded-xl px-2 py-2.5 text-center ${
            p.is_living ? 'bg-white' : 'bg-[#EFE8DC]'
          } ${on ? 'border-[3px] border-dong shadow-[0_0_0_4px_rgba(201,162,39,.25)]' : `border-2 ${p.gender === 'female' ? 'border-nu' : 'border-nam'}`}`}
        >
          <span className="text-xs text-xam">Đời {p.generation ?? '?'}</span>
          <span className="text-[15px] leading-tight font-bold">{p.full_name}</span>
          <span className="text-[13px] text-xam">{lifeSpan(p)}</span>
          {n.spouses.length > 0 && (
            <span className="text-xs text-xam">
              {p.gender === 'female' ? 'Chồng' : 'Vợ'}: {n.spouses.map((s) => s.person.full_name).join(', ')}
            </span>
          )}
        </button>
        {n.childCount > 0 && n.children.length > 0 && (
          <button
            type="button"
            onClick={() => toggle(p.id)}
            className="mt-1.5 min-h-7 rounded-full border border-[#CFC2AC] bg-giay px-2.5 text-xs"
          >
            {open ? `Thu gọn ${n.childCount} con` : `Mở ${n.childCount} con`}
          </button>
        )}
        {n.childCount > 0 && n.children.length === 0 && (
          <Link href={`/${slug}/cay?goc=${p.id}`} className="mt-1.5 rounded-full border border-[#CFC2AC] bg-giay px-2.5 py-1 text-xs">
            Xem tiếp {n.childCount} con
          </Link>
        )}
        {open && n.children.length > 0 && <ul>{n.children.map(renderNode)}</ul>}
      </li>
    );
  };

  const s = selected.person;
  return (
    <div className="flex min-h-[640px] flex-wrap">
      <div className="dots relative min-w-0 flex-[999_1_560px] overflow-auto">
        <div className="flex flex-wrap items-center gap-4 px-5 py-3 text-[13px] text-[#5A4A3F]">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3.5 rounded border-2 border-nam" />
            Nam
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3.5 rounded border-2 border-nu" />
            Nữ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3.5 rounded bg-[#E8E1D5]" />
            Đã mất
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            <button type="button" aria-label="Thu nhỏ" onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))} className="btn btn-ghost w-11 px-0 text-xl">
              −
            </button>
            <span className="w-12 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
            <button type="button" aria-label="Phóng to" onClick={() => setZoom((z) => Math.min(1.5, z + 0.1))} className="btn btn-ghost w-11 px-0 text-xl">
              +
            </button>
          </span>
        </div>
        <div className="tree w-max min-w-full origin-top-left px-6 pt-2 pb-12" style={{ transform: `scale(${zoom})` }}>
          <ul>{renderNode(root)}</ul>
        </div>
      </div>

      <aside aria-label="Người được chọn" className="flex max-w-full flex-[1_1_320px] flex-col gap-4 border-l border-vien bg-giay p-6">
        <div className="text-sm text-xam">Đời {s.generation ?? '?'}</div>
        <h2 className="-mt-3 font-serif text-2xl leading-tight font-bold">{s.full_name}</h2>
        <div className="-mt-3 text-[#5A4A3F]">{lifeSpan(s) || 'Chưa rõ năm sinh'}</div>
        <dl className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-3 gap-y-2 text-[15px]">
          <dt className="text-xam">{s.gender === 'female' ? 'Chồng' : 'Vợ'}</dt>
          <dd className="flex flex-col gap-1">
            {selected.spouses.length === 0 && 'Chưa ghi nhận'}
            {selected.spouses.map((x) => (
              <Link key={x.person.id} href={`/${slug}/nguoi/${x.person.id}`} className="font-semibold text-son hover:underline">
                {x.person.full_name}
                <span className="font-normal text-xam"> {lifeSpan(x.person)}</span>
              </Link>
            ))}
          </dd>
          <dt className="text-xam">Con</dt>
          <dd>{selected.childCount ? `${selected.childCount} người` : 'Chưa ghi nhận'}</dd>
          <dt className="text-xam">Ngày giỗ</dt>
          <dd>{s.is_living ? 'Còn sống' : s.death_day && s.death_month ? `${s.death_day}/${s.death_month} âm` : 'Chưa rõ'}</dd>
        </dl>
        <Link href={`/${slug}/nguoi/${s.id}`} className="btn btn-primary">
          Xem hồ sơ đầy đủ
        </Link>
        <div className="flex gap-2.5">
          <Link href={`/${slug}/nguoi/moi?cha=${s.id}`} className="btn btn-ghost flex-1">
            Thêm con
          </Link>
          <Link href={`/${slug}/nguoi/moi?vo_chong=${s.id}`} className="btn btn-ghost flex-1">
            Thêm vợ/chồng
          </Link>
        </div>
        <Link href={`/${slug}/cay?goc=${s.id}`} className="text-sm font-semibold text-son underline">
          Xem cây bắt đầu từ người này
        </Link>
      </aside>
    </div>
  );
}
