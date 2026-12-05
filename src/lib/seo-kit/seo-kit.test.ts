import { resolveRobots } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import {
  AI_CRAWLERS,
  JsonLd,
  faqPage,
  llmsFullTxt,
  llmsRoute,
  llmsTxt,
  product,
  robotsWithAiCrawlers,
  siteNode,
  softwareApplication,
} from "./index";

const BOTS = [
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
];

/** robots.txt split into groups: each group's user agents and its other lines. */
function groups(text: string) {
  const out: { agents: string[]; lines: string[] }[] = [];
  for (const line of text.split("\n").map((l) => l.trim())) {
    const agent = line.match(/^user-agent:\s*(.+)$/i);
    if (agent) {
      const last = out[out.length - 1];
      if (last && last.lines.length === 0) {last.agents.push(agent[1]);}
      else {out.push({ agents: [agent[1]], lines: [] });}
    } else if (line && out.length && !/^sitemap:/i.test(line)) {out[out.length - 1].lines.push(line);}
  }
  return out;
}

describe("robotsWithAiCrawlers", () => {
  it("gives each of the 11 AI crawlers its own allow group, keeps /api/ off for *, and names the sitemap", () => {
    expect([...AI_CRAWLERS]).toEqual(BOTS);
    const text = resolveRobots(robotsWithAiCrawlers({ siteUrl: "https://example.test/", disallow: ["/api/"] }));
    const parsed = groups(text);
    for (const bot of BOTS) {
      const group = parsed.find((g) => g.agents.length === 1 && g.agents[0] === bot);
      expect(group, bot).toBeDefined();
      expect(group!.lines, bot).toContain("Allow: /");
      expect(group!.lines, bot).not.toContain("Disallow: /");
    }
    const star = parsed.find((g) => g.agents.includes("*"));
    expect(star?.lines).toContain("Disallow: /api/");
    expect(text).toMatch(/^Sitemap: https:\/\/example\.test\/sitemap\.xml$/m);
  });

  it("disallows everything for * and names no bot when the site is not indexable", () => {
    const text = resolveRobots(robotsWithAiCrawlers({ siteUrl: "https://example.test", indexable: false }));
    const parsed = groups(text);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].agents).toEqual(["*"]);
    expect(parsed[0].lines).toContain("Disallow: /");
    for (const bot of BOTS) {expect(text, bot).not.toContain(bot);}
  });
});

