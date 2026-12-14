import { getCatchById, getImageKeyForTaxon } from "@/lib/db";
import { authServer } from '@/lib/auth/guard';
import { getUserSettings } from '@/lib/db'
import * as Units from  "@/types/Units";
import CatchClient from "./client";

export default async function CatchPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const catchData = await getCatchById(id);
    const taxonImageKey = catchData ? (await getImageKeyForTaxon(catchData.fishTaxon.taxon_id))?.[0]?.s3_key ?? null : null;

    const session = await authServer();
    let unitPreferences: Units.UnitSettings = {len: 'cm', weight: 'kg'};
    if (session) {
        const res = await getUserSettings(session);
        const row = res[0];
        console.warn(row);
        unitPreferences = {
            len: Units.isLengthUnit(row?.['preferred_length_unit']) ? row['preferred_length_unit'] : 'cm',
            weight: Units.isWeightUnit(row?.['preferred_weight_unit']) ? row['preferred_weight_unit'] : 'kg',
        }
    }

    console.log(unitPreferences);

    return <CatchClient catchData={ catchData ? { ...catchData, taxonImageKey } : null } preferredUnits={unitPreferences} />;
}