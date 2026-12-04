'use server'

import { getCatchesWithRelations, getImageKeyForTaxon, submitCatch } from '@/lib/db';
import type { CatchWithRelationsSearch } from '@/types/CatchWithRelations';
import type { FeedType } from '@/app/(tabs)/home/client';
import { Point } from 'geojson';
import type { CatchSubmission } from '@/types/Catch';
import { z } from 'zod';
import { authServer } from '@/lib/auth/guard';

const position = z.object({
    type: z.literal('Point'),
    coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
});
const catchSchema = z.strictObject({
    catch_id: z.uuid(),
    taxon_id: z.uuid(),
    pos: position.nullable(),
    length_cm: z.number().positive().lt(100000000).nullable(),
    weight_kg: z.number().positive().lt(10000000).nullable(),
    bait_or_lure: z.string().max(150).nullable(),
    notes: z.string().max(10000).nullable(),
    caught_at: z.date(),
});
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

export async function createCatch(submission: CatchSubmission) {
    const session = await authServer();
    if (!session) throw new Error('Sign in to log a catch.');
    return submitCatch(session, catchSchema.parse(submission));
}
