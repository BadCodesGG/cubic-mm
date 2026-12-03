import type { MetadataRoute } from "next";
import { PAGE_ROUTES, siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGE_ROUTES.map((route) => ({ url: siteUrl(route) }));
}
