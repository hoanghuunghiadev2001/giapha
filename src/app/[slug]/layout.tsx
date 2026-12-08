import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ClanNav } from '@/components/ClanNav';
import { DemoBanner, Seal } from '@/components/ui';
import { getClanData } from '@/lib/data/repo';

export default async function ClanLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getClanData(slug);
  if (!data) notFound();
  const hanFirst = data.clan.han_name?.[0];
  return (
    <>
      <DemoBanner />
      <header className="border-b border-vien bg-giay">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-7 gap-y-2 px-6 py-3">
          <Link href={`/${slug}`} className="flex items-center gap-3 font-serif text-lg font-bold">
            <Seal char={hanFirst} /> {data.clan.name}
          </Link>
          <ClanNav slug={slug} />
          <Link href="/" className="text-sm text-xam hover:text-son">
            Dòng họ khác
          </Link>
        </div>
      </header>
      {children}
    </>
  );
}
