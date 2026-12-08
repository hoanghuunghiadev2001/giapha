import Link from 'next/link';
import { ActionForm, Field } from '@/components/forms';
import { DemoBanner, Seal } from '@/components/ui';
import { sendLoginLink } from '../actions';

export const metadata = { title: 'Đăng nhập' };

export default function LoginPage() {
  return (
    <>
      <DemoBanner />
      <main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-6 py-10">
        <Link href="/" className="mb-6 flex items-center gap-3 font-serif text-lg font-bold">
          <Seal /> Gia phả trực tuyến
        </Link>
        <h1 className="font-serif text-3xl font-bold">Đăng nhập</h1>
        <p className="mt-2 mb-6 text-xam">Nhập email, chúng tôi gửi link đăng nhập. Không cần mật khẩu.</p>
        <ActionForm action={sendLoginLink} submitLabel="Gửi link đăng nhập">
          <Field label="Email">
            <input id="email" name="email" type="email" required autoComplete="email" className="field" />
          </Field>
        </ActionForm>
      </main>
    </>
  );
}
