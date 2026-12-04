import type { MetadataRoute } from "next";
import { SUPPORTED_ASSETS } from "../config/assets";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://brokex.trade";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const assetRoutes: MetadataRoute.Sitemap = SUPPORTED_ASSETS.map((asset) => ({
    url: `${SITE_URL}/trade/${asset.ticker.toLowerCase()}`,
    lastModified: now,
    changeFrequency: "hourly",
    priority: 0.9,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/vault`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.85,
    },
    ...assetRoutes,
  ];
}
