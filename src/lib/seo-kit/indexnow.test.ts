import { afterEach, describe, expect, it, vi } from "vitest";
import { indexNowKeyRoute, markdownResponse } from "./index";

const ctx = (key: string) => ({ params: Promise.resolve({ key }) });
const req = new Request("http://localhost/");
const KEY = "0123456789abcdef0123456789abcdef";

describe("indexNowKeyRoute", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("answers 404 when the path is not the key", async () => {
    vi.stubEnv("INDEXNOW_KEY", KEY);
    expect((await indexNowKeyRoute()(req, ctx("not-the-key-at-all"))).status).toBe(404);
  });

  it("answers 404 when INDEXNOW_KEY is unset, even for an empty key", async () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    expect((await indexNowKeyRoute()(req, ctx(KEY))).status).toBe(404);
    expect((await indexNowKeyRoute()(req, ctx(""))).status).toBe(404);
  });

  it("serves the key as text/plain at its own path", async () => {
    vi.stubEnv("INDEXNOW_KEY", KEY);
    const res = await indexNowKeyRoute()(req, ctx(KEY));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(await res.text()).toBe(KEY);
  });
});

describe("indexNowKeyRoute whitespace", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("trims the env value, as indexnow.mjs does, so both name the same key", async () => {
    vi.stubEnv("INDEXNOW_KEY", ` ${KEY} `);
    const res = await indexNowKeyRoute()(req, ctx(KEY));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(KEY);
  });
});

describe("markdownResponse", () => {
  it("is text/markdown for a body and 404 for none", async () => {
    const res = markdownResponse("# Title\n");
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(await res.text()).toBe("# Title\n");
    expect(markdownResponse(null).status).toBe(404);
  });
});
