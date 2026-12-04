import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /* the social preview reads its TTF off the filesystem at request time, and
     public/ normally ships as static files rather than inside a function, so the
     font is traced into the two routes that draw it */
  outputFileTracingIncludes: {
    "/opengraph-image": ["./public/fonts/**"],
    "/wrap/og": ["./public/fonts/**"],
  },
};

export default nextConfig;
