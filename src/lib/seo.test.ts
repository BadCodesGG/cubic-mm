import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
// next/font/google only exists inside the Next build; the layout needs it just to be importable.
vi.mock("next/font/google", () => ({ Geist: () => ({ variable: "" }), Geist_Mono: () => ({ variable: "" }) }));

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { metadata as layoutMetadata } from "@/app/layout";
import { metadata as homeMetadata } from "@/app/page";
import { metadata as aboutMetadata } from "@/app/about/page";
import { serializeJsonLd, webApplicationJsonLd } from "@/lib/json-ld";
import { PAGE_ROUTES, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL, siteUrl } from "@/lib/site";

/** Every page.tsx under src/app as a route path; route groups `(x)` add no segment. */
function pageRoutes(dir: string, segments: string[] = []): string[] {
  const routes: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name === "page.tsx") routes.push(`/${segments.join("/")}`);
    if (entry.isDirectory() && !entry.name.startsWith("_") && entry.name !== "api") {
      const group = entry.name.startsWith("(") && entry.name.endsWith(")");
      routes.push(...pageRoutes(path.join(dir, entry.name), group ? segments : [...segments, entry.name]));
    }
  }
  return routes;
}

describe("sitemap", () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);

  it("PAGE_ROUTES names every page.tsx in src/app", () => {
    expect([...PAGE_ROUTES].sort()).toEqual(pageRoutes(path.join(import.meta.dirname, "..", "app")).sort());
  });

  it("lists every page route once, as an absolute URL on the production origin", () => {
    expect(urls).toEqual(PAGE_ROUTES.map((r) => siteUrl(r)));
    expect(new Set(urls).size).toBe(urls.length);
    for (const url of urls) expect(url === SITE_URL || url.startsWith(`${SITE_URL}/`)).toBe(true);
    expect(urls).toContain("https://cubic.badcodes.dev");
    expect(urls).toContain("https://cubic.badcodes.dev/about");
  });
});

describe("siteUrl", () => {
  it("writes the home URL as Next writes its canonical tag, with no trailing slash", () => {
    expect(siteUrl("/")).toBe("https://cubic.badcodes.dev");
    expect(siteUrl("/about")).toBe("https://cubic.badcodes.dev/about");
  });
});

describe("robots", () => {
  it("allows every crawler everywhere and points at the sitemap", () => {
    const r = robots();
    expect(r.rules).toEqual({ userAgent: "*", allow: "/" });
    expect(r.sitemap).toBe("https://cubic.badcodes.dev/sitemap.xml");
  });
});

describe("JSON-LD", () => {
  it("is a WebApplication with the required fields, by BadCodes", () => {
    expect(webApplicationJsonLd()).toEqual({
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: SITE_NAME,
      url: siteUrl("/"),
      description: SITE_DESCRIPTION,
      author: { "@type": "Organization", name: "BadCodes", url: "https://badcodes.dev" },
      applicationCategory: "EducationalApplication",
      operatingSystem: "Any (web browser)",
    });
  });

  it("serialises without a raw < so the script cannot be closed early", () => {
    const text = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});

describe("titles", () => {
  it("the home page and the layout default carry the searchable title", () => {
    expect(SITE_TITLE).toBe("One Cubic Millimetre · real mouse brain neurons in 3D");
    expect(homeMetadata.title).toBe(SITE_TITLE);
    expect(layoutMetadata.title).toEqual({ default: SITE_TITLE, template: `%s | ${SITE_NAME}` });
  });

  it.each([
    ["layout", layoutMetadata],
    ["/", homeMetadata],
    ["/about", aboutMetadata],
  ])("%s: og and twitter titles and descriptions match each other and the page", (_name, m) => {
    const og = m.openGraph as { title?: string; description?: string };
    const tw = m.twitter as { title?: string; description?: string };
    expect(og.title).toBe(tw.title);
    expect(og.description).toBe(tw.description);
    expect(og.description).toBe(m.description);
  });

  it("the home card title is the home <title>", () => {
    expect((homeMetadata.openGraph as { title?: string }).title).toBe(SITE_TITLE);
    expect((layoutMetadata.openGraph as { title?: string }).title).toBe(SITE_TITLE);
  });
});
