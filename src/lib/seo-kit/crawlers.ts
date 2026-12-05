import type { MetadataRoute } from "next";

/**
 * The AI crawlers named in robots.txt, only ever to allow them (owner decision, 2026-12-05: answer
 * and training bots alike). A bot with its own group ignores the `*` group, so each group repeats
 * the site's `disallow` list: naming a bot must never open a path `*` keeps closed.
 */
export const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
] as const;

export type RobotsOptions = {
  /** The site's origin; the sitemap line is built from it. */
  siteUrl: string;
  /** Paths closed to every crawler, e.g. ["/api/"]. */
  disallow?: string[];
  /** false for a private app: disallow everything and name no bot. Defaults to true. */
  indexable?: boolean;
};

export function robotsWithAiCrawlers({ siteUrl, disallow = [], indexable = true }: RobotsOptions): MetadataRoute.Robots {
  if (!indexable) {return { rules: [{ userAgent: "*", disallow: "/" }] };}
  const group = (userAgent: string) => ({ userAgent, allow: "/", ...(disallow.length ? { disallow } : {}) });
  return {
    rules: [group("*"), ...AI_CRAWLERS.map(group)],
    sitemap: `${siteUrl.replace(/\/+$/, "")}/sitemap.xml`,
  };
}
