import { getCatchById, getImageKeyForTaxon } from "@/lib/db";
import CatchClient from "./client";

export default async function CatchPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const catchData = await getCatchById(id);
    const taxonImageKey = catchData ? (await getImageKeyForTaxon(catchData.fishTaxon.taxon_id))?.[0]?.s3_key ?? null : null;

    return <CatchClient catchData={ catchData ? { ...catchData, taxonImageKey } : null } />;
}