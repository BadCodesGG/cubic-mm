/**
 * seo-kit: robots, llms.txt, JSON-LD and metadata helpers shared by every badcodes.dev Next app.
 * The source of truth is portfolio's `src/lib/seo-kit/`; other repos copy the folder byte for byte
 * at a version, so `grep SEO_KIT_VERSION` across the repos shows any drift. Pure: it imports
 * nothing but `next` types and React.
 */
export const SEO_KIT_VERSION = "1.2.0";

export * from "./crawlers";
export * from "./llms";
export * from "./schema";
export * from "./JsonLd";
export * from "./metadata";
export * from "./indexnow";
