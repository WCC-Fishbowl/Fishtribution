'use client';

import React, { useRef, useEffect, useState } from "react";
import DropdownSelect from "@/components/DropdownSelect";
import Button from "@/components/Button";
import TextInput from "@/components/TextInput";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { CatchWithRelationsSearch } from "@/types/CatchWithRelations";

type FilterPopoverProps = React.HTMLAttributes<HTMLDivElement> & {
    isOpen: boolean;
    onClose: () => void;
    filters: CatchWithRelationsSearch;
    setFilters: React.Dispatch<React.SetStateAction<CatchWithRelationsSearch>>;
    submit: (override?: CatchWithRelationsSearch) => Promise<void>;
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
    const baseClasses = 'absolute right-0 top-full z-50 mt-2 mr-2 w-72 max-w-[calc(100vw-2.5rem)] max-h-[80vh] overflow-y-auto bg-white border-1 border-slate-300 rounded-md p-3 drop-shadow-md';
    const labelClass = 'ml-1 font-title text-[11px] font-bold';
    const rangeBoxClass = 'grid grid-cols-2 gap-2 rounded-md border-1 border-slate-300 p-2';
const rangeInputClass = 'h-8 w-full min-w-0 rounded-sm border-1 border-slate-300 px-1 text-xs hover:bg-gray-100';
    const combinedClasses = `
        ${baseClasses}
        ${className}
    `.trim().replace(/\s+/g, ' ');

    const popoverRef = useRef<HTMLDivElement>(null);

    const [searchInput, setSearchInput] = useState("");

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

    return (
        <div
            ref={popoverRef}
            className={combinedClasses}
            {...props}
        >
            <div className="flex flex-col gap-3">
                {/* Row 1: Title and close */}
                <div className="relative flex items-center justify-center">
                    <h2 className="font-title text-lg font-bold">Filters</h2>
                    <button
                        type="button"
                        aria-label="Close"
                        className="absolute right-0"
                        onClick={onClose}
                    ><XMarkIcon className="size-6 text-red-600" /></button>
                </div>

                {/* Row 2: Search */}
                <div className="flex w-full flex-col gap-0.5">
                    <p className="ml-1 leading-tight">
                        <span className="font-title text-[11px] font-bold">Search Fish or User</span>{' '}
                        <span className="text-[10px] text-slate-500">(e.g. tuna,John)</span>
                    </p>
                    <TextInput
                        className="h-8 w-full"
                        placeholder="Search..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                </div>

                {/* Row 3: Bait / Lure */}
                <div className="flex w-full flex-col gap-0.5">
                    <p className={labelClass}>Bait or Lure</p>
                    <DropdownSelect
                        fullWidth
                        name="bait_lure"
                        value={filters.bait_lure_select ? filters.bait_lure_select : "exclude"}
                        onChange={(e) => setFilters((prev) => ({
                            ...prev,
                            bait_lure_select: e.target.value,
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

                {/* Row 4: Date range */}
                <div className={rangeBoxClass}>
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <p className={labelClass}>From:</p>
                        <input
                            type="date"
                            className={rangeInputClass}
                            value={filters.date_start_select ?? ""}
                            onChange={(e) => setFilters((prev) => ({
                                ...prev,
                                date_start_select: e.target.value || null,
                            }))}
                        />
                    </div>
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <p className={labelClass}>To:</p>
                        <input
                            type="date"
                            className={rangeInputClass}
                            value={filters.date_end_select ?? ""}
                            onChange={(e) => setFilters((prev) => ({
                                ...prev,
                                date_end_select: e.target.value || null,
                            }))}
                        />
                    </div>
                </div>

                {/* Row 5: Time range */}
                <div className={rangeBoxClass}>
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <p className={labelClass}>From:</p>
                        <input
                            type="time"
                            className={rangeInputClass}
                            value={filters.time_start_select ?? ""}
                            onChange={(e) => setFilters((prev) => ({
                                ...prev,
                                time_start_select: e.target.value || null,
                            }))}
                        />
                    </div>
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <p className={labelClass}>To:</p>
                        <input
                            type="time"
                            className={rangeInputClass}
                            value={filters.time_end_select ?? ""}
                            onChange={(e) => setFilters((prev) => ({
                                ...prev,
                                time_end_select: e.target.value || null,
                            }))}
                        />
                    </div>
                </div>

                {/* Row 6: Submit */}
                <div className="flex justify-center pt-1">
                    <Button
                        onClick={() => {
                            const searches = searchInput
                                .split(",")
                                .map((substring) => substring.toLowerCase().trim())
                                .filter((search) => search.length > 0);

                            const newFilters = {
                                ...filters,
                                searches: searches.length > 0 ? searches : null,
                            };
                            setFilters(newFilters);
                            submit(newFilters);
                        }}
                    >
                        Apply Filters
                    </Button>
                </div>
            </div>
        </div>
    );
}