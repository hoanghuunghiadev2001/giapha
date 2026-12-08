import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FamilyTree } from '@/components/FamilyTree';
import { EmptyState } from '@/components/ui';
import { getClanData } from '@/lib/data/repo';
import { ancestorLine, buildDescendants, findRoots, indexFamily } from '@/lib/family';

export const metadata = { title: 'Cây gia phả' };

const DEPTH = 5; // số đời hiển thị mỗi lần; nhánh sâu hơn mở bằng "Xem tiếp"

export default async function TreePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ goc?: string }>;
}) {
  const { slug } = await params;
  const { goc } = await searchParams;
  const data = await getClanData(slug);
  if (!data) notFound();
  const idx = indexFamily(data);
  const rootId = goc && idx.byId.has(goc) ? goc : findRoots(data, idx)[0]?.id;
  const root = rootId ? buildDescendants(rootId, idx, DEPTH) : null;

  if (!root) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <EmptyState title="Cây gia phả còn trống">
          <Link href={`/${slug}/nguoi/moi`} className="font-semibold text-son underline">
            Thêm thủy tổ
          </Link>{' '}
          để bắt đầu.
        </EmptyState>
      </main>
    );
  }

  const trail = ancestorLine(root.person.id, idx).reverse();
  return (
    <main>
      <div className="flex flex-wrap items-end gap-3 border-b border-vien bg-giay px-6 py-4">
        <div className="min-w-0 flex-1">
          <nav aria-label="Tổ tiên" className="flex flex-wrap gap-x-1 text-sm text-xam">
            {trail.map((p) => (
              <span key={p.id}>
                <Link href={`/${slug}/cay?goc=${p.id}`} className="hover:text-son hover:underline">
                  {p.full_name}
                </Link>{' '}
                ›
              </span>
            ))}
          </nav>
          <h1 className="font-serif text-3xl font-bold">Hậu duệ {root.person.full_name}</h1>
        </div>
        {trail.length > 0 && (
          <Link href={`/${slug}/cay`} className="btn btn-ghost">
            Về thủy tổ
          </Link>
        )}
      </div>
      {/* key: đổi gốc thì làm mới trạng thái thu gọn/chọn */}
      <FamilyTree key={root.person.id} slug={slug} root={root} />
    </main>
  );
}
