import Link from 'next/link';
import { notFound } from 'next/navigation';
import { savePerson } from '@/app/actions';
import { PersonForm } from '@/components/PersonForm';
import { getClanData } from '@/lib/data/repo';
import { indexFamily } from '@/lib/family';

export const metadata = { title: 'Thêm người' };

export default async function NewPersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ cha?: string; vo_chong?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const data = await getClanData(slug);
  if (!data) notFound();
  const idx = indexFamily(data);

  // Thêm con của X: X là cha hoặc mẹ; người còn lại chọn trong vợ/chồng của X
  const parent = sp.cha ? idx.byId.get(sp.cha) : undefined;
  const otherParents = parent ? idx.spouses(parent.id).map((s) => s.person) : [];
  const father = parent && parent.gender !== 'female' ? parent : otherParents.find((x) => x.gender === 'male');
  const mother = parent?.gender === 'female' ? parent : otherParents.length === 1 ? otherParents[0] : undefined;
  // Thêm vợ/chồng của Y
  const partner = sp.vo_chong ? idx.byId.get(sp.vo_chong) : undefined;

  const inClan = data.persons.filter((x) => !x.is_outside_clan);
  const title = parent ? `Thêm con của ${parent.full_name}` : partner ? `Thêm vợ/chồng của ${partner.full_name}` : 'Thêm người vào gia phả';
  const mothers = parent?.gender !== 'female' && otherParents.length ? otherParents : data.persons.filter((x) => x.gender === 'female');

  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <Link href={parent ? `/${slug}/nguoi/${parent.id}` : partner ? `/${slug}/nguoi/${partner.id}` : `/${slug}/nguoi`} className="text-sm text-son underline">
        Quay lại
      </Link>
      <h1 className="mt-2 mb-6 font-serif text-3xl font-bold">{title}</h1>
      <PersonForm
        action={savePerson.bind(null, slug, null)}
        submitLabel="Lưu vào gia phả"
        branches={data.branches}
        spouseOf={partner && { id: partner.id, name: partner.full_name }}
        parents={
          partner
            ? undefined
            : {
                fathers: inClan.filter((x) => x.gender !== 'female').map((x) => ({ id: x.id, label: `${x.full_name} (đời ${x.generation ?? '?'})` })),
                mothers: mothers.map((x) => ({ id: x.id, label: x.full_name })),
                fatherId: father?.id,
                motherId: mother?.id,
              }
        }
        preset={{
          generation: parent?.generation != null ? parent.generation + 1 : partner?.generation,
          gender: partner ? (partner.gender === 'male' ? 'female' : 'male') : 'male',
          isOutside: !!partner,
          branchId: (parent ?? partner)?.branch_id,
        }}
      />
    </main>
  );
}
