import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PersonList } from '@/components/PersonList';
import { getClanData } from '@/lib/data/repo';

export const metadata = { title: 'Thành viên' };

export default async function PeoplePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getClanData(slug);
  if (!data) notFound();
  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-serif text-3xl font-bold">Thành viên dòng họ</h1>
        <Link href={`/${slug}/nguoi/moi`} className="btn btn-primary">
          Thêm người
        </Link>
      </div>
      <PersonList slug={slug} persons={data.persons} branches={data.branches} />
    </main>
  );
}
