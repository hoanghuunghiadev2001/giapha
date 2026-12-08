import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    // Ảnh được nén ở trình duyệt trước khi gửi; giới hạn này đủ cho nhiều ảnh một lượt
    serverActions: { bodySizeLimit: '25mb' },
  },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co' }],
  },
};

export default nextConfig;
