'use server'

import { getCatchesWithRelations, getImageKeyForTaxon, submitCatch } from '@/lib/db';
import type { CatchWithRelationsSearch } from '@/types/CatchWithRelations';
import type { FeedType } from '@/app/(tabs)/home/client';
import { Point } from 'geojson';
import { Catch } from '@/types/Catch';
import { authServer } from '@/lib/auth/guard';
import { z } from 'zod';

const position = z.object({
    type: z.literal('Point'),
    coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
});
const terms = z.array(z.string().min(1).max(100)).max(20).nullable();
const filterTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable();
const searchSchema = z.object({
    searches: terms,
    taxon_searches: terms,
    user_searches: terms,
    bait_lure_select: z.string().max(150).nullable(),
    use_location: z.boolean(),
    date_select: z.iso.date().nullable(),
    date_start: z.iso.date().nullish(),
    taxon_id: z.uuid().nullish(),
    time_start_select: filterTime,
    time_end_select: filterTime,
    time_zone: z.string().max(80).optional(),
    offset: z.number().int().nonnegative(),
});

export async function searchCatches(
    feed: FeedType,
    user_loc: Point | null,
    params: CatchWithRelationsSearch,
) {
    const selectedFeed = z.enum(['User', 'Local', 'Global']).parse(feed);
    const parsed = searchSchema.parse(params);
    const session = await authServer(false);
    if (selectedFeed === "User" && !session) return null;
    const location = selectedFeed === "Local" ? position.nullable().parse(user_loc) : null;
    if (selectedFeed === "Local" && !location) return null;
    const catches = await getCatchesWithRelations(session, location, parsed, selectedFeed === "User");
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
