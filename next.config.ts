import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev badge sits bottom-left, exactly where the gallery bleeds — it makes
  // visual comparisons against the Figma harder than it's worth.
  devIndicators: false,
  turbopack: {
    // Pinned explicitly: this project sits inside a home directory that has its
    // own package-lock.json, which makes Turbopack infer ~/ as the workspace
    // root and widen the file-watching scope to everything above the project.
    root: __dirname,
  },
};

export default nextConfig;
