import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
  experimental: {
    // Recompile after a dev restart so stale Server Action modules aren't reused.
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
