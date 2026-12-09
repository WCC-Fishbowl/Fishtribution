import { authServer } from "@/lib/auth/guard";
import { getCatchById, getImageKeyForTaxon } from "@/lib/db";
import CatchClient from "./client";

export default async function CatchPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const session = await authServer();
    const catchData = await getCatchById(id, session);
    const taxonImageKey = catchData ? (await getImageKeyForTaxon(catchData.fishTaxon.taxon_id))?.[0]?.s3_key ?? null : null;

    return <CatchClient catchData={ catchData ? { ...catchData, taxonImageKey, isOwner: catchData.catchRecord.user_id === session?.user.id } : null } />;
}