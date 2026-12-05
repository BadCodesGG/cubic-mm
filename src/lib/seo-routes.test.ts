import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import { GET as indexNowKey } from "@/app/indexnow/[key]/route";
import { FAQ, HOW_IT_WORKS } from "@/lib/home-content";
import { llmsFull, llmsIndex } from "@/lib/llms-content";
import nextConfig from "../../next.config";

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

describe("robots", () => {
  it("edge 4: allows all 11 AI crawlers and keeps the IndexNow rewrite target closed in every group", () => {
    const r = robots();
    const rules = [r.rules].flat();
    expect(rules.map((g) => g.userAgent)).toEqual(["*", ...BOTS]);
    for (const g of rules) {
      expect(g.allow).toBe("/");
      expect(g.disallow).toEqual(["/indexnow/"]);
    }
    expect(r.sitemap).toBe("https://cubic.badcodes.dev/sitemap.xml");
  });
});

describe("IndexNow key file", () => {
  const KEY = "0123456789abcdef0123456789abcdef";
  const ctx = (key: string) => ({ params: Promise.resolve({ key }) });
  const req = new Request("http://localhost/");
  afterEach(() => vi.unstubAllEnvs());

  it("edge 6: answers the key only for the key, and 404s while INDEXNOW_KEY is unset", async () => {
    vi.stubEnv("INDEXNOW_KEY", KEY);
    expect((await indexNowKey(req, ctx("not-the-key-at-all"))).status).toBe(404);
    expect((await indexNowKey(req, ctx("llms-full"))).status).toBe(404);
    const ok = await indexNowKey(req, ctx(KEY));
    expect(ok.status).toBe(200);
    expect(await ok.text()).toBe(KEY);
    vi.stubEnv("INDEXNOW_KEY", "");
    expect((await indexNowKey(req, ctx(KEY))).status).toBe(404);
    expect((await indexNowKey(req, ctx(""))).status).toBe(404);
  });

  it("is reached through one afterFiles rewrite, so /llms-full.txt and /robots.txt keep their own routes", async () => {
    // An array of rewrites is applied after the filesystem routes; only beforeFiles would shadow them.
    expect(await nextConfig.rewrites?.()).toEqual([{ source: "/:key([A-Za-z0-9-]{8,128}).txt", destination: "/indexnow/:key" }]);
  });
});

describe("llms.txt", () => {
  it("follows llmstxt.org and links the full text", () => {
    const index = llmsIndex();
    expect(index.startsWith("# One Cubic Millimetre\n\n> ")).toBe(true);
    expect(index).toContain("(https://cubic.badcodes.dev/llms-full.txt)");
    expect(index).toContain("(https://cubic.badcodes.dev/about)");
  });

  it("llms-full.txt carries the home page's steps and FAQ word for word", () => {
    const full = llmsFull();
    expect(full.startsWith("# One Cubic Millimetre\n\n> ")).toBe(true);
    expect(HOW_IT_WORKS.length).toBeGreaterThan(0);
    for (const step of HOW_IT_WORKS) expect(full).toContain(step.body);
    expect(FAQ.length).toBeGreaterThan(0);
    for (const { question, answer } of FAQ) {
      expect(full).toContain(`### ${question}`);
      expect(full).toContain(answer);
    }
    expect(full + llmsIndex()).not.toContain("—");
  });
});
