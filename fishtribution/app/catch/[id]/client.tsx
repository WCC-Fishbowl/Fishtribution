'use client';

import CatchPhotoScroller from "@/components/CatchPhotoScroller";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeftIcon } from "@heroicons/react/24/solid";
import { CatchWithRelations } from "@/types/CatchWithRelations";
import { useState } from "react";

interface CatchClientProps {
    catchData: CatchWithRelations & { taxonImageKey: string | null } | null;
}

export default function CatchClient({ catchData }: CatchClientProps) {
    const router = useRouter();
    const [lbOpen, setLbOpen] = useState(false);
    const [openPhoto, setOpenPhoto] = useState<string | null>(null);

    return (
        <main className="flex min-h-screen flex-col px-6 pb-8 pt-6 font-sans">
            {/* Header */}
            <header className="flex items-center justify-between">
                <button
                    type="button"
                    aria-label="Back"
                    className="h-9 w-9 text-brand-primary hover:text-brand-primary-light"
                    onClick={() => router.back()}
                >
                    <ArrowLeftIcon className="h-full w-full" />
                </button>

                <h1 className="font-title text-2xl font-bold">
                    {catchData ? "Catch Details" : "Catch Not Found"}
                </h1>

                <Link href="/profile" aria-label="Profile" className="h-9 w-9 rounded-full border border-red-300 p-0.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/betta.jpg" alt="" className="h-full w-full rounded-full object-cover" />
                </Link>
            </header>

            <div className="my-4 border-b border-zinc-200" />

            {/* Body */}
            {catchData ? (
                <div className="flex flex-col gap-4">
                    <div className="flex flex-col items-center">
                        <CatchPhotoScroller
                            className="my-4 justify-center"
                            viewPhotos={catchData.imageKeys}
                            onView={(imageKey) => setOpenPhoto?.(imageKey)}
                            openPhoto={openPhoto}
                            lbOpen={lbOpen}
                            setLbOpen={setLbOpen}
                        />
                        <p className="font-title text-sm text-zinc-500">
                            {`Caught by: ${catchData.user.username} ・ ${catchData.catchRecord.caught_at.toLocaleDateString()}`}
                        </p>
                        
                        <div
                            className="flex flex-col items-center rounded-md border-2 border-zinc-200 bg-zinc-100 w-full"
                            onClick={() => router.push(`/taxon/${catchData.fishTaxon.taxon_id}`)}
                        >
                            <p className="font-title text-xl font-bold">
                                {catchData.fishTaxon.common_name}
                            </p>
                            <p className="font-title text-sm italic">
                                {catchData.fishTaxon.scientific_name}
                            </p>

                            {/* eslint-disable @next/next/no-img-element */}
                            <img
                                src={catchData.taxonImageKey
                                    ? `/api/files/taxon_photos/${encodeURIComponent(catchData.taxonImageKey)}`
                                    : "/betta.jpg"
                                }
                                alt={catchData.fishTaxon.common_name}
                                className="my-4 h-48 w-48 rounded-md object-cover"
                            />

                            <p className="font-title text-md text-zinc-500 text-center">
                                {`${catchData.fishTaxon.description
                                    ? `${catchData.fishTaxon.description.substring(0, 150)}...`
                                    : `${catchData.fishTaxon.scientific_name} is a species of fish.`
                                }`}
                            </p>
                        </div>
                    </div>

                    <div>
                        <p className="font-title font-bold text-md">
                            Bait/Lure
                        </p>
                        <p className="font-title text-md text-zinc-700">
                            {catchData.catchRecord.bait_or_lure ?? "N/A"}
                        </p>
                    </div>

                    <div>
                        <p className="font-title font-bold text-md">
                            Length
                        </p>
                        <p className="font-title text-md text-zinc-700">
                            {catchData.catchRecord.length_cm ? `${catchData.catchRecord.length_cm} cm` : "N/A"}
                        </p>
                    </div>

                    <div>
                        <p className="font-title font-bold text-md">
                            Weight
                        </p>
                        <p className="font-title text-md text-zinc-700">
                            {catchData.catchRecord.weight_kg ? `${catchData.catchRecord.weight_kg} kg` : "N/A"}
                        </p>
                    </div>

                    <div>
                        <p className="font-title font-bold text-md">
                            Notes
                        </p>
                        <p className="font-title text-md text-zinc-700">
                            {catchData.catchRecord.notes ?? "N/A"}
                        </p>
                    </div>
                </div>
            ) : (
                <p>The catch you are looking for does not exist.</p>
            )}
        </main>
    );
}
