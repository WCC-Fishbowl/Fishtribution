'use server'

import { getCatchesWithRelations, submitCatch } from '@/lib/db';
import type { CatchWithRelationsSearch } from '@/types/CatchWithRelations';
import type { FeedType } from '@/app/(tabs)/home/client';
import { Point } from 'geojson';
import { Catch } from '@/types/Catch';
import { authServer } from '@/lib/auth/guard';

export async function searchCatches(
    feed: FeedType,
    user_loc: Point | null,
    params: CatchWithRelationsSearch,
    setFilters: React.Dispatch<React.SetStateAction<CatchWithRelationsSearch>>,
) {
    const session = await authServer(false);
    if (feed === "User" && session)
        setFilters((prev) => ({
            ...prev,
            user_searches: prev.user_searches?.includes(session.user.id)
                ? prev.user_searches
                : [...(prev.user_searches ?? []), session.user.id]
        }));
    return getCatchesWithRelations(session, feed === "Local" ? user_loc : null, params);
}

export async function createCatch(submission: Catch) {
    const session = await authServer(false);
    return session ? await submitCatch(session, submission) : null;
}