import { faqPage, graph, siteNode, webApplication, type JsonLdNode } from "@/lib/seo-kit";
import { FAQ } from "@/lib/home-content";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL, siteUrl } from "@/lib/site";

/**
 * schema.org graph of the site, rendered once by the root layout: the cubic.badcodes.dev WebSite
 * (part of badcodes.dev, authored by its Person; both ids are defined on badcodes.dev) and the app in it.
 */
export function siteJsonLd(): JsonLdNode {
  return graph(
    siteNode({ url: SITE_URL, name: SITE_NAME, description: SITE_DESCRIPTION }),
    webApplication({
      url: SITE_URL,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Any (web browser)",
      image: siteUrl(OG_IMAGE.url),
    }),
  );
}

/** The home page's FAQPage: the questions it shows, word for word. */
export function homeFaqJsonLd(): JsonLdNode {
  return { "@context": "https://schema.org", ...faqPage(FAQ) };
}

/** JSON for an inline script: `<` is escaped so no value can close the script tag early. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
