import { getCatchesWithRelations, getImageKeyForTaxon } from '@/lib/db';
import { defaultCatchWithRelationsSearch } from '@/types/CatchWithRelations';
import HomeClient from './client';
import { authServer } from '@/lib/auth/guard';

export default async function HomePage() {
  const session = await authServer(false);
  if (session) {
    console.log("USER ID:" + session.user.id);
    const catches = await getCatchesWithRelations(session, null, defaultCatchWithRelationsSearch);
    const catchesWithTaxonKeys = await Promise.all(
      catches.filter((catchRecord) => !catchRecord.catchRecord.deleted_at)
      .map(async (catchRecord) => {
        const taxonImageKey =
          (await getImageKeyForTaxon(catchRecord.fishTaxon.taxon_id))?.[0]?.s3_key ?? null;

        return { ...catchRecord, taxonImageKey };
      })
    );
    return <HomeClient catchesParam={catchesWithTaxonKeys} />;
  } else {
    return <HomeClient catchesParam={null} />;
  }
}