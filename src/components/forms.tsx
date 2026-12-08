'use client';

import { useActionState } from 'react';
import type { FormState } from '@/app/actions';

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** Form dùng server action, hiển thị lỗi/thông báo và trạng thái đang gửi. */
export function ActionForm({
  action,
  submitLabel,
  children,
  className = '',
}: {
  action: Action;
  submitLabel: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={`flex flex-col gap-4 ${className}`}>
      {children}
      {state?.error && (
        <p role="alert" className="rounded-lg bg-[#F8E3E0] px-3 py-2 text-son">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="rounded-lg bg-[#EAF2E3] px-3 py-2 text-[#2F5A1E]">
          {state.ok}
        </p>
      )}
      <button className="btn btn-primary self-start" disabled={pending}>
        {pending ? 'Đang gửi…' : submitLabel}
      </button>
    </form>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="font-semibold">{label}</span>
      {children}
      {hint && <span className="text-sm text-xam">{hint}</span>}
    </label>
  );
}
