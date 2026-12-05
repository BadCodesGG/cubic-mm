/** A backslash, u, 003c: JSON's escape for `<`, built from char codes so no tool can unescape it. */
const LT_ESCAPE = `${String.fromCharCode(92)}u003c`;

/**
 * A JSON-LD object as the text of a `<script>` tag. `<` is written as its JSON escape, which JSON
 * reads back as the same character, so a `</script>` or `<!--` inside a string can never close the tag.
 */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, LT_ESCAPE);
}

/** Server component: one `<script type="application/ld+json">` holding `data`. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />;
}
