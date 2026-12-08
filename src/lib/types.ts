export type Gender = 'male' | 'female' | 'unknown';
export type CalendarKind = 'solar' | 'lunar';
export type Visibility = 'private' | 'link' | 'public';
export type Role = 'admin' | 'editor' | 'member';

export type Clan = {
  id: string;
  slug: string;
  name: string;
  han_name: string | null;
  origin: string | null;
  intro: string | null;
  visibility: Visibility;
  anniversary_rule: 'death_day' | 'eve';
};

export type Branch = { id: string; clan_id: string; parent_id: string | null; name: string; founder_id: string | null; sort_order: number };

export type Person = {
  id: string;
  clan_id: string;
  branch_id: string | null;
  full_name: string;
  taboo_name: string | null;
  posthumous_name: string | null;
  han_name: string | null;
  gender: Gender;
  generation: number | null;
  birth_order: number | null;
  is_living: boolean;
  is_outside_clan: boolean;
  /** Gốc gác của dâu/rể: cha mẹ đẻ, quê bên ngoại */
  natal_family: string | null;
  birth_year: number | null;
  birth_month: number | null;
  birth_day: number | null;
  birth_calendar: CalendarKind;
  birth_lunar_leap: boolean;
  birth_place: string | null;
  death_year: number | null;
  death_month: number | null;
  death_day: number | null;
  death_calendar: CalendarKind;
  death_lunar_leap: boolean;
  burial_place: string | null;
  occupation: string | null;
  biography: string | null;
  avatar_url: string | null;
  /** Đường dẫn gốc của ảnh đại diện trong kho (avatar_url là link xem được) */
  avatar_path?: string | null;
};

export type Union = { id: string; clan_id: string; partner_a: string; partner_b: string; kind: 'primary' | 'secondary' | 'other'; sort_order: number; married_year: number | null };
export type ParentChild = { clan_id: string; parent_id: string; child_id: string; kind: 'biological' | 'adopted' | 'heir' };
export type LifeEvent = {
  id: string;
  person_id: string;
  kind: string;
  title: string;
  year: number | null;
  month: number | null;
  day: number | null;
  calendar: CalendarKind;
  lunar_leap?: boolean;
  place: string | null;
  description: string | null;
  source: string | null;
};

export type MediaKind = 'avatar' | 'photo' | 'document';
export type Media = {
  id: string;
  clan_id: string;
  person_id: string | null;
  path: string;
  /** Link xem được (link ký tạm thời với Supabase, hoặc file cục bộ ở chế độ demo) */
  url: string;
  kind: MediaKind;
  caption: string | null;
  year: number | null;
  width: number | null;
  height: number | null;
  created_at: string;
};

export type ClanData = {
  clan: Clan;
  branches: Branch[];
  persons: Person[];
  unions: Union[];
  links: ParentChild[];
};
