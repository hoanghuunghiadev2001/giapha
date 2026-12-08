'use client';

import { useState } from 'react';
import type { FormState } from '@/app/actions';
import { emptyDate, type DateParts } from '@/lib/dates';
import type { Branch, Person } from '@/lib/types';
import { DateInput } from './DateInput';
import { ActionForm, Field } from './forms';
import { AvatarPicker } from './media';

type Opt = { id: string; label: string };

export type PersonFormProps = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submitLabel: string;
  person?: Person;
  branches: Branch[];
  /** Chỉ khi thêm mới */
  parents?: { fathers: Opt[]; mothers: Opt[]; fatherId?: string; motherId?: string };
  spouseOf?: { id: string; name: string };
  preset?: { generation?: number | null; gender?: Person['gender']; isOutside?: boolean; branchId?: string | null };
};

const dateOf = (p: Person | undefined, k: 'birth' | 'death'): DateParts =>
  p
    ? {
        day: p[`${k}_day`],
        month: p[`${k}_month`],
        year: p[`${k}_year`],
        calendar: p[`${k}_calendar`],
        leap: k === 'birth' ? p.birth_lunar_leap : p.death_lunar_leap,
      }
    : emptyDate(k === 'death' ? 'lunar' : 'solar');

export function PersonForm({ action, submitLabel, person: p, branches, parents, spouseOf, preset }: PersonFormProps) {
  const [living, setLiving] = useState(p ? p.is_living : true);
  const [outside, setOutside] = useState(p ? p.is_outside_clan : !!preset?.isOutside);

  return (
    <ActionForm action={action} submitLabel={submitLabel} className="card p-6">
      {spouseOf && <input type="hidden" name="spouse_of" value={spouseOf.id} />}

      <Section title="Thông tin chính">
        <div className="sm:col-span-2">
          <AvatarPicker current={p?.avatar_url} />
        </div>
        <Field label="Họ và tên">
          <input name="full_name" required maxLength={200} defaultValue={p?.full_name} className="field" />
        </Field>
        <Field label="Giới tính">
          <select name="gender" defaultValue={p?.gender ?? preset?.gender ?? 'male'} className="field">
            <option value="male">Nam</option>
            <option value="female">Nữ</option>
            <option value="unknown">Chưa rõ</option>
          </select>
        </Field>
        <Field label="Tên húy" hint="Tên gọi kiêng, thường ghi trong gia phả cổ">
          <input name="taboo_name" maxLength={100} defaultValue={p?.taboo_name ?? ''} className="field" />
        </Field>
        <Field label="Tên thụy / tên chữ">
          <input name="posthumous_name" maxLength={200} defaultValue={p?.posthumous_name ?? ''} className="field" />
        </Field>
        <Field label="Tên chữ Hán" hint="Ví dụ: 阮文安">
          <input name="han_name" maxLength={50} defaultValue={p?.han_name ?? ''} className="field" />
        </Field>
        <Field label="Nghề nghiệp, chức vụ">
          <input name="occupation" maxLength={200} defaultValue={p?.occupation ?? ''} className="field" />
        </Field>
        <Field label="Đời thứ">
          <input name="generation" type="number" min={1} max={99} defaultValue={p?.generation ?? preset?.generation ?? ''} className="field" />
        </Field>
        <Field label="Con thứ mấy trong nhà">
          <input name="birth_order" type="number" min={1} max={50} defaultValue={p?.birth_order ?? ''} className="field" />
        </Field>
        {branches.length > 0 && (
          <Field label="Thuộc chi">
            <select name="branch_id" defaultValue={p?.branch_id ?? preset?.branchId ?? ''} className="field">
              <option value="">Chưa xếp chi</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <div className="flex flex-col justify-end gap-1">
          <label className="flex min-h-11 items-center gap-2.5">
            <input type="checkbox" name="is_living" checked={living} onChange={(e) => setLiving(e.target.checked)} className="size-5 accent-son" /> Còn sống
          </label>
          <label className="flex min-h-11 items-center gap-2.5">
            <input type="checkbox" name="is_outside_clan" checked={outside} onChange={(e) => setOutside(e.target.checked)} className="size-5 accent-son" /> Dâu/rể (người ngoài họ)
          </label>
        </div>
        {outside && (
          <div className="sm:col-span-2">
            <Field label="Gốc gác" hint="Cha mẹ đẻ, quê bên ngoại">
              <input name="natal_family" maxLength={500} defaultValue={p?.natal_family ?? ''} placeholder="Con gái ông Lê Văn A, làng B" className="field" />
            </Field>
          </div>
        )}
        {spouseOf && (
          <Field label={`Năm kết hôn với ${spouseOf.name}`}>
            <input name="married_year" type="number" min={1000} max={2200} className="field" />
          </Field>
        )}
      </Section>

      <Section title="Ngày sinh">
        <div className="sm:col-span-2">
          <DateInput name="birth" label="Ngày tháng năm sinh" defaultValue={dateOf(p, 'birth')} />
        </div>
        <div className="sm:col-span-2">
          <Field label="Nơi sinh, quê quán">
            <input name="birth_place" maxLength={300} defaultValue={p?.birth_place ?? ''} className="field" />
          </Field>
        </div>
      </Section>

      {!living && (
        <Section title="Ngày mất, mộ phần">
          <div className="sm:col-span-2">
            <DateInput
              name="death"
              label="Ngày tháng năm mất"
              defaultValue={dateOf(p, 'death')}
              hint="Ngày giỗ được tính theo âm lịch. Nhập dương lịch đủ ngày tháng năm thì hệ thống tự đổi."
            />
          </div>
          <div className="sm:col-span-2">
            <Field label="Nơi an táng">
              <input name="burial_place" maxLength={300} defaultValue={p?.burial_place ?? ''} className="field" />
            </Field>
          </div>
        </Section>
      )}

      {parents && (
        <Section title="Cha mẹ">
          <Field label="Cha">
            <select name="father_id" defaultValue={parents.fatherId ?? ''} className="field">
              <option value="">Chưa chọn</option>
              {parents.fathers.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Mẹ">
            <select name="mother_id" defaultValue={parents.motherId ?? ''} className="field">
              <option value="">Chưa chọn</option>
              {parents.mothers.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </Field>
        </Section>
      )}

      <Field label="Tiểu sử" hint="Mỗi đoạn cách nhau một dòng trống.">
        <textarea name="biography" rows={8} maxLength={20000} defaultValue={p?.biography ?? ''} className="field py-2" />
      </Field>
    </ActionForm>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-4 border-t border-vien pt-4 first:border-0 first:pt-0 sm:grid-cols-2">
      <legend className="float-left mb-1 w-full font-serif text-lg font-bold text-son sm:col-span-2">{title}</legend>
      {children}
    </fieldset>
  );
}
