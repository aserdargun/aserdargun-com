import type { NextConfig } from 'next';
const config: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_PORTFOLIO_BASE || "",
  output: 'export', trailingSlash: true, images: { unoptimized: true },
  poweredByHeader: false,
};
export default config;
