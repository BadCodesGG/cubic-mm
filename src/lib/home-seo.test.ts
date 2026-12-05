import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HomeView } from "@/components/home/home-view";
import { AUDIO_PREF_KEY } from "@/engine/audio/pref";
import { DEFAULT_PARAMS } from "@/engine/sim/model";
import { PREF_KEYS, TOUR_KEY } from "@/engine/prefs";
import { datasetFacts } from "@/lib/dataset-facts";
import { ABOUT, FAQ, HOW_IT_WORKS, INTRO } from "@/lib/home-content";

// The home page as the server renders it: what a crawler, or a reader without JavaScript, receives.
const html = renderToStaticMarkup(createElement(HomeView));
const root = path.join(import.meta.dirname, "..", "..");
const source = (file: string) => readFileSync(path.join(root, file), "utf8");

/** Markup to plain text: tags dropped, the entities React writes decoded, whitespace collapsed. */
function text(markup: string): string {
  return markup
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
}

type Node = Record<string, unknown>;

function jsonLdNodes(): Node[] {
  const nodes: Node[] = [];
  for (const [, body] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const data = JSON.parse(body) as Node & { "@graph"?: Node[] };
    nodes.push(...(data["@graph"] ?? [data]));
  }
  return nodes;
}

const visible = text(html);
const int = new Intl.NumberFormat("en-US");

describe("home page copy", () => {
  it("edge 1: the server HTML has exactly one <h1>, and it is not visually hidden", () => {
    const h1s = html.match(/<h1[\s>][^]*?<\/h1>/g) ?? [];
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).not.toContain("sr-only");
  });

  it("edge 2: the FAQPage entries equal the visible FAQ, question for question", () => {
    const faq = jsonLdNodes().find((n) => n["@type"] === "FAQPage") as
      | { mainEntity: { name: string; acceptedAnswer: { text: string } }[] }
      | undefined;
    expect(faq, "no FAQPage node").toBeDefined();
    expect(FAQ.length).toBeGreaterThanOrEqual(4);
    expect(FAQ.length).toBeLessThanOrEqual(6);
    expect(faq!.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(FAQ.map((f) => [f.question, f.answer]));
    for (const { question, answer } of FAQ) {
      expect(visible, question).toContain(question);
      expect(visible, question).toContain(answer);
    }
  });

  it("shows the intro, About and How it works copy, at least 300 words of it", () => {
    expect(visible).toContain(INTRO);
    for (const p of ABOUT) expect(visible).toContain(p);
    for (const step of HOW_IT_WORKS) {
      expect(visible).toContain(step.title);
      expect(visible).toContain(step.body);
    }
    expect(visible.split(" ").filter((w) => /[A-Za-z0-9]/.test(w)).length).toBeGreaterThanOrEqual(300);
  });

  it("links back to badcodes.dev and on to the About page", () => {
    expect(html).toMatch(/<a [^>]*href="https:\/\/badcodes\.dev"[^>]*>Part of badcodes\.dev<\/a>/);
    expect(html).toMatch(/<a [^>]*href="\/about"/);
  });

  it("edge 5: the scene comes first, and the copy is outside the canvas's non-selectable block", () => {
    const canvas = html.indexOf("<canvas");
    const h1 = html.indexOf("<h1");
    expect(canvas).toBeGreaterThanOrEqual(0);
    expect(canvas).toBeLessThan(h1);
    const scene = html.match(/<div data-scene="true"[^>]*>/)?.[0] ?? "";
    expect(scene).toContain("h-svh");
    expect(html.slice(html.indexOf("</canvas>"), h1)).toMatch(/<\/div>/);
  });
});

