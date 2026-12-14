import { Catch } from "./Catch";
import { FishTaxon } from "./FishTaxon";
import { User } from "./User";

export type CatchWithRelations = {
    catchRecord: Catch;
    user: User;
    fishTaxon: FishTaxon;
    imageKeys: string[];
}

export type CatchWithRelationsSearch = {
    searches: string[] | null;
    bait_lure_select: string | null;
    use_location: boolean;
    date_start_select: string | null;
    date_end_select: string | null;
    time_start_select: string | null;
    time_end_select: string | null;
    show_deleted: boolean;
    offset: number;
}

export const defaultCatchWithRelationsSearch: CatchWithRelationsSearch = {
    searches: null,
    bait_lure_select: null,
    use_location: false,
    date_start_select: null,
    date_end_select: null,
    time_start_select: null,
    time_end_select: null,
    show_deleted: false,
    offset: 0,
}
