import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components stays off on purpose: every API route reads a local
  // SQLite database and must run fresh on each request. Static caching
  // would serve stale chats and memories.
  cacheComponents: false,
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
