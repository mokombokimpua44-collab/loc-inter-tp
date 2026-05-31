import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@locintertp/shared",
    "@locintertp/db",
    "@locintertp/ai",
    "@locintertp/auth",
  ],
};

export default nextConfig;
