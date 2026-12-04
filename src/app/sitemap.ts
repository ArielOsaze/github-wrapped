import type { MetadataRoute } from "next";

const SITE = "https://githubwrap.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/wrap`, changeFrequency: "monthly", priority: 0.7 },
  ];
}
