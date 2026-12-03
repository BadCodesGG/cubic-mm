import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { serializeJsonLd, webApplicationJsonLd } from "@/lib/json-ld";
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
  it("allows every crawler everywhere and points at the sitemap", () => {
    const r = robots();
    expect(r.rules).toEqual({ userAgent: "*", allow: "/" });
    expect(r.sitemap).toBe("https://cubic.badcodes.dev/sitemap.xml");
  });
});

describe("JSON-LD", () => {
  const ld = webApplicationJsonLd();

  it("is a schema.org WebApplication carrying every required field", () => {
    expect(ld["@context"]).toBe("https://schema.org");
    expect(ld["@type"]).toBe("WebApplication");
    for (const key of ["name", "url", "description", "applicationCategory", "operatingSystem"] as const) {
      expect(ld[key], key).toBeTruthy();
    }
    expect(ld.operatingSystem).toBe("Any (web browser)");
  });

  it("points at the production home page and credits BadCodes as the author", () => {
    expect(ld.url).toBe("https://cubic.badcodes.dev");
    expect(ld.author).toEqual({ "@type": "Organization", name: "BadCodes", url: "https://badcodes.dev" });
  });

  it("serialises without a raw < so the script cannot be closed early", () => {
    const text = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});
