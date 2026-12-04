import { neon } from "@neondatabase/serverless";
import { NextRequest } from "next/server";
import { MIN_DATA_ZOOM, parseMapTileRequest } from "@/lib/map-tile-request";
import { authServer } from "@/lib/auth/guard";

export const runtime = "nodejs";

const EXTENT = 4096;
const BUFFER = 64;

let softDeletePromise: Promise<boolean> | undefined;

function hasSoftDeleteColumn(): Promise<boolean> {
  if (!softDeletePromise) {
    const sql = neon(process.env.DATABASE_URL!);
    softDeletePromise = sql`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'catches'
          AND column_name = 'deleted_at'
      ) AS present
    `.then(rows => Boolean(rows[0]?.present)).catch(error => {
      softDeletePromise = undefined;
      throw error;
    });
  }
  return softDeletePromise;
}

function byteaToUint8Array(value: unknown): Uint8Array {
  if (value == null) return new Uint8Array();
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (typeof value === "string" && /^\\x(?:[0-9a-f]{2})*$/i.test(value)) {
    return Uint8Array.from(Buffer.from(value.slice(2), "hex"));
  }
  if (typeof value === "string" && /^(?:[0-9a-f]{2})*$/i.test(value)) {
    return Uint8Array.from(Buffer.from(value, "hex"));
  }
  if (typeof value === "object" && value !== null && "data" in value) {
    const data = (value as { data: unknown }).data;
    if (Array.isArray(data) && data.every(item => Number.isInteger(item) && item >= 0 && item <= 255)) {
      return Uint8Array.from(data);
    }
  }
  throw new Error("Unexpected vector tile payload from database");
}

const cacheHeaders = {
  "Cache-Control": "private, no-store",
};

export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/fishTiles/[z]/[x]/[y]">
) {
  const parsed = parseMapTileRequest(await context.params, request.nextUrl.searchParams);
  if (parsed instanceof Response) return parsed;
  const { z, x, y, filters } = parsed;

  if (z < MIN_DATA_ZOOM) {
    return new Response(null, { status: 204, headers: cacheHeaders });
  }

  if (!process.env.DATABASE_URL) {
    return Response.json({ error: "Database is not configured" }, { status: 503 });
  }

  try {
    const session = await authServer();
    if (!session) return new Response(null, { status: 204, headers: cacheHeaders });

    const sql = neon(process.env.DATABASE_URL);
    const softDeleteEnabled = await hasSoftDeleteColumn();
    const values: Array<string | number> = [z, x, y, session.user.id];
    const conditions = [
      "c.user_id = $4::uuid",
      "c.pos IS NOT NULL",
      "regexp_replace(lower(t.common_name), '[^a-z0-9]', '', 'g') <> 'deletedfish'",
      "regexp_replace(lower(t.scientific_name), '[^a-z0-9]', '', 'g') <> 'deletedfish'",
      "ST_Intersects(c.pos, bounds.geography_bounds)",
    ];

    if (softDeleteEnabled) conditions.push("c.deleted_at IS NULL");
    if (filters.taxon.length > 0) {
      values.push(filters.taxon.join(","));
      conditions.push(`c.taxon_id = ANY(string_to_array($${values.length}::text, ',')::uuid[])`);
    }
    const hasLocalFilters = filters.dateStart || filters.dateEnd || filters.timeStart || filters.timeEnd;
    const local = hasLocalFilters ? `(c.caught_at AT TIME ZONE $${values.push(filters.timeZone)}::text)` : "";
    const caughtTime = `date_trunc('minute', ${local})::time`;
    if (filters.dateStart) {
      values.push(filters.dateStart);
      conditions.push(`${local}::date >= $${values.length}::date`);
    }
    if (filters.dateEnd) {
      values.push(filters.dateEnd);
      conditions.push(`${local}::date <= $${values.length}::date`);
    }
    if (filters.timeStart && filters.timeEnd) {
      values.push(filters.timeStart, filters.timeEnd);
      const start = `$${values.length - 1}::time`;
      const end = `$${values.length}::time`;
      if (filters.timeStart <= filters.timeEnd) {
        conditions.push(`${caughtTime} BETWEEN ${start} AND ${end}`);
      } else {
        conditions.push(`(${caughtTime} >= ${start} OR ${caughtTime} <= ${end})`);
      }
    } else if (filters.timeStart) {
      values.push(filters.timeStart);
      conditions.push(`${caughtTime} >= $${values.length}::time`);
    } else if (filters.timeEnd) {
      values.push(filters.timeEnd);
      conditions.push(`${caughtTime} <= $${values.length}::time`);
    }

    const rows = await sql.query(`
      WITH bounds AS (
        SELECT
          ST_TileEnvelope($1::integer, $2::integer, $3::integer) AS tile_bounds,
          ST_Transform(
            ST_TileEnvelope($1::integer, $2::integer, $3::integer, margin => ${BUFFER}.0 / ${EXTENT}.0),
            4326
          )::geography AS geography_bounds
      ),
      features AS (
        SELECT
          ST_AsMVTGeom(
            ST_Transform(c.pos::geometry, 3857),
            bounds.tile_bounds,
            ${EXTENT},
            ${BUFFER}
          ) AS geom,
          c.catch_id::text AS catch_id,
          c.taxon_id::text AS taxon_id,
          floor(extract(epoch FROM c.caught_at))::bigint AS caught_at_epoch
        FROM catches AS c
        JOIN fish_taxa AS t ON t.taxon_id = c.taxon_id
        CROSS JOIN bounds
        WHERE ${conditions.join(" AND ")}
        ORDER BY c.caught_at DESC
        LIMIT 20000
      )
      SELECT COALESCE(ST_AsMVT(features.*, 'fish', ${EXTENT}, 'geom'), ''::bytea) AS tile
      FROM features
    `, values);

    const bytes = byteaToUint8Array(rows[0]?.tile);
    if (bytes.length === 0) {
      return new Response(null, { status: 204, headers: cacheHeaders });
    }

    const payload = new Uint8Array(bytes.length);
    payload.set(bytes);
    return new Response(payload.buffer, {
      status: 200,
      headers: {
        ...cacheHeaders,
        "Content-Type": "application/vnd.mapbox-vector-tile",
      },
    });
  } catch (error) {
    console.error("Fish tile request failed:", error);
    return Response.json({ error: "Unable to load fish map tiles" }, { status: 500 });
  }
}
