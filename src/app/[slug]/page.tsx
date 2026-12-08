import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getClanData } from '@/lib/data/repo';
import { anniversaryOf } from '@/lib/dates';
import { canChiYear, nextAnniversary, solarToLunar, todayInVietnam, weekdayName } from '@/lib/lunar';
import { findRoots, indexFamily } from '@/lib/family';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const data = await getClanData((await params).slug);
  return { title: data?.clan.name ?? 'Dòng họ' };
}

export default async function ClanHome({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getClanData(slug);
  if (!data) notFound();
  const { clan, persons, branches } = data;
  const idx = indexFamily(data);
  const today = todayInVietnam();
  const lunarToday = solarToLunar(today.d, today.m, today.y);

  const inClan = persons.filter((p) => !p.is_outside_clan);
  const generations = Math.max(0, ...persons.map((p) => p.generation ?? 0));
  const founder = findRoots(data, idx)[0];

  const upcoming = persons
    .flatMap((p) => {
      const d = anniversaryOf(p);
      return d ? [{ p, d, a: nextAnniversary(d.day, d.month, today, clan.anniversary_rule) }] : [];
    })
    .filter((x) => x.a.daysLeft <= 60)
    .sort((x, y) => x.a.daysLeft - y.a.daysLeft)
    .slice(0, 6);

  const branchCounts = branches
    .map((b) => ({ b, n: persons.filter((p) => p.branch_id === b.id).length }))
    .sort((x, y) => y.n - x.n);
  const maxBranch = Math.max(1, ...branchCounts.map((x) => x.n));

  return (
    <>
      <section className="bg-son text-[#FFF8EC]">
        <div className="mx-auto max-w-7xl px-6 py-12">
          {clan.han_name && <p className="mb-2 text-xl text-dong-nhat">{clan.han_name}</p>}
          <h1 className="font-serif text-4xl leading-tight font-bold sm:text-5xl">{clan.name}</h1>
          {clan.intro && <p className="mt-4 max-w-2xl text-lg text-[#F6E6D6]">{clan.intro}</p>}
          <dl className="mt-7 flex flex-wrap gap-8">
            {[
              [generations, 'đời'],
              [inClan.length, 'người trong họ'],
              [persons.length - inClan.length, 'dâu, rể'],
              [branches.length, 'chi'],
            ].map(([n, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="font-serif text-4xl leading-none font-bold">{n.toLocaleString('vi-VN')}</dd>
                <dd className="text-sm text-dong-nhat">{label}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${slug}/cay${founder ? `?goc=${founder.id}` : ''}`} className="btn btn-gold">
              Khám phá cây gia phả
            </Link>
            <Link href={`/${slug}/nguoi/moi`} className="btn border border-[#E9C9A8]">
              Thêm người
            </Link>
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-7xl gap-6 px-6 py-10 lg:grid-cols-[3fr_2fr]">
        <section className="card p-6">
          <h2 className="font-serif text-2xl font-bold">Ngày giỗ sắp tới</h2>
          <p className="mt-1 mb-3 text-xam">
            Hôm nay {weekdayName({ day: today.d, month: today.m, year: today.y })} {today.d}/{today.m}/{today.y}, nhằm ngày{' '}
            {lunarToday.day}/{lunarToday.month} năm {canChiYear(lunarToday.year)}.
          </p>
          {upcoming.length === 0 && <p className="text-xam">Không có ngày giỗ nào trong 60 ngày tới.</p>}
          <ul>
            {upcoming.map(({ p, d, a }) => (
              <li key={p.id} className="flex items-center gap-5 border-t border-[#EFE6D6] py-3.5">
                <div className="w-20 flex-none text-center">
                  <div className="font-serif text-3xl leading-none font-bold text-son">
                    {d.day}/{d.month}
                  </div>
                  <div className="text-sm text-xam">âm lịch</div>
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/${slug}/nguoi/${p.id}`} className="font-semibold hover:text-son">
                    Giỗ {p.full_name}
                  </Link>
                  <div className="text-sm text-xam">
                    Đời {p.generation ?? '?'}
                    {p.burial_place ? ` · ${p.burial_place}` : ''}
                  </div>
                </div>
                <div className="flex-none text-right">
                  <div className="font-semibold whitespace-nowrap">
                    {weekdayName(a.solar)} {a.solar.day}/{a.solar.month}
                  </div>
                  <div className="text-sm whitespace-nowrap text-dong-chu">
                    {a.daysLeft === 0 ? 'hôm nay' : `còn ${a.daysLeft} ngày`}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-6">
          <h2 className="font-serif text-2xl font-bold">Các chi</h2>
          {branchCounts.length === 0 && <p className="mt-2 text-xam">Chưa chia chi.</p>}
          <ul className="mt-3 flex flex-col gap-2">
            {branchCounts.map(({ b, n }) => (
              <li key={b.id} className="grid grid-cols-[120px_minmax(0,1fr)_48px] items-center gap-3">
                <span className="font-semibold">{b.name}</span>
                <span className="h-3.5 overflow-hidden rounded-full bg-[#EFE6D6]">
                  <span className="block h-full rounded-full bg-son" style={{ width: `${(n / maxBranch) * 100}%` }} />
                </span>
                <span className="text-right font-semibold tabular-nums">{n}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
