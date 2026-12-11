import type { NextConfig } from "next";

// STATIC_EXPORT=1 next build -> static ./out folder (GitHub Pages).
// BASE_PATH sets the sub-path when hosted at user.github.io/<repo>.
const basePath = process.env.BASE_PATH || "";
const nextConfig: NextConfig =
  process.env.STATIC_EXPORT === "1"
    ? { output: "export", basePath, images: { unoptimized: true }, trailingSlash: true }
    : {};

export default nextConfig;
