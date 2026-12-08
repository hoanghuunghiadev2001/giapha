import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { savePerson } from '@/app/actions';
import { PersonForm } from '@/components/PersonForm';
import { getClanData, getMyRole } from '@/lib/data/repo';

export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const data = await getClanData(slug);
  return { title: `Sửa hồ sơ ${data?.persons.find((x) => x.id === id)?.full_name ?? ''}` };
}

export default async function EditPersonPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const data = await getClanData(slug);
  if (!data) notFound();
  const p = data.persons.find((x) => x.id === id);
  if (!p) notFound();
  const role = await getMyRole(data.clan.id);
  if (role !== 'admin' && role !== 'editor') redirect(`/${slug}/nguoi/${id}`);

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <Link href={`/${slug}/nguoi/${id}`} className="text-sm text-son underline">
        Quay lại hồ sơ
      </Link>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-bold">Sửa hồ sơ {p.full_name}</h1>
      <PersonForm action={savePerson.bind(null, slug, id)} submitLabel="Lưu thay đổi" person={p} branches={data.branches} />
    </main>
  );
}
