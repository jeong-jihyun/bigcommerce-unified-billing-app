import type { NextConfig } from "next";

const nextConfig: NextConfig = { poweredByHeader: false,
  // BigCommerce 관리 화면 안에서만 다른 사이트의 틀에 담길 수 있다.
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://*.mybigcommerce.com https://*.bigcommerce.com" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ],
  }],
};

export default nextConfig;
