import { getCatchById } from "@/lib/db";
import CatchClient from "./client";

export default async function CatchPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const catchData = await getCatchById(id);

    return <CatchClient catchData={catchData} />;
}