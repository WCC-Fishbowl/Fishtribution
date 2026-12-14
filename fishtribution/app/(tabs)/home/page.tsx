import { getCatchesWithRelations, getImageKeyForTaxon } from '@/lib/db';
import { defaultCatchWithRelationsSearch } from '@/types/CatchWithRelations';
import HomeClient from './client';
import { authServer } from '@/lib/auth/guard';
import { headers } from 'next/headers'
import type { Point } from 'geojson'

//define A2 as default geolocation, in case something goes horribly wrong
/* const DEFAULT_LAT = 42.279594
const DEFAULT_LON = -83.732124
 */
//for testing purposes, use lansing instead because i'm in ann arbor
const DEFAULT_LAT = '42.7325'
const DEFAULT_LON = '-84.5555'

async function getGeoIP(): Promise<Point> {
  const h = await headers();
  const lat = parseFloat(h.get('x-vercel-ip-latitude') ?? DEFAULT_LAT);
  const lon = parseFloat(h.get('x-vercel-ip-longitude') ?? DEFAULT_LON);

  console.log("Fallback fell back to ", lon, lat);

  return {
    type: "Point",
    coordinates: [lon, lat]
  }
}

export default async function HomePage() {
  const session = await authServer(false);

  const geolocation = await getGeoIP();

  if (session) {
    const catches = await getCatchesWithRelations(session, null, false, defaultCatchWithRelationsSearch);
    const catchesWithTaxonKeys = await Promise.all(
      catches.filter((catchRecord) => !catchRecord.catchRecord.deleted_at)
      .map(async (catchRecord) => {
        const taxonImageKey =
          (await getImageKeyForTaxon(catchRecord.fishTaxon.taxon_id))?.[0]?.s3_key ?? null;

        return { ...catchRecord, taxonImageKey };
      })
    );
    return <HomeClient catchesParam={catchesWithTaxonKeys} fallbackLocation={geolocation} />;
  } else {
    return <HomeClient catchesParam={null} fallbackLocation={geolocation}/>;
  }
}