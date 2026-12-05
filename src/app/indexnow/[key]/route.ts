import { indexNowKeyRoute } from "@/lib/seo-kit";

// Served at /<INDEXNOW_KEY>.txt through a rewrite in next.config.ts. Read per request, so the key
// comes from the running server's env and the route is a 404 until it is set.
export const dynamic = "force-dynamic";

export const GET = indexNowKeyRoute();