// Edge 3: every factual claim in the copy, held against the code that makes it true.
describe("edge 3: the copy's claims are backed by the code", () => {
  const all = [INTRO, ...ABOUT, ...HOW_IT_WORKS.map((s) => s.body), ...FAQ.map((f) => f.answer)].join(" ");
  const facts = datasetFacts();

  it("quotes the dataset's counts as the site loads them (public/data via datasetFacts)", () => {
    for (const n of [facts.neuronCount, facts.synapseCount, facts.excitatory, facts.inhibitory]) expect(all).toContain(int.format(n));
    expect(all).toContain(facts.credits.licence);
    expect(facts.credits.dataset).toContain("minnie65");
  });

  it("quotes the simulation's own parameters (src/engine/sim/model.ts DEFAULT_PARAMS)", () => {
    expect(all).toContain(`${int.format(DEFAULT_PARAMS.slowMo)} times`);
    expect(all).toContain(`${DEFAULT_PARAMS.conductionMps} m/s`);
    expect(source("src/engine/sim/model.ts")).toMatch(/leaky integrate-and-fire/i);
  });

  it("names only keys the engine handles (fly.ts, picker.ts, app.ts)", () => {
    const fly = source("src/engine/camera/fly.ts");
    for (const k of ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE"]) expect(fly).toContain(`"${k}"`);
    const picker = source("src/engine/picker.ts");
    expect(picker).toContain('e.code === "Space"');
    expect(picker).toContain('e.code === "KeyR"');
    expect(picker).toContain("onDoubleClick");
    expect(source("src/engine/app.ts")).toContain('e.code === "KeyP"');
    expect(source("src/components/hud/touch-pad.tsx")).toMatch(/label="Move"[\s\S]*label="Look"/);
  });

  it("names the four guided stories by their own titles (src/engine/stories.ts)", () => {
    const stories = source("src/engine/stories.ts");
    for (const title of [
      "A basket cell silences its neighbours",
      "The longest axon in the volume",
      "Layer 4 feeds layer 2/3",
      "One cell's whole world",
    ]) {
      expect(stories).toContain(`title: "${title}"`);
      expect(all.toLowerCase()).toContain(title.toLowerCase().replace(/ silences /, " silencing ").replace(/ feeds /, " feeding "));
    }
  });

  it("states the WebGPU, WebGL 2 and still-frame paths (experience.tsx, sim/cpu.ts)", () => {
    const experience = source("src/components/experience.tsx");
    expect(experience).toContain('"gpu" in navigator');
    expect(experience).toContain('getContext("webgl2")');
    expect(experience).toContain("prefers-reduced-motion");
    expect(experience).toContain("Enter anyway");
    expect(source("src/engine/sim/cpu.ts")).toContain("new Worker(");
    expect(all).toContain("Enter anyway");
  });

  it("stores only the settings it names, in local storage (src/engine/prefs.ts)", () => {
    expect(Object.values(PREF_KEYS).sort()).toEqual(["cmm-audio", "cmm-motion", "cmm-quality"]);
    expect(TOUR_KEY).toBe("cmm-tour");
    const files = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const p = path.join(dir, name);
        if (statSync(p).isDirectory()) return name === "seo-kit" ? [] : files(p);
        return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
      });
    const src = files(path.join(root, "src"));
    const storage = src.filter((f) => /localStorage|sessionStorage|indexedDB|document\.cookie/.test(readFileSync(f, "utf8")));
    expect(storage.map((f) => path.relative(root, f).replace(/\\/g, "/")).sort()).toEqual(["src/engine/audio/pref.ts", "src/engine/prefs.ts"]);
    expect(AUDIO_PREF_KEY).toBe(PREF_KEYS.audio);
    // The only network read is the dataset, from this site's own /data.
    const sinks = src.filter((f) => /\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket|EventSource/.test(readFileSync(f, "utf8")));
    expect(sinks.map((f) => path.relative(root, f).replace(/\\/g, "/"))).toEqual(["src/engine/data.ts"]);
    expect(source("src/engine/app.ts")).toMatch(/loadDataset\("\/data"/);
    expect(all).toContain("local storage");
  });

  it("describes the share link as the URL hash that follows the view (src/engine/share.ts)", () => {
    expect(source("src/engine/share.ts")).toContain("a link made against a different build is ignored");
    expect(source("src/components/hud/share.tsx")).toContain("Copies a link to the current view");
  });
});
