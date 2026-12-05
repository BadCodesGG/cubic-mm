import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { serializeJsonLd, siteJsonLd } from "@/lib/json-ld";
import { PAGE_ROUTES, SITE_URL } from "@/lib/site";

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
  const urls = sitemap().map((e) => e.url);

  it("PAGE_ROUTES names every page.tsx in src/app", () => {
    expect([...PAGE_ROUTES].sort()).toEqual(pageRoutes(path.join(import.meta.dirname, "..", "app")).sort());
  });

  it("lists every page route once, as an absolute URL on the production origin", () => {
    expect(urls).toEqual(["https://cubic.badcodes.dev", "https://cubic.badcodes.dev/about"]);
    expect(urls).toHaveLength(PAGE_ROUTES.length);
    for (const url of urls) expect(url === SITE_URL || url.startsWith(`${SITE_URL}/`)).toBe(true);
  });
});

describe("robots", () => {
  it("allows every crawler everywhere but the IndexNow rewrite target, and points at the sitemap", () => {
    const r = robots();
    expect([r.rules].flat()[0]).toEqual({ userAgent: "*", allow: "/", disallow: ["/indexnow/"] });
    expect(r.sitemap).toBe("https://cubic.badcodes.dev/sitemap.xml");
  });
});

describe("JSON-LD", () => {
  const nodes = (siteJsonLd()["@graph"] ?? []) as Record<string, unknown>[];
  const ld = nodes.find((n) => n["@type"] === "WebApplication") ?? {};
  const site = nodes.find((n) => n["@type"] === "WebSite") ?? {};

  it("is one schema.org graph: the WebSite and a WebApplication carrying every required field", () => {
    expect(siteJsonLd()["@context"]).toBe("https://schema.org");
    expect(nodes.map((n) => n["@type"])).toEqual(["WebSite", "WebApplication"]);
    for (const key of ["name", "url", "description", "applicationCategory", "operatingSystem"] as const) {
      expect(ld[key], key).toBeTruthy();
    }
    expect(ld.operatingSystem).toBe("Any (web browser)");
    expect(ld.applicationCategory).toBe("EducationalApplication");
  });

  it("points at the production home page, part of badcodes.dev and authored by its Person", () => {
    expect(ld.url).toBe("https://cubic.badcodes.dev");
    expect(ld.isPartOf).toEqual({ "@id": "https://cubic.badcodes.dev/#website" });
    expect(ld.author).toEqual({ "@id": "https://badcodes.dev/#person" });
    expect(site["@id"]).toBe("https://cubic.badcodes.dev/#website");
    expect(site.isPartOf).toEqual({ "@id": "https://badcodes.dev/#website" });
    expect(site.author).toEqual({ "@id": "https://badcodes.dev/#person" });
    expect(site.publisher).toEqual({ "@id": "https://badcodes.dev/#organization" });
  });

  it("serialises without a raw < so the script cannot be closed early", () => {
    const text = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});
