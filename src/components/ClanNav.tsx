'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function ClanNav({ slug }: { slug: string }) {
  const path = usePathname();
  const items = [
    { href: `/${slug}`, label: 'Trang chủ', exact: true },
    { href: `/${slug}/cay`, label: 'Cây gia phả' },
    { href: `/${slug}/nguoi`, label: 'Thành viên' },
  ];
  return (
    <nav aria-label="Dòng họ" className="flex flex-1 flex-wrap gap-1">
      {items.map((it) => {
        const active = it.exact ? path === it.href : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? 'page' : undefined}
            className={`rounded-lg px-3.5 py-2.5 ${active ? 'bg-son-nhat font-semibold text-son' : 'hover:bg-son-nhat'}`}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
