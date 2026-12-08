import Link from 'next/link';
import { isDemo } from '@/lib/supabase/config';
import type { Person } from '@/lib/types';
import { initials } from '@/lib/family';

export function Seal({ char = '譜', size = 40 }: { char?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="8" fill="#8B1E1E" />
      <rect x="7" y="7" width="26" height="26" rx="4" fill="none" stroke="#C9A227" strokeWidth="1.5" />
      <text x="20" y="27" textAnchor="middle" fontSize="17" fill="#F3D98B">
        {char}
      </text>
    </svg>
  );
}

export function DemoBanner() {
  if (!isDemo) return null;
  return (
    <div className="bg-dong-nhat px-4 py-2 text-center text-sm text-muc">
      Chế độ demo: dữ liệu minh họa. Bạn sửa, thêm ảnh thoải mái để thử; thay đổi mất khi tắt máy chủ. Cấu hình Supabase theo README để lưu thật.
    </div>
  );
}

export function Avatar({ person, size = 48 }: { person: Person; size?: number }) {
  const ring = person.gender === 'female' ? 'border-nu' : person.gender === 'male' ? 'border-nam' : 'border-vien';
  if (person.avatar_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={person.avatar_url} alt="" width={size} height={size} className={`rounded-xl border-2 object-cover ${ring}`} />;
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className={`grid flex-none place-items-center rounded-xl border-2 font-serif font-bold ${ring} ${person.is_living ? 'bg-white' : 'bg-[#EFE8DC]'} text-xam`}
    >
      {initials(person.full_name)}
    </span>
  );
}

export function PersonChip({ slug, person, note }: { slug: string; person: Person; note?: string }) {
  return (
    <Link
      href={`/${slug}/nguoi/${person.id}`}
      className={`inline-flex items-center gap-3 rounded-xl border-2 px-3 py-2 hover:bg-son-nhat ${
        person.gender === 'female' ? 'border-nu' : 'border-nam'
      } ${person.is_living ? 'bg-white' : 'bg-[#EFE8DC]'}`}
    >
      <span className="font-semibold">{person.full_name}</span>
      <span className="text-sm text-xam">{note}</span>
    </Link>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="card p-8 text-center">
      <p className="font-serif text-xl font-bold">{title}</p>
      <div className="mt-2 text-xam">{children}</div>
    </div>
  );
}
