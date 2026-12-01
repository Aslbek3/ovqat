import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Bot nomi ochiq ma'lumot; "Telegram ichida oching" sahifasidagi havola uchun build vaqtida kiritiladi
  // (shuning uchun initData'siz hech qanday ochiq API kerak emas)
  env: { NEXT_PUBLIC_BOT_USERNAME: process.env.BOT_USERNAME ?? "" },
  // Qidiruv tizimlariga ko'rsatilmaydi
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default nextConfig;