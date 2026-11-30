import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@railpulse/constants",
    "@railpulse/contracts",
    "@railpulse/validation",
  ],
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
