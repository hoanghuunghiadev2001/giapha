import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ActionForm, Field } from '@/components/forms';
import { DemoBanner } from '@/components/ui';
import { getViewer } from '@/lib/data/repo';
import { isDemo } from '@/lib/supabase/config';
import { createClan } from '../actions';

export const metadata = { title: 'Tạo dòng họ' };

export default async function CreateClanPage() {
  if (!isDemo && !(await getViewer())) redirect('/dang-nhap');
  return (
    <>
      <DemoBanner />
      <main className="mx-auto max-w-xl px-6 py-10">
        <Link href="/" className="text-sm text-son underline">
          Trang chủ
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-bold">Tạo dòng họ mới</h1>
        <p className="mt-2 mb-6 text-xam">Bạn sẽ là quản trị của dòng họ. Mặc định chỉ thành viên được duyệt mới xem được.</p>
        <ActionForm action={createClan} submitLabel="Tạo dòng họ">
          <Field label="Tên dòng họ">
            <input id="name" name="name" required placeholder="Họ Trần làng Đông Ngạc" className="field" />
          </Field>
          <Field label="Địa chỉ trang" hint="Chữ thường không dấu, số, gạch ngang. Ví dụ: ho-tran-dong-ngac">
            <input id="slug" name="slug" required pattern="[a-z0-9][a-z0-9\-]{2,62}" className="field" />
          </Field>
          <Field label="Quê gốc">
            <input id="origin" name="origin" placeholder="Xã, huyện, tỉnh" className="field" />
          </Field>
        </ActionForm>
      </main>
    </>
  );
}
