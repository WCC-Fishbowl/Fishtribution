import { z } from "zod";

export const MIN_DATA_ZOOM = 7;
const MAX_ZOOM = 22;
const DEFAULT_TIME_ZONE = "America/Detroit";
const TIME_ZONE_PATTERN = /^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+)*$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const querySchema = z.object({
  timeZone: z.string().max(80).regex(TIME_ZONE_PATTERN).default(DEFAULT_TIME_ZONE),
  taxon: z.array(z.uuid()).max(50),
  dateStart: z.iso.date().optional(),
  dateEnd: z.iso.date().optional(),
  timeStart: z.string().regex(TIME_PATTERN).optional(),
  timeEnd: z.string().regex(TIME_PATTERN).optional(),
});

function readTileCoordinate(value: string): number | null {
  if (!/^(0|[1-9]\d{0,8})$/.test(value)) return null;
  const coordinate = Number(value);
  return Number.isSafeInteger(coordinate) ? coordinate : null;
}

export function parseMapTileRequest(routeParams: { z: string; x: string; y: string }, params: URLSearchParams) {
  const z = readTileCoordinate(routeParams.z);
  const x = readTileCoordinate(routeParams.x);
  const y = readTileCoordinate(routeParams.y);

  if (z === null || x === null || y === null || z > MAX_ZOOM || x >= 2 ** z || y >= 2 ** z) {
    return Response.json({ error: "Invalid tile coordinates" }, { status: 400 });
  }

  const scalarFilters = ["dateStart", "dateEnd", "timeStart", "timeEnd", "timeZone"];
  const allowedKeys = new Set(["taxon", ...scalarFilters]);
  if ([...params.keys()].some(key => !allowedKeys.has(key))) {
    return Response.json({ error: "Unsupported filter parameter" }, { status: 400 });
  }

  if (scalarFilters.some(key => params.getAll(key).length > 1)) {
    return Response.json({ error: "Duplicate filter parameter" }, { status: 400 });
  }

  const parsed = querySchema.safeParse({
    taxon: params.getAll("taxon"),
    timeZone: params.get("timeZone") ?? undefined,
    dateStart: params.get("dateStart") ?? undefined,
    dateEnd: params.get("dateEnd") ?? undefined,
    timeStart: params.get("timeStart") ?? undefined,
    timeEnd: params.get("timeEnd") ?? undefined,
  });

  if (!parsed.success) {
    return Response.json({ error: "Invalid map filters" }, { status: 400 });
  }

  const filters = parsed.data;
  if (filters.dateStart && filters.dateEnd && filters.dateEnd < filters.dateStart) {
    return Response.json({ error: "End date precedes start date" }, { status: 400 });
  }

  try {
    const timeZone = new Intl.DateTimeFormat("en-US", { timeZone: filters.timeZone }).resolvedOptions().timeZone;
    return { z, x, y, filters: { ...filters, timeZone } };
  } catch {
    return Response.json({ error: "Unknown time zone" }, { status: 400 });
  }
}
