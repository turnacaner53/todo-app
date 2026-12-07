import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ruling: cacheComponents/partialPrefetching off — the app has no server data,
  // PPR streaming only risked double-mounted route trees during transitions.
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
