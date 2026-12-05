import type { NextConfig } from "next";

import { previewMode } from "./lib/deployment-mode";

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
  async redirects() {
    const routes = [
      {
        source: "/admin/setup/checklist",
        destination: "/admin/setup",
        permanent: true,
      },
    ];
    // Live mode still blocks the guest ordering routes in the session proxy.
    if (previewMode) {
      routes.push(
        {
          source: "/r/:restaurantSlug/payment",
          destination: "/r/:restaurantSlug/checkout",
          permanent: true,
        },
        {
          source: "/r/:restaurantSlug/place-order",
          destination: "/r/:restaurantSlug/checkout",
          permanent: true,
        },
      );
    }
    return routes;
  },
  experimental: {
    // Recompile after a dev restart so stale Server Action modules aren't reused.
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
