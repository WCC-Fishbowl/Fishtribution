import LogCatchClient from './client';
import * as Units from '@/types/Units';
import { getUserSettings } from '@/lib/db'
import { authServer } from '@/lib/auth/guard';

export default async function LogCatchPage() {
    const session = await authServer(true);

    let unitPreferences: Units.UnitSettings = {len: 'cm', weight: 'kg'};
    if (session) {
        const res = await getUserSettings(session);
        const row = res[0];

        unitPreferences = {
            len: Units.isLengthUnit(row?.['preferred_length_unit']) ? row['preferred_length_unit'] : 'cm',
            weight: Units.isWeightUnit(row?.['preferred_weight_unit']) ? row['preferred_weight_unit'] : 'kg',
        }
    }
    return <LogCatchClient user_id={session!.user.id} preferredUnits={unitPreferences} />;
}
