import type { NextConfig } from "next";

/**
 * Static export targets:
 *  - GITHUB_PAGES=true  -> static export under /HK-Portfolio (.github/workflows/deploy.yml)
 *  - Cloudflare (WORKERS_CI=1 / CF_PAGES=1) or STATIC_EXPORT=true -> static export at root /
 * Locally (dev / next start) the site runs as a normal Next.js app at /.
 */
const isGitHubPages = process.env.GITHUB_PAGES === "true";
const isCloudflare = process.env.WORKERS_CI === "1" || process.env.CF_PAGES === "1";
const isStaticExport = process.env.STATIC_EXPORT === "true" || isGitHubPages || isCloudflare;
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
  output: isStaticExport ? "export" : undefined,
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
  // Static hosts ignore custom headers in next.config (Cloudflare Pages reads public/_headers)
  ...(isStaticExport ? {} : { headers: securityHeaders }),
};

export default nextConfig;
