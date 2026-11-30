import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@railpulse/constants",
    "@railpulse/contracts",
    "@railpulse/validation",
  ],
  images: {
    formats: ["image/avif", "image/webp"],
  },
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
