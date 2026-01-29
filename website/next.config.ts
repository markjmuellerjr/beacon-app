import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // Use the website package as root so Next doesn’t use the monorepo lockfile
    root: process.cwd(),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
