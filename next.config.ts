import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/export/monthly": ["./assets/fonts/**/*", "./public/brand/fitkub-line-oa-icon.png"],
  },
};

export default nextConfig;
