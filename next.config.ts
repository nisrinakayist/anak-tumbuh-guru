import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Halaman Akun & QR memuat kartu QR (kunci masuk siswa). Kartu hanya ada di memori
  // halaman dan tidak pernah ada di HTML, tetapi halaman ini tetap diminta tidak di-cache.
  async headers() {
    return [
      {
        source: "/dashboard/students/accounts",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
