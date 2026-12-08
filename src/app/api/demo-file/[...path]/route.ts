import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { DEMO_UPLOAD_DIR } from '@/lib/data/repo';
import { isDemo } from '@/lib/supabase/config';

const TYPES: Record<string, string> = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf' };

/** Chỉ dùng ở chế độ demo: trả file ảnh đã tải lên từ thư mục .demo-uploads. */
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (!isDemo) return new Response('Not found', { status: 404 });
  const rel = (await params).path.map(decodeURIComponent).join('/');
  const full = path.resolve(DEMO_UPLOAD_DIR, rel);
  if (!full.startsWith(DEMO_UPLOAD_DIR + path.sep)) return new Response('Bad path', { status: 400 });
  const type = TYPES[path.extname(full).toLowerCase()];
  if (!type) return new Response('Not found', { status: 404 });
  try {
    const buf = await readFile(full);
    return new Response(new Uint8Array(buf), { headers: { 'content-type': type, 'cache-control': 'private, max-age=3600' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
