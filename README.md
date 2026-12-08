# Gia phả trực tuyến

Nền tảng gia phả cho nhiều dòng họ: cây gia phả tương tác, hồ sơ từng người, dòng đời, gia đình, ngày giỗ âm lịch.
Next.js 15 (App Router) + Supabase (PostgreSQL, Auth, Row Level Security) + Tailwind CSS 4.

## Chạy thử ngay (chế độ demo)

```powershell
npm install
npm run dev
```

Mở http://localhost:3000 rồi bấm **Xem dòng họ mẫu**. Chưa cấu hình Supabase thì ứng dụng dùng dữ liệu minh họa trong
`src/lib/data/demo.ts`, chỉ xem được, không lưu.

## Kết nối Supabase (miễn phí)

1. Tạo project tại supabase.com (gói Free).
2. Vào **SQL Editor**, dán và chạy lần lượt `supabase/migrations/0001_init.sql`, `0002_natal_family.sql`, `0003_media_dates.sql` (bảng ảnh, kho file `media`, ngày âm có tháng nhuận).
3. **Authentication › URL Configuration**: thêm `http://localhost:3000/auth/callback` (và tên miền thật khi triển khai) vào Redirect URLs.
4. Sao chép `.env.example` thành `.env.local`, điền `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. `npm run dev`, đăng nhập bằng email, tạo dòng họ, thêm thủy tổ và con cháu.

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `supabase/migrations/0001_init.sql` | Bảng dòng họ, thành viên, chi, người, hôn nhân, cha mẹ–con, sự kiện, link chia sẻ, nhật ký; RLS theo dòng họ; tìm tên không dấu |
| `src/lib/lunar.ts` | Đổi âm–dương lịch (thuật toán Hồ Ngọc Đức), tính ngày giỗ kế tiếp (tháng nhuận, tháng thiếu, tiên thường) |
| `src/lib/family.ts` | Chỉ mục quan hệ, dựng cây hậu duệ theo số đời, dòng tổ tiên, cách gọi |
| `src/lib/data/repo.ts` | Đọc dữ liệu từ Supabase hoặc dữ liệu demo |
| `src/app/actions.ts` | Đăng nhập bằng link email, tạo dòng họ, thêm người (kèm cha mẹ, vợ/chồng) |
| `src/app/[slug]/…` | Trang chủ dòng họ, cây gia phả, danh sách thành viên, hồ sơ, thêm người |

## Kiểm thử

```powershell
npm test
```

## Lộ trình tiếp theo

Đã xong giai đoạn 1–2 (nền móng nhiều dòng họ, lõi gia phả). Tiếp theo: sửa/xóa hồ sơ và tiểu sử có phiên bản,
trang chi/phái, nhập–xuất Excel, link chia sẻ + QR, sự kiện họ, nhắc giỗ qua email và Web Push.
Đặc tả đầy đủ và bản thiết kế giao diện nằm trong hai tài liệu đi kèm dự án.
"# giapha" 
