import Link from 'next/link';
import { DemoBanner, Seal } from '@/components/ui';
import { getViewer, listMyClans } from '@/lib/data/repo';
import { isDemo } from '@/lib/supabase/config';
import { signOut } from './actions';

export default async function Home() {
  const [viewer, clans] = await Promise.all([getViewer(), listMyClans()]);
  const signedIn = isDemo || !!viewer;

  return (
    <>
      <DemoBanner />
      <header className="border-b border-vien bg-giay">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-6 py-3">
          <Link href="/" className="flex items-center gap-3 font-serif text-lg font-bold">
            <Seal /> Gia phả trực tuyến
          </Link>
          <div className="ml-auto flex items-center gap-2">
            {viewer ? (
              <>
                <span className="hidden text-sm text-xam sm:inline">{viewer.email}</span>
                <form action={signOut}>
                  <button className="btn btn-ghost">Đăng xuất</button>
                </form>
              </>
            ) : !isDemo ? (
              <Link href="/dang-nhap" className="btn btn-primary">
                Đăng nhập
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <section className="bg-son text-[#FFF8EC]">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <h1 className="max-w-3xl font-serif text-4xl leading-tight font-bold text-balance sm:text-5xl">
            Gìn giữ gia phả, nối dài tình thân qua nhiều thế hệ
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-[#F6E6D6]">
            Mỗi dòng họ một không gian riêng: cây gia phả tương tác, hồ sơ từng người, lịch giỗ âm lịch có nhắc nhở,
            nhập từ Excel và chia sẻ bằng link. Miễn phí.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={signedIn ? '/tao-dong-ho' : '/dang-nhap'} className="btn btn-gold">
              Tạo dòng họ mới
            </Link>
            <Link href="/ho-nguyen-phu-xuan" className="btn border border-[#E9C9A8] text-[#FFF8EC]">
              Xem dòng họ mẫu
            </Link>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <h2 className="font-serif text-2xl font-bold">Dòng họ của tôi</h2>
        {signedIn ? (
          clans.length ? (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {clans.map((c) => (
                <li key={c.id}>
                  <Link href={`/${c.slug}`} className="card block p-5 hover:border-son">
                    <div className="font-serif text-xl font-bold">{c.name}</div>
                    <div className="text-sm text-xam">
                      {c.origin ?? 'Chưa ghi quê gốc'} · {c.role === 'admin' ? 'Quản trị' : c.role === 'editor' ? 'Biên tập' : 'Thành viên'}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xam">Bạn chưa tham gia dòng họ nào. Tạo mới, hoặc nhờ trưởng tộc gửi link mời.</p>
          )
        ) : (
          <p className="mt-2 text-xam">
            <Link href="/dang-nhap" className="font-semibold text-son underline">
              Đăng nhập
            </Link>{' '}
            để xem các dòng họ bạn tham gia.
          </p>
        )}
      </main>
    </>
  );
}
