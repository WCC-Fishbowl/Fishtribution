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
    const baseClasses = 'absolute right-0 top-full w-53 z-50 mt-2 mr-2 bg-white border-1 border-slate-300 rounded-md p-2 drop-shadow-md';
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
            <div className="flex flex-col gap-2">
                {/* Row 1: Title and close */}
                <div className="relative flex items-center justify-center">
                    <h2 className="text-lg font-title font-bold">Filters</h2>
                    <button
                        className="absolute right-0"
                        onClick={onClose}
                    ><XMarkIcon className="size-6 text-red-600" /></button>
                </div>
                
                {/* Row 2: Search */}
                <div className="flex flex-col w-full">
                    <p className="text-[8px] ml-1"><span className="text-[11px] font-bold font-title">Search Fish or User</span> (e.g. tuna,John)</p>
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
                <div className="flex w-full items-center gap-1 border-1 border-slate-300 rounded-md p-1">
                    <div className="flex flex-col w-full">
                        <p className="text-[11px] font-bold font-title ml-1">From:</p>
                        <input
                            type="date"
                            className="min-w-0 h-6 flex-1 text-xs border-slate-300 border-1 hover:bg-gray-100 rounded-sm"
                            value={filters.date_start_select ?? ""}
                            onChange={(e) => setFilters((prev) => ({
                                ...prev,
                                date_start_select: e.target.value || null,
                            }))}
                        />
                    </div>
                    <p className="text-md">:</p>
                    <div className="flex flex-col w-full">
                        <p className="text-[11px] font-bold font-title ml-1">To:</p>
                        <input
                            type="date"
                            className="min-w-0 h-6 flex-1 text-xs border-slate-300 border-1 hover:bg-gray-100 rounded-sm"
                            value={filters.date_end_select ?? ""}
                            onChange={(e) => setFilters((prev) => ({
                                ...prev,
                                date_end_select: e.target.value || null,
                            }))}
                        />
                    </div>
                </div>

                {/* Row 5: Time range */}
                <div className="flex w-full items-center gap-1 border-1 border-slate-300 rounded-md p-1">
                    <div className="flex flex-col w-full">
                        <p className="text-[11px] font-bold font-title ml-1">From:</p>
                        <input
                            type="time"
                            className="min-w-0 h-6 flex-1 text-xs border-slate-300 border-1 hover:bg-gray-100 rounded-sm"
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
                            className="min-w-0 h-6 flex-1 text-xs border-slate-300 border-1 hover:bg-gray-100 rounded-sm"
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