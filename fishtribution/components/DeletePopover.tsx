import { useEffect, useRef } from 'react';
import Button from './Button';

export type DeletePopoverProps = {
    isOpen: boolean;
    onClose: () => void;
    onDelete: () => void;
};

export default function DeletePopover({
    isOpen,
    onClose,
    onDelete,
}: DeletePopoverProps) {
    const baseClasses = 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-40 w-50 z-50 flex flex-col gap-2 items-center justify-evenly bg-white border border-gray-400 rounded-md p-2 drop-shadow-md';
    const combinedClasses = `
        ${baseClasses}
    `.trim().replace(/\s+/g, ' ');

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

    return (
        <div 
            ref={popoverRef}
            className={combinedClasses}
        >
            <p className="font-title font-bold">
                Delete this catch?
            </p>

            <p className="mb-4 text-xs text-zinc-500">
                This action cannot be undone.
            </p>

            <div className="flex justify-end gap-2">
                <Button
                    onClick={onClose}
                    type="button"
                    variant="outline"
                >
                    Cancel
                </Button>

                <Button
                    onClick={() => {
                        onDelete();
                        onClose();
                    }}
                    type="button"
                >
                    Delete
                </Button>
            </div>
        </div>
    )
}
