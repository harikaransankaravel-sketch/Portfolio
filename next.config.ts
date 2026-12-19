import type { NextConfig } from "next";

/**
 * GitHub Pages build (GITHUB_PAGES=true, set by .github/workflows/deploy.yml):
 * a fully static export served from https://sidhu-74.github.io/HK-Portfolio/.
 * Locally (dev / next start) the site runs at the root as before.
 */
const isGitHubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGitHubPages ? "/HK-Portfolio" : "";

const securityHeaders: NextConfig["headers"] = async () => [
  {
    source: "/assets/:path*",
    headers: [
      {
        key: "Cache-Control",
        value: "public, max-age=31536000, immutable",
      },
    ],
  },
  {
    source: "/(.*)",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
    ],
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  output: isGitHubPages ? "export" : undefined,
  basePath,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  images: {
    // The assets are pre-optimised WebP. The custom loader only adds the base path, so
    // images behave the same on a static host (no resizing server) as in dev.
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    qualities: [75, 80, 82, 85],
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920],
    imageSizes: [64, 96, 128, 256, 384, 512],
  },
  // Static hosts ignore custom headers, so they're only sent when running a Next server
  ...(isGitHubPages ? {} : { headers: securityHeaders }),
};

export default nextConfig;
