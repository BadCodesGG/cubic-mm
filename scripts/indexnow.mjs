#!/usr/bin/env node
/**
 * Submits a deployed site's URLs to IndexNow (Bing, Yandex and the engines that share it).
 *
 *   INDEXNOW_KEY=<key> node scripts/indexnow.mjs <site-url>
 *
 * Reads the live sitemap.xml (one level of sitemap index too), keeps the URLs on the site's own
 * host, and posts them with the key and its location, `<site-url>/<key>.txt`, which the app must
 * serve (seo-kit's indexNowKeyRoute). The site URL may come from INDEXNOW_SITE_URL or
 * NEXT_PUBLIC_SITE_URL instead of the argument. With no INDEXNOW_KEY it sends nothing and exits 0,
 * so a deploy without a key never fails on it. Exits 0 on 200 or 202, 1 otherwise.
 *
 * Dependency-free: a copy ships in seo-kit/scripts/ and runs as a post-deployment command.
 * INDEXNOW_ENDPOINT overrides the API address (tests).
 */

const ENDPOINT = process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow";
/** IndexNow's limit on one submission. */
const MAX_URLS = 10_000;

const locs = (xml) => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));

async function fetchText(url) {
  const res = await fetch(url, { headers: { "user-agent": "indexnow-submit/1.0" } });
  if (!res.ok) {throw new Error(`${url} answered ${res.status}`);}
  return res.text();
}

const onHost = (url, host) => URL.canParse(url) && new URL(url).host === host;

async function sitemapUrls(origin, host) {
  const xml = await fetchText(`${origin}/sitemap.xml`);
  if (!/<sitemapindex[\s>]/.test(xml)) {return locs(xml);}
  // Only children on the site's own host: the index must not send this script anywhere else.
  const children = locs(xml).filter((child) => onHost(child, host));
  const nested = await Promise.all(children.map((child) => fetchText(child).then(locs)));
  return nested.flat();
}

async function main() {
  const key = process.env.INDEXNOW_KEY?.trim();
  if (!key) {
    console.log("indexnow: INDEXNOW_KEY is not set; nothing submitted.");
    return 0;
  }
  if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
    console.error("indexnow: INDEXNOW_KEY must be 8 to 128 letters, digits or dashes.");
    return 1;
  }
  const site = process.argv[2] || process.env.INDEXNOW_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (!site) {
    console.error("indexnow: usage: node scripts/indexnow.mjs <site-url> (or set INDEXNOW_SITE_URL)");
    return 1;
  }
  const { origin, host } = new URL(site);

  // IndexNow takes one host per submission; a <loc> on another host would reject the whole batch.
  const urls = [...new Set((await sitemapUrls(origin, host)).filter((u) => onHost(u, host)))].slice(0, MAX_URLS);
  if (!urls.length) {
    console.error(`indexnow: ${origin}/sitemap.xml has no URLs on ${host}.`);
    return 1;
  }

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation: `${origin}/${key}.txt`, urlList: urls }),
  });
  if (res.status === 200 || res.status === 202) {
    console.log(`indexnow: submitted ${urls.length} URLs for ${host} (${res.status}).`);
    return 0;
  }
  console.error(`indexnow: ${ENDPOINT} answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return 1;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error(`indexnow: ${err.message}`);
    process.exit(1);
  },
);
