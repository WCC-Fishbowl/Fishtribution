//!!!!! THIS IS A TEMPORARY FILE !!!!!
import { useRef, useEffect, useState } from "react";
import Button from "./Button";
import type { FishSpecies } from "@/lib/types/fishSpecies";

type TaxonIDPopoverProps = React.HTMLAttributes<HTMLDivElement> & {
    isOpen: boolean;
    onClose: () => void;
    species: FishSpecies[];
    setSelectedTaxon: (taxon: FishSpecies | null) => void;
};

export default function TaxonIDPopover({
    isOpen,
    onClose,
    species,
    setSelectedTaxon,
    className='',
    ...props
}: TaxonIDPopoverProps) {
    const baseClasses = 'fixed inset-x-3 inset-y-[max(1rem,env(safe-area-inset-bottom))] sm:inset-20 z-50 flex flex-col gap-2 items-center justify-evenly mt-2 mr-2 bg-white border-1 border-gray-400 rounded-md p-2 drop-shadow-md';
    const combinedClasses = `
        ${baseClasses}
        ${className}
    `.trim().replace(/\s+/g, ' ');

    const [query, setQuery] = useState('');
    const popoverRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;

        function handleClickOutside(event: MouseEvent) {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node))
                onClose();
        }

        document.addEventListener("click", handleClickOutside);

        return () => {
            document.removeEventListener("click", handleClickOutside);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const term = query.trim().toLowerCase();
    const matches = species.filter(taxon => `${taxon.common_name} ${taxon.scientific_name}`.toLowerCase().includes(term));

    return (
        <div
            ref={popoverRef}
            role="dialog"
            aria-label="Select species"
            className={combinedClasses}
            {...props}
        >
            <h1 className="font-title text-[30px] font-bold">
                Select Taxon
            </h1>
            <input type="search" aria-label="Search species" className="w-full rounded-md border border-slate-300 px-2 py-1"
                value={query} onChange={event => setQuery(event.target.value)}
                onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
            <div className="flex min-h-0 w-full flex-1 flex-col gap-2 overflow-y-auto">
                {matches.map((taxon) => (
                    <Button key={taxon.id} fullWidth type="button" onClick={() => {
                        setSelectedTaxon(taxon);
                        onClose();
                    }}>{taxon.common_name}</Button>
                ))}
                {matches.length === 0 && <p className="text-sm">{species.length ? "No matching species." : "Species are unavailable."}</p>}
            </div>
            <div
                className="w-full flex flex-row gap-2"
            >
                <Button
                    fullWidth
                    type="button"
                    onClick={() => {
                        onClose();
                    }}
                    variant='outline'
                    size='lg'
                >Cancel</Button>
                <Button
                    fullWidth
                    type="button"
                    onClick={() => {
                        setSelectedTaxon(null);
                        onClose();
                    }}
                    variant='gray'
                    size='lg'
                >Clear Selection</Button>
            </div>
        </div>
    );
}
