'use client';

import React, { useRef, useEffect, useState } from "react";
import DropdownSelect from "@/components/DropdownSelect";
import Button from "@/components/Button";
import TextInput from "@/components/TextInput";
import { parseCatchSearch } from "@/lib/catch-search";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { FishSpecies } from "@/lib/types/fishSpecies";
import { CatchWithRelationsSearch } from "@/types/CatchWithRelations";

type FilterPopoverProps = React.HTMLAttributes<HTMLDivElement> & {
    isOpen: boolean;
    onClose: () => void;
    filters: CatchWithRelationsSearch;
    setFilters: React.Dispatch<React.SetStateAction<CatchWithRelationsSearch>>;
    submit: (filters: CatchWithRelationsSearch) => Promise<void>;
};

export default function FilterPopover({
    isOpen,
    onClose,
    filters,
    setFilters,
    submit,
    className = '',
    ...props
}: FilterPopoverProps) {
    const baseClasses = 'absolute right-0 top-full w-[min(18rem,calc(100vw-3rem))] z-50 mt-2 mr-2 bg-white text-slate-900 border border-slate-500 rounded-md p-2 drop-shadow-md';
    const combinedClasses = `
        ${baseClasses}
        ${className}
    `.trim().replace(/\s+/g, ' ');

    const popoverRef = useRef<HTMLDivElement>(null);

    const [species, setSpecies] = useState<FishSpecies[]>([]);

    useEffect(() => {
        if (!isOpen) return;
        const controller = new AbortController();
        fetch("/api/fishSpecies", { signal: controller.signal })
            .then(async response => response.ok ? (await response.json()).species : [])
            .then(items => { if (Array.isArray(items)) setSpecies(items); })
            .catch(() => {});
        return () => controller.abort();
    }, [isOpen]);

    const [searchInput, setSearchInput] = useState("");

    useEffect(() => {
        if (!isOpen) return;

        function handleClickOutside(event: MouseEvent) {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node) &&
                !(event.target instanceof Element && event.target.closest("[data-filter-toggle]")))
                onClose();
        }

        document.addEventListener("click", handleClickOutside);

        return () => {
            document.removeEventListener("click", handleClickOutside);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            ref={popoverRef}
            className={combinedClasses}
            {...props}
        >
            <div className="flex flex-col gap-2">
                {/* Row 1: Title and close */}
                <div className="relative flex items-center justify-center">
                    <h2 className="text-lg font-title font-bold">Filters</h2>
                    <button
                        type="button"
                        aria-label="Close filters"
                        className="absolute right-0"
                        onClick={onClose}
                    ><XMarkIcon className="size-6 text-red-600" /></button>
                </div>

                {/* Row 2: Search */}
                <div className="flex flex-col w-full">
                    <p className="text-[8px] ml-1"><span className="text-[11px] font-bold font-title">Search</span> (tuna|user:john_s|taxon:Salmo)</p>
                    <TextInput
                        className="w-full h-8"
                        placeholder="Search..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                </div>

                {/* Row 3: Bait / Lure */}
                <div className="flex flex-col w-full">
                    <p className="text-[11px] font-bold font-title ml-1">Bait or Lure</p>
                    <DropdownSelect
                        fullWidth
                        name="bait_lure"
                        value={filters.bait_lure_select ? filters.bait_lure_select : "exclude"}
                        onChange={(e) => setFilters((prev) => ({
                            ...prev,
                            bait_lure_select: e.target.value === "exclude" ? null : e.target.value,
                        }))}
                        className="h-8 text-[11px]"
                    >
                        <option value="exclude">--</option>
                        <option value="unknown">None/Unknown</option>
                        <option value="fly">Fly</option>
                        <option value="hard-bait">Hard Bait/Crankbait</option>
                        <option value="jig">Jig</option>
                        <option value="soft-bait">Soft Bait</option>
                        <option value="spinner">Spinner</option>
                        <option value="spoon">Spoon</option>
                        <option value="worm">Worm/Leech</option>
                        <option value="fish">Fish</option>
                        <option value="insect">Insect/Larva</option>
                        <option value="eggs">Eggs/Spawn</option>
                        <option value="processed">Processed Bait</option>
                        <option value="other">Other</option>
                    </DropdownSelect>
                </div>

                <label className="text-xs font-semibold">
                    Species
                    <DropdownSelect fullWidth value={filters.taxon_id ?? ""}
                        onChange={event => setFilters(previous => ({ ...previous, taxon_id: event.target.value || null }))}>
                        <option value="">All species</option>
                        {species.map(item => <option key={item.id} value={item.id}>{item.common_name}</option>)}
                    </DropdownSelect>
                </label>
                <label className="text-xs font-semibold">
                    On or after
                    <input className="block w-full rounded border border-slate-500 p-1" type="date"
                        value={filters.date_start ?? ""}
                        max={filters.date_select ?? undefined}
                        onChange={event => setFilters(previous => ({ ...previous, date_start: event.target.value || null }))} />
                </label>
                {/* Row 4: Date */}
                <div className="flex flex-col w-full">
                    <p className="text-[11px] font-bold font-title ml-1">Before:</p>
                    <div className="w-full h-8 border-1 border-slate-500 hover:bg-gray-100 rounded-md items-center p-1">
                        <input
                            type="date"
                            aria-label="Before date"
                            min={filters.date_start ?? undefined}
                            className="w-full self-center appearance-none text-[11px]"
                            value={filters.date_select ?? ""}
                            onChange={(e) => setFilters((prev) => ({
                                ...prev,
                                date_select: e.target.value || null,
                            }))}
                        />
                    </div>
                </div>

                {/* Row 5: Time range */}
                <div className="flex w-full items-center gap-1 border-1 border-slate-500 rounded-md p-1">
                    <div className="flex flex-col w-full">
                        <p className="text-[11px] font-bold font-title ml-1">From:</p>
                        <input
                            type="time"
                            className="min-w-0 h-6 flex-1 text-xs border-slate-500 border-1 hover:bg-gray-100 rounded-sm"
                            value={filters.time_start_select ?? ""}
                            onChange={(e) => setFilters((prev) => ({
                                ...prev,
                                time_start_select: e.target.value || null,
                            }))}
                        />
                    </div>
                    <p className="text-md">:</p>
                    <div className="flex flex-col w-full">
                        <p className="text-[11px] font-bold font-title ml-1">To:</p>
                        <input
                            type="time"
                            className="min-w-0 h-6 flex-1 text-xs border-slate-500 border-1 hover:bg-gray-100 rounded-sm"
                            value={filters.time_end_select ?? ""}
                            onChange={(e) => setFilters((prev) => ({
                                ...prev,
                                time_end_select: e.target.value || null,
                            }))}
                        />
                    </div>
                </div>

                {/* Row 6: Submit */}
                <div className="flex justify-center">
                    <Button
                        onClick={() => {
                            const query = parseCatchSearch(searchInput, filters);
                            setFilters(query);
                            void submit(query);
                        }}
                    >Apply Filters</Button>
                </div>
            </div>
        </div>
    );
}
