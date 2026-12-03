import type { Metadata } from "next";

/**
 * Canonical origin for absolute URLs (metadataBase, social cards). Defaults to the production
 * domain so a build without the env var still emits absolute production URLs: a relative or
 * deployment URL is what makes Slack and Facebook drop the image. NEXT_PUBLIC_SITE_URL overrides it.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cubic.badcodes.dev";

export const SITE_NAME = "One Cubic Millimetre";
/** Who built the site: the JSON-LD author and the /about credit. */
export const BADCODES = { name: "BadCodes", url: "https://badcodes.dev" } as const;

/** The home page's `<title>` and card title. Sub-pages keep the `%s | ${SITE_NAME}` template. */
export const SITE_TITLE = `${SITE_NAME} · real mouse brain neurons in 3D`;
export const SITE_DESCRIPTION =
  "Walk through a real cubic millimetre of mouse brain: real neurons, real wiring, a live simulation.";

/**
 * The static share image, public/og.jpg. There is no opengraph-image file convention here, so the
 * root layout and every route's own metadata (see pageMetadata) must list it explicitly.
 */
export const OG_IMAGE = {
  url: "/og.jpg",
  width: 1200,
  height: 630,
  alt: "Real mouse-brain neurons and their wiring, glowing in the dark: One Cubic Millimetre",
};

/** Every indexable page route, for the sitemap. seo.test.ts fails when a page.tsx is missing here. */
export const PAGE_ROUTES = ["/", "/about"] as const;

/**
 * An absolute production URL for a path on this site, with no trailing slash: the form Next writes
 * in the canonical tag (`https://cubic.badcodes.dev` for the home page), so the sitemap agrees with it.
 */
export function siteUrl(path: string): string {
  return new URL(path, SITE_URL).toString().replace(/\/$/, "");
}

/**
 * The title a card shows, which is the page's own `<title>`. The layout's template
 * (`%s | ${SITE_NAME}`) applies to every route below the root but never to the root page, and
 * og:title and twitter:title never go through it, so the suffix is added here.
 */
export function shareTitle(title: string, path: string): string {
  return path === "/" ? title : `${title} | ${SITE_NAME}`;
}

/**
 * Metadata for a route that sets its own. Next replaces a layout's `openGraph` and `twitter`
 * wholesale when a route declares its own, so a route that set only its title would otherwise lose
 * the image or carry the layout's title.
 */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const card = shareTitle(title, path);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, title: card, description, url: path, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title: card, description, images: [OG_IMAGE.url] },
  };
}
