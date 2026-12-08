import { getTaxonById, getImageKeyForTaxon } from "@/lib/db";
import TaxonClient from "./client";

export default async function TaxonPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const taxonData = await getTaxonById(id);
    const imageKey = taxonData ? (await getImageKeyForTaxon(taxonData.taxon_id))?.[0]?.s3_key ?? null : null;

    return <TaxonClient taxonData={ taxonData ? { ...taxonData, imageKey } : null } />;
}