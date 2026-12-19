import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "pdf-lib", "bcryptjs"],
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/**": [
      "./storage/videos/**/*",
      "./storage/subtitles/**/*",
      "./db/migrations/**/*",
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "250mb",
    },
  },
};

export default nextConfig;
