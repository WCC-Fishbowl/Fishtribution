'use server'

import { getCatchesWithRelations, getImageKeyForTaxon, submitCatch } from '@/lib/db';
import type { CatchWithRelationsSearch } from '@/types/CatchWithRelations';
import type { FeedType } from '@/app/(tabs)/home/client';
import { Point } from 'geojson';
import { Catch } from '@/types/Catch';
import { authServer } from '@/lib/auth/guard';

export async function searchCatches(
    feed: FeedType,
    user_loc: Point | null,
    params: CatchWithRelationsSearch,
) {
    const session = await authServer(false);
    if (feed === "User" && !session) return null;
    if (feed === "Local" && !user_loc) return null;
    const catches = await getCatchesWithRelations(session, feed === "Local" ? user_loc : null, params, feed === "User");
    return catches === null ? null : Promise.all(
        catches.map(async (catchRecord) => ({
            ...catchRecord,
            taxonImageKey: catchRecord.fishTaxon.taxon_id ? (await getImageKeyForTaxon(catchRecord.fishTaxon.taxon_id))?.[0]?.s3_key ?? null : null,
        }))
    );
}

export async function createCatch(submission: Catch) {
    const session = await authServer(false);
    return session ? await submitCatch(session, submission) : null;
}
