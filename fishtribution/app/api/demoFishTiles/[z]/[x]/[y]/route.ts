import type { NextRequest } from "next/server";
import { getDemoTile, MAX_DEMO_ZOOM } from "@/lib/demo-fish-tiles";
import { MIN_DATA_ZOOM, parseMapTileRequest } from "@/lib/map-tile-request";

export const runtime = "nodejs";

const headers = { "Cache-Control": "public, max-age=3600, s-maxage=86400" };

export async function GET(request: NextRequest, context: RouteContext<"/api/demoFishTiles/[z]/[x]/[y]">) {
  const tile = parseMapTileRequest(await context.params, request.nextUrl.searchParams);
  if (tile instanceof Response) return tile;
  if (tile.z < MIN_DATA_ZOOM || tile.z > MAX_DEMO_ZOOM) {
    return new Response(null, { status: 204, headers });
  }

  const bytes = await getDemoTile(tile);
  if (!bytes) return new Response(null, { status: 204, headers });

  return new Response(bytes, {
    headers: { ...headers, "Content-Type": "application/vnd.mapbox-vector-tile" },
  });
}
