/**
 * schema.org nodes for every badcodes.dev site, joined into one entity graph by stable `@id`s.
 *
 * The three root ids are join keys: once indexed they must never change. Each app's WebSite is
 * `isPartOf` the badcodes.dev WebSite, `author` the Person and `publisher` the Organization, so a
 * crawler resolves every app to the same owner. The Person's fields are copied from portfolio's
 * `src/data/profile.ts` (its tests hold them equal): nothing here is invented.
 */

export type JsonLdNode = Record<string, unknown>;

export const ROOT_URL = "https://badcodes.dev";
export const PERSON_ID = `${ROOT_URL}/#person`;
export const ORGANIZATION_ID = `${ROOT_URL}/#organization`;
export const WEBSITE_ID = `${ROOT_URL}/#website`;

const ref = (id: string) => ({ "@id": id });
const origin = (url: string) => url.trim().replace(/\/+$/, "");

/** Who the Person is, as portfolio's profile states it. */
export const PERSON = {
  name: "Layth Abdelqader",
  alternateName: "BadCodesGG",
  url: ROOT_URL,
  sameAs: ["https://github.com/BadCodesGG", "https://linkedin.com/in/laythabdelqader"],
} as const;

/** The Person. `extra` adds fields a page shows (job title, address); it cannot change the id. */
export function personNode(extra: JsonLdNode = {}): JsonLdNode {
  return { "@type": "Person", ...PERSON, sameAs: [...PERSON.sameAs], ...extra, "@id": PERSON_ID };
}

/** The badcodes.dev brand every app is published under, founded by the Person. */
export function organizationNode(extra: JsonLdNode = {}): JsonLdNode {
  return { "@type": "Organization", name: "badcodes.dev", url: ROOT_URL, founder: ref(PERSON_ID), ...extra, "@id": ORGANIZATION_ID };
}

/** The `@id` of a site's WebSite node: the root's own for badcodes.dev, `<origin>/#website` otherwise. */
export function siteId(url: string): string {
  return origin(url) === ROOT_URL ? WEBSITE_ID : `${origin(url)}/#website`;
}

/**
 * How a site relates to badcodes.dev: `part-of` (our own apps: part of the root site, authored by the
 * Person), `developer-credit` (a client site we built: credits the Person as `creator` only) or
 * `none` (no reference to any badcodes.dev id).
 */
export type SiteRelation = "part-of" | "developer-credit" | "none";

type SiteInput = { url: string; name: string; relation?: SiteRelation; publisherId?: string } & JsonLdNode;

/**
 * A site's WebSite node. By default every site but badcodes.dev itself is part of the badcodes.dev
 * site. The other relations need `publisherId`, the `@id` of the site's own publisher.
 */
export function siteNode({ url, name, relation = "part-of", publisherId, ...extra }: SiteInput): JsonLdNode {
  const id = siteId(url);
  if (relation === "part-of") {
    return {
      "@type": "WebSite",
      "@id": id,
      name,
      url: origin(url),
      ...extra,
      ...(id === WEBSITE_ID ? {} : { isPartOf: ref(WEBSITE_ID) }),
      publisher: ref(ORGANIZATION_ID),
      author: ref(PERSON_ID),
    };
  }
  if (!publisherId) {
    throw new Error(`siteNode relation "${relation}" needs a publisherId`);
  }
  // `extra` cannot reintroduce a link to badcodes.dev that the relation rules out.
  const safe = { ...extra };
  for (const key of ["isPartOf", "author", "creator"]) {
    delete safe[key];
  }
  return {
    "@type": "WebSite",
    "@id": id,
    name,
    url: origin(url),
    ...safe,
    ...(relation === "developer-credit" ? { creator: ref(PERSON_ID) } : {}),
    publisher: ref(publisherId),
  };
}

type AppInput = { url: string; name: string; description: string; applicationCategory?: string } & JsonLdNode;

function app(type: string, { url, name, description, applicationCategory = "UtilitiesApplication", ...extra }: AppInput): JsonLdNode {
  return {
    "@type": type,
    "@id": `${origin(url)}/#app`,
    name,
    description,
    url: origin(url),
    applicationCategory,
    ...extra,
    isPartOf: ref(siteId(url)),
    author: ref(PERSON_ID),
    publisher: ref(ORGANIZATION_ID),
  };
}

/** A browser app. */
export function webApplication(input: AppInput): JsonLdNode {
  return app("WebApplication", input);
}

export type Offer = { price: string | number; priceCurrency: string; url?: string; name?: string; availability?: string };
const offer = (o: Offer) => ({ "@type": "Offer", ...o });
const offers = (o: Offer | Offer[]) => (Array.isArray(o) ? o.map(offer) : offer(o));

/** `{ offers }`, or nothing when there are none: an empty `offers` is invalid markup. */
const offersEntry = (o?: Offer | Offer[]) => (!o || (Array.isArray(o) && !o.length) ? {} : { offers: offers(o) });

/** Software with real prices: `offers` comes from the product's own pricing, never a placeholder; none, none emitted. */
export function softwareApplication({ offers: o, ...input }: AppInput & { offers?: Offer | Offer[] }): JsonLdNode {
  return { ...app("SoftwareApplication", input), ...offersEntry(o) };
}

/** An FAQPage from questions the page shows. An empty one is invalid markup, so it throws. */
export function faqPage(items: { question: string; answer: string }[], extra: JsonLdNode = {}): JsonLdNode {
  if (!items.length) {throw new Error("faqPage needs at least one question");}
  return {
    "@type": "FAQPage",
    ...extra,
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

/** A breadcrumb trail, first crumb first. */
export function breadcrumbList(trail: { name: string; url: string }[], extra: JsonLdNode = {}): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    ...extra,
    itemListElement: trail.map((crumb, i) => ({ "@type": "ListItem", position: i + 1, name: crumb.name, item: crumb.url })),
  };
}

export type AggregateRating = { ratingValue: number; reviewCount: number; bestRating?: number };

/** A product. `aggregateRating` and `offers` only from real data: without them the keys are left out entirely. */
export function product({
  offers: o,
  aggregateRating,
  ...input
}: { name: string; url: string; offers?: Offer | Offer[]; aggregateRating?: AggregateRating } & JsonLdNode): JsonLdNode {
  return {
    "@type": "Product",
    ...input,
    ...offersEntry(o),
    ...(aggregateRating ? { aggregateRating: { "@type": "AggregateRating", ...aggregateRating } } : {}),
  };
}

/** Nodes as one graph under a single `@context`; a node's own `@context` is dropped. */
export function graph(...nodes: JsonLdNode[]): JsonLdNode {
  return {
    "@context": "https://schema.org",
    "@graph": nodes.map((node) => {
      const copy = { ...node };
      delete copy["@context"];
      return copy;
    }),
  };
}
