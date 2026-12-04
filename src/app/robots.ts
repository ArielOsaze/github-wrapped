import type { MetadataRoute } from "next";

const SITE = "https://githubwrap.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        /* a deck link is a render of one person's public year on one query
           string; letting search index a thousand of them only clones the
           landing page, and the /api routes are server plumbing */
        disallow: ["/api/"],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
