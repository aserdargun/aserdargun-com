import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_PORTFOLIO_BASE || "",
  agentRules: false,
  output: "export",
};

export default nextConfig;
