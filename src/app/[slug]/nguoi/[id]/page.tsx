import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DeleteEventButton, LifeEventForm } from '@/components/LifeEventForm';
import { EVENT_KINDS } from '@/lib/events';
import { ChangeAvatarButton, PhotoGallery } from '@/components/media';
import { Avatar, PersonChip } from '@/components/ui';
import { getClanData, getLifeEvents, getMyRole, listMedia } from '@/lib/data/repo';
import { ageAtDeath, anniversaryOf, convertDate, describeDate, personBirth, personDeath, solarYear, type DateParts } from '@/lib/dates';
import { canChiYear, nextAnniversary, todayInVietnam, weekdayName } from '@/lib/lunar';
import { ancestorLine, indexFamily, lifeSpan } from '@/lib/family';

const TABS = [
  ['tong-quan', 'Tổng quan'],
  ['tieu-su', 'Tiểu sử'],
  ['dong-doi', 'Dòng đời'],
  ['anh', 'Ảnh và tư liệu'],
  ['gia-dinh', 'Gia đình'],
] as const;
type Tab = (typeof TABS)[number][0];

export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const data = await getClanData(slug);
  return { title: data?.persons.find((x) => x.id === id)?.full_name ?? 'Hồ sơ' };
}

export default async function PersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { slug, id } = await params;
  const tabParam = (await searchParams).tab;
  const tab: Tab = TABS.find(([k]) => k === tabParam)?.[0] ?? 'tong-quan';
  const data = await getClanData(slug);
  if (!data) notFound();
  const idx = indexFamily(data);
  const p = idx.byId.get(id);
  if (!p) notFound();

  const [events, media, role] = await Promise.all([getLifeEvents(id), listMedia(id), getMyRole(data.clan.id)]);
  const canEdit = role === 'admin' || role === 'editor';
  const parents = idx.parents(id);
  const spouses = idx.spouses(id);
  const kids = idx.children(id);
  const siblings = idx.siblings(id);
  const branch = data.branches.find((b) => b.id === p.branch_id);
  const trail = ancestorLine(id, idx).reverse();
  const age = ageAtDeath(p);
  const birth = describeDate(personBirth(p));
  const death = describeDate(personDeath(p));
  const deathDay = anniversaryOf(p);
  const anniversary = deathDay ? nextAnniversary(deathDay.day, deathDay.month, todayInVietnam(), data.clan.anniversary_rule) : null;
  const birthYear = solarYear(personBirth(p));
  const deathYear = solarYear(personDeath(p));

  // Dòng đời: sự kiện tự sinh từ quan hệ + sự kiện nhập tay. Sắp theo ngày dương lịch quy đổi.
  type Item = { key: number; year: number | null; date: string | null; title: string; meta: string; auto: boolean; id?: string; kind?: string };
  const fromParts = (d: DateParts) => {
    const solar = convertDate(d).solar;
    const y = solar?.year ?? d.year;
    const key = solar ? solar.year * 10000 + solar.month * 100 + solar.day : (d.year ?? 9999) * 10000 + (d.month ?? 0) * 100 + (d.day ?? 0);
    const t = describeDate(d);
    // Chỉ biết năm thì cột năm bên trái đã đủ
    const date = d.month == null ? null : [t.solar, t.lunar && `âm lịch ${t.lunar}`].filter(Boolean).join(' · ') || null;
    return { key, year: y, date };
  };
  const byYear = (y: number) => ({ key: y * 10000, year: y, date: null });
  const kindLabel = new Map<string, string>(EVENT_KINDS);
  const timeline: Item[] = [
    (p.birth_year || p.birth_month) && {
      ...fromParts(personBirth(p)),
      title: `Sinh${p.birth_place ? ` tại ${p.birth_place}` : ''}`,
      meta: 'Tự động từ hồ sơ',
      auto: true,
    },
    ...spouses
      .filter((s) => s.union.married_year)
      .map((s) => ({
        ...byYear(s.union.married_year!),
        title: p.is_outside_clan
          ? `${p.gender === 'female' ? 'Về làm dâu' : 'Về làm rể'} ${data.clan.name}, kết hôn với ${s.person.full_name}`
          : `Kết hôn với ${s.person.full_name}`,
        meta: 'Tự động từ quan hệ',
        auto: true,
      })),
    ...kids
      .filter((k) => k.birth_year)
      .map((k) => ({ ...fromParts(personBirth(k)), title: `Sinh con: ${k.full_name}`, meta: 'Tự động từ quan hệ', auto: true })),
    ...events.map((e) => ({
      ...fromParts({ day: e.day, month: e.month, year: e.year, calendar: e.calendar, leap: !!e.lunar_leap }),
      title: e.title,
      meta: [kindLabel.get(e.kind), e.place, e.description, e.source && `Nguồn: ${e.source}`].filter(Boolean).join(' · '),
      auto: false,
      id: e.id,
    })),
    !p.is_living &&
      (p.death_year || p.death_month) && {
        ...fromParts(personDeath(p)),
        title: `Mất${age ? `, hưởng thọ ${age} tuổi` : ''}`,
        meta: p.burial_place ? `An táng: ${p.burial_place}` : 'Tự động từ hồ sơ',
        auto: true,
      },
  ]
    .filter((x): x is Item => !!x)
    .sort((a, b) => a.key - b.key);

  return (
    <main>
      <section className="bg-son text-[#FFF8EC]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-5 px-6 py-8">
          <div className="rounded-2xl border-2 border-dong bg-[#3A1F18] p-1.5">
            <Avatar person={p} size={132} />
          </div>
          <div className="min-w-0 flex-[1_1_420px]">
            <nav aria-label="Tổ tiên" className="text-sm text-dong-nhat">
              {trail.slice(-3).map((a) => (
                <span key={a.id}>
                  <Link href={`/${slug}/nguoi/${a.id}`} className="hover:underline">
                    {a.full_name}
                  </Link>{' '}
                  ›{' '}
                </span>
              ))}
            </nav>
            <h1 className="font-serif text-4xl leading-tight font-bold">
              {p.full_name} {p.han_name && <span className="text-2xl text-dong-nhat">{p.han_name}</span>}
            </h1>
            <p className="mt-1 text-[#F6E6D6]">
              Đời {p.generation ?? '?'}
              {branch ? ` · ${branch.name}` : ''}
              {p.is_outside_clan && spouses[0]
                ? ` · ${p.gender === 'female' ? 'Vợ ông' : 'Chồng bà'} ${spouses[0].person.full_name}`
                : p.is_outside_clan
                  ? ' · dâu/rể'
                  : ''}
              {p.taboo_name ? ` · Tên húy: ${p.taboo_name}` : ''}
              {p.posthumous_name ? ` · Tên thụy: ${p.posthumous_name}` : ''}
            </p>
            {p.natal_family && <p className="mt-1 text-[#F6E6D6]">Gốc gác: {p.natal_family}</p>}
            <p className="mt-1 text-lg">
              {birthYear || deathYear ? `${birthYear ?? '?'}${p.is_living ? '' : ` – ${deathYear ?? '?'}`}` : lifeSpan(p) || 'Chưa rõ năm sinh'}
              {birthYear ? ` · sinh năm ${canChiYear(birthYear)}` : ''}
              {age ? ` · hưởng thọ ${age} tuổi` : ''}
            </p>
          </div>
          <div className="flex flex-[0_1_220px] flex-col gap-2.5">
            <Link href={`/${slug}/cay?goc=${p.id}`} className="btn btn-gold">
              Xem trên cây
            </Link>
            {canEdit && (
              <>
                <Link href={`/${slug}/nguoi/${p.id}/sua`} className="btn border border-[#E9C9A8]">
                  Sửa hồ sơ
                </Link>
                <ChangeAvatarButton slug={slug} personId={p.id} />
                <Link href={`/${slug}/nguoi/moi?cha=${p.id}`} className="btn border border-[#E9C9A8]">
                  Thêm con
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="border-b border-vien bg-giay">
        <nav aria-label="Mục hồ sơ" className="mx-auto flex max-w-7xl flex-wrap gap-1 px-6">
          {TABS.map(([k, label]) => (
            <Link
              key={k}
              href={`?tab=${k}`}
              scroll={false}
              aria-current={tab === k ? 'page' : undefined}
              className={`flex min-h-13 items-center px-4 ${tab === k ? 'font-bold text-son shadow-[inset_0_-3px_0_#8b1e1e]' : ''}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          {tab === 'tong-quan' && (
            <dl className="grid grid-cols-[150px_minmax(0,1fr)] gap-x-4 gap-y-2.5">
              <dt className="text-xam">Ngày sinh</dt>
              <dd>
                <DateLines d={birth} />
              </dd>
              <dt className="text-xam">Nơi sinh</dt>
              <dd>{p.birth_place || 'Chưa ghi'}</dd>
              <dt className="text-xam">Ngày mất</dt>
              <dd>{p.is_living ? 'Còn sống' : <DateLines d={death} />}</dd>
              {deathDay && (
                <>
                  <dt className="text-xam">Ngày giỗ</dt>
                  <dd>
                    {deathDay.day}/{deathDay.month} âm lịch hằng năm
                  </dd>
                </>
              )}
              {age && (
                <>
                  <dt className="text-xam">Hưởng thọ</dt>
                  <dd>{age} tuổi</dd>
                </>
              )}
              <dt className="text-xam">{p.gender === 'female' ? 'Chồng' : 'Vợ'}</dt>
              <dd>
                {spouses.length
                  ? spouses.map((s, i) => (
                      <span key={s.person.id}>
                        {i > 0 && ', '}
                        <Link href={`/${slug}/nguoi/${s.person.id}`} className="font-semibold text-son hover:underline">
                          {s.person.full_name}
                        </Link>
                        {s.union.married_year ? ` (cưới ${s.union.married_year})` : ''}
                      </span>
                    ))
                  : 'Chưa ghi nhận'}
              </dd>
              {p.is_outside_clan && (
                <>
                  <dt className="text-xam">Gốc gác</dt>
                  <dd>{p.natal_family || 'Chưa ghi cha mẹ đẻ, quê bên ngoại'}</dd>
                </>
              )}
              <dt className="text-xam">Nghề nghiệp</dt>
              <dd>{p.occupation || 'Chưa ghi'}</dd>
              <dt className="text-xam">An táng</dt>
              <dd>{p.burial_place || (p.is_living ? '—' : 'Chưa ghi')}</dd>
              <dt className="text-xam">Con</dt>
              <dd>{kids.length ? `${kids.length} người` : 'Chưa ghi nhận'}</dd>
            </dl>
          )}

          {tab === 'tieu-su' &&
            (p.biography ? (
              <article className="max-w-[68ch]">
                {p.biography.split(/\n{2,}/).map((para, i) => (
                  <p key={i} className="mb-4">
                    {para}
                  </p>
                ))}
              </article>
            ) : (
              <p className="text-xam">Chưa có tiểu sử. Con cháu có thể đóng góp bằng cách đề xuất sửa hồ sơ.</p>
            ))}

          {tab === 'dong-doi' && (
            <div className="flex flex-col gap-5">
            {canEdit && <LifeEventForm slug={slug} personId={p.id} />}
            <ol>
              {timeline.length === 0 && <li className="text-xam">Chưa có sự kiện.</li>}
              {timeline.map((e, i) => (
                <li key={i} className="grid grid-cols-[64px_24px_minmax(0,1fr)] gap-3 pb-4">
                  <span className="text-right font-serif text-xl font-bold text-son">{e.year ?? '?'}</span>
                  <span className="flex flex-col items-center">
                    <span className={`mt-1.5 size-3.5 rounded-full border-2 border-son ${e.auto ? 'bg-giay' : 'bg-dong'}`} />
                    <span className="w-0.5 flex-1 bg-[#E2D6C2]" />
                  </span>
                  <span>
                    <span className="block font-semibold">{e.title}</span>
                    {e.date && <span className="block text-sm">{e.date}</span>}
                    <span className="block text-sm text-xam">
                      {e.meta} {canEdit && e.id && <DeleteEventButton slug={slug} eventId={e.id} />}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            </div>
          )}

          {tab === 'anh' && <PhotoGallery slug={slug} personId={p.id} media={media} avatarPath={p.avatar_path ?? null} canEdit={canEdit} />}

          {tab === 'gia-dinh' && (
            <div className="flex flex-col gap-5">
              {p.is_outside_clan && (
                <div className="card p-4">
                  <div className="text-sm text-xam">Gia đình bên ngoại (cha mẹ đẻ)</div>
                  <div className="mt-1">{p.natal_family || 'Chưa ghi nhận. Bấm Đề xuất sửa để bổ sung.'}</div>
                </div>
              )}
              {(!p.is_outside_clan || parents.length > 0) && <Group title="Cha mẹ">
                {parents.map((x) => (
                  <PersonChip key={x.id} slug={slug} person={x} note={lifeSpan(x)} />
                ))}
              </Group>}
              {(!p.is_outside_clan || siblings.length > 0) && (
                <Group title="Anh chị em">
                  {siblings.map((x) => (
                    <PersonChip key={x.id} slug={slug} person={x} note={lifeSpan(x)} />
                  ))}
                </Group>
              )}
              {spouses.length === 0 && (
                <Group title="Con">
                  {kids.map((x) => (
                    <PersonChip key={x.id} slug={slug} person={x} note={lifeSpan(x)} />
                  ))}
                </Group>
              )}
              {spouses.map(({ person: sp, union }) => {
                const theirs = kids.filter((k) => idx.parents(k.id).some((x) => x.id === sp.id));
                return (
                  <div key={sp.id} className="card p-4">
                    <div className="font-semibold">
                      {sp.gender === 'male'
                        ? 'Chồng'
                        : union.kind === 'primary'
                          ? 'Chính thất'
                          : union.kind === 'secondary'
                            ? 'Kế thất'
                            : 'Vợ'}
                      :{' '}
                      <Link href={`/${slug}/nguoi/${sp.id}`} className="hover:text-son">
                        {sp.full_name}
                      </Link>{' '}
                      <span className="font-normal text-xam">{lifeSpan(sp)}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {theirs.length ? theirs.map((k) => <PersonChip key={k.id} slug={slug} person={k} note={lifeSpan(k)} />) : <span className="text-sm text-xam">Chưa ghi nhận con</span>}
                    </div>
                  </div>
                );
              })}
              <Link href={`/${slug}/nguoi/moi?vo_chong=${p.id}`} className="btn btn-ghost self-start border-dashed">
                Thêm vợ/chồng
              </Link>
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          {media.length > 0 && tab !== 'anh' && (
            <Link href="?tab=anh" scroll={false} className="card block p-4 hover:bg-son-nhat">
              <div className="mb-2 text-sm text-xam">Ảnh và tư liệu ({media.length})</div>
              <div className="grid grid-cols-3 gap-1.5">
                {media.slice(0, 6).map((m) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={m.id} src={m.url} alt={m.caption ?? ''} className="aspect-square w-full rounded-md object-cover" />
                ))}
              </div>
            </Link>
          )}
          {anniversary && (
            <div className="card p-5">
              <div className="text-sm text-xam">Ngày giỗ sắp tới</div>
              <div className="font-serif text-3xl font-bold text-son">
                {deathDay!.day}/{deathDay!.month} âm
              </div>
              <div>
                {weekdayName(anniversary.solar)} {anniversary.solar.day}/{anniversary.solar.month}/{anniversary.solar.year} ·{' '}
                {anniversary.daysLeft === 0 ? 'hôm nay' : `còn ${anniversary.daysLeft} ngày`}
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode[] }) {
  return (
    <div>
      <div className="mb-1.5 text-sm text-xam">{title}</div>
      <div className="flex flex-wrap gap-2.5">{children.length ? children : <span className="text-sm text-xam">Chưa ghi nhận</span>}</div>
    </div>
  );
}

function DateLines({ d }: { d: { solar: string | null; lunar: string | null } }) {
  if (!d.solar && !d.lunar) return <>Chưa rõ</>;
  return (
    <>
      {d.solar && <span className="block">Dương lịch: {d.solar}</span>}
      {d.lunar && <span className="block">Âm lịch: {d.lunar}</span>}
    </>
  );
}
