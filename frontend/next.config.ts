import type { NextConfig } from "next";

/**
 * STATIC_EXPORT=1 npm run build  → plain HTML/JS in `out/` for any web host (Hostinger, cPanel, Netlify, S3).
 * Without it, a normal Next.js build (Vercel / `npm start`).
 */
const isExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  trailingSlash: true,
  // Public source maps: lets us turn the "where it broke" lines in the error box into real file and line numbers.
  productionBrowserSourceMaps: true,
  ...(isExport ? { output: "export", images: { unoptimized: true } } : {}),
};

export default nextConfig;
