import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/owner-portal", destination: "/admin" }];
  },
};

export default nextConfig;
