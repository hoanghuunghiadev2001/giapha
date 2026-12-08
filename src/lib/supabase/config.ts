export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** Chưa có biến môi trường Supabase thì chạy chế độ demo (dữ liệu mẫu, chỉ đọc). */
export const isDemo = !SUPABASE_URL || !SUPABASE_ANON_KEY;
