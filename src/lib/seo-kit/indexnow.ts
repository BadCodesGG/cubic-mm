/**
 * The IndexNow key file. IndexNow proves a site owns its key by fetching `/<key>.txt` and reading
 * the key back. The key comes from an env var, read per request, so the route answers 404 until
 * one is set and for any path but the key's own.
 *
 * Next has no `[key].txt` segment, so the app rewrites `/:key([A-Za-z0-9-]{8,128}).txt` onto a
 * folder holding this handler, e.g. `app/indexnow/[key]/route.ts` with `force-dynamic`.
 * `scripts/indexnow.mjs` (copied with the kit) submits the sitemap's URLs after a deploy.
 */
export function indexNowKeyRoute(envName = "INDEXNOW_KEY") {
  return async (_req: Request, { params }: { params: Promise<{ key: string }> }): Promise<Response> => {
    // Trimmed as indexnow.mjs trims it, so the file served and the key submitted always agree.
    const expected = process.env[envName]?.trim();
    const { key } = await params;
    if (!expected || key !== expected) {return new Response("Not found", { status: 404 });}
    return new Response(expected, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  };
}
