'use server'

import { z } from 'zod';
import { authServer } from '@/lib/auth/guard';
import { getCatchesWithRelations, provisionUser, submitCatch } from '@/lib/db';
import type { CatchWithRelationsSearch, FeedType } from '@/types/CatchWithRelations';
import type { Point } from 'geojson';
import type { CatchSubmission } from '@/types/Catch';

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
    offset: z.number().int().nonnegative(),
});

export async function searchCatches(
    feed: FeedType,
    user_loc: Point | null,
    params: CatchWithRelationsSearch,
) {
    const selectedFeed = z.enum(['User', 'Local', 'Global']).parse(feed);
    const session = selectedFeed === 'User' ? await authServer() : null;
    const location = selectedFeed === 'Local' ? position.nullable().parse(user_loc) : null;
    return getCatchesWithRelations(session, location, searchSchema.parse(params), selectedFeed);
}

export async function createCatch(submission: CatchSubmission) {
    const session = await authServer();
    if (!session) throw new Error('Sign in to log a catch.');
    const validated = catchSchema.parse(submission);
    await provisionUser(session);
    return submitCatch(session, validated);
}
