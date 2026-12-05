/**
 * llms.txt and llms-full.txt in the llmstxt.org format: an H1 with the site's name, a blockquote
 * summary, optional free text, then H2 sections. llms.txt lists links; llms-full.txt carries the
 * text itself.
 */

export type LlmsLink = { title: string; url: string; description?: string };
export type LlmsSection = { title: string; links: LlmsLink[] };
export type LlmsInput = { name: string; summary: string; details?: string; sections?: LlmsSection[] };

export type LlmsEntry = { title: string; url?: string; body: string };
export type LlmsFullSection = { title: string; entries: LlmsEntry[] };
export type LlmsFullInput = { name: string; summary: string; details?: string; sections?: LlmsFullSection[] };

/** One line: a heading, quote or list item must not be broken by a newline in the data. */
const line = (s: string) => s.replace(/\s+/g, " ").trim();
/** Link text: a bracket, parenthesis or backslash would end or bend the link. */
const text = (s: string) => line(s).replace(/[\\[\]()]/g, "\\$&");
/** Link destination: spaces, brackets and parentheses percent-encoded, so the URL stays one token. */
const href = (s: string) => s.trim().replace(/[\s()[\]<>]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`);
const link = (title: string, url: string) => `[${text(title)}](${href(url)})`;

function head(name: string, summary: string, details?: string): string[] {
  const out = [`# ${line(name)}`, "", `> ${line(summary)}`, ""];
  if (details?.trim()) {out.push(details.trim(), "");}
  return out;
}

export function llmsTxt({ name, summary, details, sections = [] }: LlmsInput): string {
  const out = head(name, summary, details);
  for (const section of sections) {
    if (!section.links.length) {continue;}
    out.push(`## ${line(section.title)}`, "");
    for (const l of section.links) {
      out.push(`- ${link(l.title, l.url)}${l.description?.trim() ? `: ${line(l.description)}` : ""}`);
    }
    out.push("");
  }
  return `${out.join("\n").trimEnd()}\n`;
}

export function llmsFullTxt({ name, summary, details, sections = [] }: LlmsFullInput): string {
  const out = head(name, summary, details);
  for (const section of sections) {
    if (!section.entries.length) {continue;}
    out.push(`## ${line(section.title)}`, "");
    for (const e of section.entries) {
      // A body's own H1 to H3 would read as a new site, section or entry, so they drop to H4.
      const body = e.body.trim().replace(/^#{1,3}(?= )/gm, "####");
      out.push(`### ${e.url ? link(e.title, e.url) : text(e.title)}`, "", body, "");
    }
  }
  return `${out.join("\n").trimEnd()}\n`;
}

/** A route handler serving the built text as text/plain, cached for an hour. */
export function llmsRoute(build: () => string | Promise<string>): () => Promise<Response> {
  return async () =>
    new Response(await build(), {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
    });
}

/** A page's Markdown alternate as text/markdown, or a 404 when there is no such page. */
export function markdownResponse(body: string | null, canonical?: string): Response {
  if (body === null) {return new Response("Not found", { status: 404 });}
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      // The HTML page is the one to index; this is the same content for agents.
      ...(canonical ? { Link: `<${canonical}>; rel="canonical"` } : {}),
    },
  });
}
