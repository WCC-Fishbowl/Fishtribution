import { Catch } from "./Catch";
import { FishTaxon } from "./FishTaxon";
import { User } from "./User";

export type CatchWithRelations = {
    catchRecord: Pick<
      Catch,
      "catch_id" | "caught_at" | "length_cm" | "weight_kg" | "bait_or_lure" | "notes"
    >;
    user: Pick<User, "username" | "display_name">;
    fishTaxon: FishTaxon;
    previewKey: string | null;
    speciesPreviewKey?: string | null;
    imageKeys?: string[]; // Make optional so getCatchesWithRelations doesn't need it
  };

export type FeedType = "User" | "Local" | "Global";

export type CatchWithRelationsSearch = {
    searches: string[] | null;
    taxon_searches: string[] | null;
    user_searches: string[] | null;
    bait_lure_select: string | null;
    use_location: boolean;
    date_select: string | null;
    date_start?: string | null;
    taxon_id?: string | null;
    time_start_select: string | null;
    time_end_select: string | null;
    offset: number;
}

export const defaultCatchWithRelationsSearch: CatchWithRelationsSearch = {
    searches: null,
    taxon_searches: null,
    user_searches: null,
    bait_lure_select: null,
    use_location: false,
    date_select: null,
    time_start_select: null,
    time_end_select: null,
    offset: 0,
}
