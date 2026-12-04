import type { CatchWithRelationsSearch } from '@/types/CatchWithRelations';

export function parseCatchSearch(input: string, filters: CatchWithRelationsSearch): CatchWithRelationsSearch {
    const user_searches: string[] = [];
    const taxon_searches: string[] = [];
    const searches: string[] = [];
    for (const substring of input.split(/[,|]/)) {
        const term = substring.trim().toLowerCase();
        if (!term) continue;
        if (term.startsWith('user:')) {
            const value = term.slice(5).trim();
            if (value) user_searches.push(value);
        } else if (term.startsWith('taxon:')) {
            const value = term.slice(6).trim();
            if (value) taxon_searches.push(value);
        } else searches.push(term);
    }
    return {
        ...filters,
        offset: 0,
        searches: searches.length ? searches : null,
        user_searches: user_searches.length ? user_searches : null,
        taxon_searches: taxon_searches.length ? taxon_searches : null,
        bait_lure_select: filters.bait_lure_select === 'exclude' ? null : filters.bait_lure_select,
    };
}
