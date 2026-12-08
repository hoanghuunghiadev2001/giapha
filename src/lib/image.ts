// Nén ảnh ngay ở trình duyệt trước khi tải lên: thu nhỏ cạnh dài và lưu WebP.
// Ảnh điện thoại 4–8 MB còn khoảng 150–400 KB, tải nhanh và tiết kiệm dung lượng miễn phí.

export type Compressed = { file: File; width: number; height: number; preview: string };

export const AVATAR_SIDE = 512;
export const PHOTO_SIDE = 1600;

export function isHeic(f: File) {
  return /image\/hei[cf]/i.test(f.type) || /\.(heic|heif)$/i.test(f.name);
}

export async function compressImage(f: File, maxSide: number, square = false): Promise<Compressed> {
  if (isHeic(f)) throw new Error(`"${f.name}" là ảnh HEIC của iPhone. Hãy chọn ảnh JPG/PNG, hoặc đặt máy ảnh ở chế độ "Tương thích nhất".`);
  if (!/^image\//.test(f.type)) throw new Error(`"${f.name}" không phải là ảnh.`);
  const bmp = await createImageBitmap(f).catch(() => {
    throw new Error(`Không đọc được ảnh "${f.name}".`);
  });
  // Ảnh đại diện: cắt vuông ở giữa
  let sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
  if (square) {
    const s = Math.min(sw, sh);
    sx = (sw - s) / 2;
    sy = (sh - s) / 2;
    sw = sh = s;
  }
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const width = Math.round(sw * scale);
  const height = Math.round(sh * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, width, height);
  bmp.close();
  let blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.85));
  // Trình duyệt cũ không xuất được WebP thì dùng JPEG
  if (!blob || blob.type !== 'image/webp') blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.88));
  if (!blob) throw new Error(`Không nén được ảnh "${f.name}".`);
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const file = new File([blob], f.name.replace(/\.[^.]+$/, '') + '.' + ext, { type: blob.type });
  return { file, width, height, preview: URL.createObjectURL(blob) };
}
