import type { Metadata } from "next";

export type OgImage = { url: string; width?: number; height?: number; alt?: string };

export type DefaultMetadataInput = {
  siteUrl: string;
  title: string;
  description: string;
  /** The site's name for Open Graph and the title template. Defaults to `title`. */
  siteName?: string;
  /** Child pages' title template. Defaults to `%s · <siteName>`. */
  titleTemplate?: string;
  ogImage?: OgImage;
  /** false for a private app: noindex, nofollow. Defaults to true. */
  indexable?: boolean;
  /** The home page's Markdown alternate, e.g. "/index.md". */
  markdown?: string;
  /** Other alternates, e.g. an RSS feed: `{ "application/rss+xml": [{ url, title }] }`. */
  types?: NonNullable<NonNullable<Metadata["alternates"]>["types"]>;
};

/** Large previews: without these a result is capped at a thumbnail and a short snippet. */
const PREVIEW = { "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } as const;

/**
 * A root layout's Metadata: metadataBase, canonical `/`, Open Graph, a Twitter card mirroring it,
 * and robots. The preview limits sit on the generic robots tag too, since Bing never reads the
 * googlebot one.
 */
export function defaultMetadata({
  siteUrl,
  title,
  description,
  siteName = title,
  titleTemplate = `%s · ${siteName}`,
  ogImage,
  indexable = true,
  markdown,
  types,
}: DefaultMetadataInput): Metadata {
  const images = ogImage ? [ogImage] : undefined;
  const allTypes = { ...types, ...(markdown ? { "text/markdown": markdown } : {}) };
  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: titleTemplate },
    description,
    applicationName: title,
    alternates: { canonical: "/", ...(Object.keys(allTypes).length ? { types: allTypes } : {}) },
    openGraph: { title, description, url: "/", siteName, locale: "en_US", type: "website", ...(images ? { images } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(images ? { images } : {}) },
    robots: indexable
      ? { index: true, follow: true, ...PREVIEW, googleBot: { index: true, follow: true, ...PREVIEW } }
      : { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}