describe("llmsTxt", () => {
  it("renders an H1 and a blockquote with no sections", () => {
    const text = llmsTxt({ name: "Example", summary: "A short summary." });
    expect(text.split("\n").slice(0, 3)).toEqual(["# Example", "", "> A short summary."]);
    expect(text).not.toMatch(/^## /m);
  });

  it("escapes Markdown link syntax in link text and URLs", () => {
    const text = llmsTxt({
      name: "Example",
      summary: "Summary",
      sections: [{ title: "Docs", links: [{ title: "Arrays [1] (beta)", url: "https://example.test/a (b)[c]", description: "What it is" }] }],
    });
    expect(text).toContain("## Docs");
    expect(text).toContain("- [Arrays \\[1\\] \\(beta\\)](https://example.test/a%20%28b%29%5Bc%5D): What it is");
  });

  it("keeps an entry body's own headings below the entry's H3 in llms-full.txt", () => {
    const text = llmsFullTxt({ name: "Example", summary: "Summary", sections: [{ title: "Work", entries: [{ title: "A", body: ["# Big", "", "## Mid", "text"].join("\n") }] }] });
    expect(text.match(/^#{1,3} .*$/gm)).toEqual(["# Example", "## Work", "### A"]);
    expect(text).toContain("#### Big");
    expect(text).toContain("#### Mid");
  });

  it("serves the file as text/plain in UTF-8", async () => {
    const res = await llmsRoute(() => "# Example\n")();
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(await res.text()).toBe("# Example\n");
  });
});

describe("JsonLd", () => {
  it("cannot be closed by a </script> inside a string value", () => {
    const html = renderToStaticMarkup(createElement(JsonLd, { data: { name: "</script><script>alert(1)</script>" } }));
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    const body = html.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "");
    expect(JSON.parse(body)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});

describe("JSON-LD nodes", () => {
  it("joins a subdomain app's WebSite to the badcodes.dev graph by @id", () => {
    const node = siteNode({ url: "https://cubic.badcodes.dev", name: "Cubic" });
    expect(node["@id"]).toBe("https://cubic.badcodes.dev/#website");
    expect(node.isPartOf).toEqual({ "@id": "https://badcodes.dev/#website" });
    expect(node.author).toEqual({ "@id": "https://badcodes.dev/#person" });
    expect(node.publisher).toEqual({ "@id": "https://badcodes.dev/#organization" });
  });

  it("makes badcodes.dev itself the root WebSite, part of nothing", () => {
    const node = siteNode({ url: "https://badcodes.dev/", name: "Root" });
    expect(node["@id"]).toBe("https://badcodes.dev/#website");
    expect(node).not.toHaveProperty("isPartOf");
  });

  it("leaves aggregateRating out of a product that has none", () => {
    const node = product({ name: "Livery", url: "https://example.test/l", offers: { price: "5.00", priceCurrency: "USD" } });
    expect(node).not.toHaveProperty("aggregateRating");
    expect(node["@type"]).toBe("Product");
    expect(node.offers).toEqual({ "@type": "Offer", price: "5.00", priceCurrency: "USD" });
  });

  it("omits offers from a product without any, or with an empty array", () => {
    expect(product({ name: "Livery", url: "https://example.test/l" })).not.toHaveProperty("offers");
    expect(product({ name: "Livery", url: "https://example.test/l", offers: [] })).not.toHaveProperty("offers");
  });

  it("does not let extras reintroduce a badcodes.dev link under developer-credit or none", () => {
    const extra = { isPartOf: { "@id": "https://badcodes.dev/#website" }, author: { "@id": "https://badcodes.dev/#person" }, creator: { "@id": "https://badcodes.dev/#person" } };
    const credit = siteNode({ url: "https://c.example.test", name: "C", relation: "developer-credit", publisherId: "https://c.example.test/#org", ...extra });
    expect(credit).not.toHaveProperty("isPartOf");
    expect(credit).not.toHaveProperty("author");
    const none = siteNode({ url: "https://c.example.test", name: "C", relation: "none", publisherId: "https://c.example.test/#org", ...extra });
    expect(JSON.stringify(none)).not.toContain("badcodes.dev");
  });

  it("omits offers from a softwareApplication without any, or with an empty array", () => {
    const input = { url: "https://example.test", name: "App", description: "An app" };
    expect(softwareApplication(input)).not.toHaveProperty("offers");
    expect(softwareApplication({ ...input, offers: [] })).not.toHaveProperty("offers");
    expect(softwareApplication({ ...input, offers: { price: 1, priceCurrency: "USD" } })).toHaveProperty("offers");
  });

  it("keeps the default siteNode relation's output exactly as before", () => {
    const base = { url: "https://cubic.badcodes.dev", name: "Cubic" };
    expect(siteNode({ ...base, relation: "part-of" })).toEqual(siteNode(base));
    expect(siteNode(base)).toEqual({
      "@type": "WebSite",
      "@id": "https://cubic.badcodes.dev/#website",
      name: "Cubic",
      url: "https://cubic.badcodes.dev",
      isPartOf: { "@id": "https://badcodes.dev/#website" },
      publisher: { "@id": "https://badcodes.dev/#organization" },
      author: { "@id": "https://badcodes.dev/#person" },
    });
  });

  it("credits badcodes.dev as developer only, under its own publisher", () => {
    const node = siteNode({ url: "https://client.example.test", name: "Client", relation: "developer-credit", publisherId: "https://client.example.test/#org" });
    expect(node.creator).toEqual({ "@id": "https://badcodes.dev/#person" });
    expect(node.publisher).toEqual({ "@id": "https://client.example.test/#org" });
    expect(node).not.toHaveProperty("isPartOf");
    expect(node).not.toHaveProperty("author");
    expect(() => siteNode({ url: "https://client.example.test", name: "Client", relation: "developer-credit" })).toThrow(/publisherId/);
  });

  it("references no badcodes.dev id when the relation is none", () => {
    const node = siteNode({ url: "https://client.example.test", name: "Client", relation: "none", publisherId: "https://client.example.test/#org" });
    expect(JSON.stringify(node)).not.toContain("badcodes.dev");
    expect(node.publisher).toEqual({ "@id": "https://client.example.test/#org" });
    expect(() => siteNode({ url: "https://client.example.test", name: "Client", relation: "none" })).toThrow(/publisherId/);
  });

  it("refuses an empty FAQPage", () => {
    expect(() => faqPage([])).toThrow(/at least one/);
  });
});
