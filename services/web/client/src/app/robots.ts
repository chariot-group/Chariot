import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/public/seo";

/** @see FR-public-site — Indexing */
export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteBaseUrl();
  // The integration environment is never indexed (its pages would compete with chariot.tools).
  if (process.env.NEXT_PUBLIC_ENV_NAME === "integration") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/gateway/"] },
    sitemap: `${siteUrl.origin}/sitemap.xml`,
    host: siteUrl.origin,
  };
}
