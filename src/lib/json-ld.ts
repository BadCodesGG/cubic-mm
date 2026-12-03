import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";

/** schema.org description of the site, rendered once by the root layout. */
export function webApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: siteUrl("/"),
    description: SITE_DESCRIPTION,
    author: { "@type": "Organization", name: "BadCodes", url: "https://badcodes.dev" },
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any (web browser)",
  };
}

/** JSON for an inline script: `<` is escaped so no value can close the script tag early. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
