import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import { fromGeojsonVt } from "vt-pbf";
import { DEMO_FISH_SPECIES } from "./demo-fish-species";
import { MIN_DATA_ZOOM, type parseMapTileRequest } from "./map-tile-request";

export const MAX_DEMO_ZOOM = 14;
const EXTENT = 4096;
const BUFFER = 64;
const inflate = promisify(gunzip);

type DemoRow = [longitude: number, latitude: number, species: number, localTime: string];
type Point = { x: number; y: number; species: number; localTime: string };
type TileRequest = Exclude<ReturnType<typeof parseMapTileRequest>, Response>;

let indexPromise: Promise<Map<number, Map<number, Point[]>>> | undefined;

async function buildIndex() {
  const asset = await readFile(join(process.cwd(), "data", "demo-catches.json.gz"));
  const rows = JSON.parse((await inflate(asset)).toString("utf8")) as DemoRow[];
  const index = new Map<number, Map<number, Point[]>>();
  for (let zoom = MIN_DATA_ZOOM; zoom <= MAX_DEMO_ZOOM; zoom++) index.set(zoom, new Map());

  for (const [longitude, latitude, species, localTime] of rows) {
    const radians = latitude * Math.PI / 180;
    const point = { x: (longitude + 180) / 360, y: (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2, species, localTime };
    for (const [zoom, tiles] of index) {
      const width = 2 ** zoom;
      const x = point.x * width;
      const y = point.y * width;
      const margin = BUFFER / EXTENT;
      for (let col = Math.floor(x - margin); col <= Math.floor(x + margin); col++) {
        for (let row = Math.floor(y - margin); row <= Math.floor(y + margin); row++) {
          const key = col * width + row;
          const entries = tiles.get(key);
          if (entries) entries.push(point);
          else tiles.set(key, [point]);
        }
      }
    }
  }
  return index;
}

export async function getDemoTile({ z, x, y, filters }: TileRequest) {
  indexPromise ??= buildIndex().catch(error => {
    indexPromise = undefined;
    throw error;
  });
  const width = 2 ** z;
  const points = (await indexPromise).get(z)?.get(x * width + y) ?? [];
  const taxa = new Set(filters.taxon);
  const features = [];
  const occupied = z < 12 ? new Set<string>() : null;

  for (const point of points) {
    const species = DEMO_FISH_SPECIES[point.species];
    if (taxa.size && !taxa.has(species.id)) continue;
    const date = point.localTime.slice(0, 10);
    if (filters.dateStart && date < filters.dateStart || filters.dateEnd && date > filters.dateEnd) continue;

    const time = point.localTime.slice(11);
    const { timeStart, timeEnd } = filters;
    const afterStart = !timeStart || time >= timeStart;
    const beforeEnd = !timeEnd || time <= timeEnd;
    const overnight = timeStart && timeEnd && timeStart > timeEnd;
    if (!(overnight ? afterStart || beforeEnd : afterStart && beforeEnd)) continue;

    const tileX = Math.round((point.x * width - x) * EXTENT);
    const tileY = Math.round((point.y * width - y) * EXTENT);
    if (occupied) {
      const cell = `${Math.floor(tileX / 64)}:${Math.floor(tileY / 64)}`;
      if (occupied.has(cell)) continue;
      occupied.add(cell);
    }
    features.push({
      type: 1,
      geometry: [[tileX, tileY]],
      tags: { taxon_id: species.id, caught_at_local: point.localTime },
    });
  }

  if (!features.length) return null;
  const layers = { demo: { features } } as unknown as Parameters<typeof fromGeojsonVt>[0];
  return Uint8Array.from(fromGeojsonVt(layers, { version: 2, extent: EXTENT })).buffer;
}
