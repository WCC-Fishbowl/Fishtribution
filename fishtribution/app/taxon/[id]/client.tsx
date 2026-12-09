'use client';

import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeftIcon } from "@heroicons/react/24/solid";
import { FishTaxon } from "@/types/FishTaxon";
import { useState } from "react";
import Lightbox from "yet-another-react-lightbox";
import 'yet-another-react-lightbox/styles.css';

interface TaxonClientProps {
    taxonData: FishTaxon & { imageKey: string | null } | null;
}

export default function TaxonClient({ taxonData }: TaxonClientProps) {
    const router = useRouter();
    const [lbOpen, setLbOpen] = useState(false);

    return (
        <>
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
                        {taxonData ? "Taxon Details" : "Taxon Not Found"}
                    </h1>

                    <Link href="/profile" aria-label="Profile" className="h-9 w-9 rounded-full border border-red-300 p-0.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/betta.jpg" alt="" className="h-full w-full rounded-full object-cover" />
                    </Link>
                </header>

                <div className="my-4 border-b border-zinc-200" />

                {/* Body */}
                {taxonData ? (
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col items-center">
                            <p className="font-title text-xl font-bold">
                                {taxonData.common_name}
                            </p>
                            <p className="font-title text-sm italic">
                                {taxonData.scientific_name}
                            </p>

                            {/* eslint-disable @next/next/no-img-element */}
                            <img src={taxonData.imageKey ? `/api/files/taxon_photos/${encodeURIComponent(taxonData.imageKey)}` : "/betta.jpg"}
                                alt={taxonData.common_name}
                                className="my-4 h-48 w-48 rounded-md object-cover"
                                onClick={() => setLbOpen(true)}
                            />

                            <p className="font-title text-md text-zinc-500 text-center">
                                {`${taxonData.description ?? `${taxonData.scientific_name} is a species of fish.`}`}
                            </p>
                        </div>
                    </div>
                ) : (
                    <p>The taxon you are looking for does not exist.</p>
                )}
            </main>

            <Lightbox
                open={lbOpen}
                close={() => setLbOpen(false)}
                index={0}
                slides={[{
                    src: taxonData?.imageKey
                        ? `/api/files/taxon_photos/${encodeURIComponent(taxonData.imageKey)}`
                        : "/betta.jpg"
                }]}
            />
        </>
    );
}
