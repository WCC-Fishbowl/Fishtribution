'use client'

import { useState, useRef, useEffect, ReactNode } from "react"

interface ConfirmPopoverPrompts {
    children: ReactNode;
    onConfirm: () => Promise<void> | void;
    title?: string;
    description?: string;
    confirmText?: string;
    cancelText?: string;
}

export default function ConfirmPopover({ 
    children, 
    onConfirm,
    title = "Are you sure?",
    description = "This action cannot be undone.",
    confirmText = "Yes",
    cancelText = "No"
}: ConfirmPopoverPrompts) {
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node))
                if (!isLoading) setIsOpen(false);
        }

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isLoading) setIsOpen(false);
        };


        if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, isLoading]);

    const handleConfirm = async () => {
        setIsLoading(true);
        try {
        await onConfirm();
            setIsOpen(false);
        } finally {
            setIsLoading(false);
        }
    };

    return (
    <div ref={containerRef} className="relative inline-block">
      {/* Trigger wrapper */}
      <div onClick={() => setIsOpen((prev) => !prev)}>{children}</div>

      {/* Popover Panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="false"
          className="absolute right-0 bottom-full z-50 mb-2 w-64 origin-bottom-right rounded-lg border border-zinc-200 bg-white p-3.5 shadow-lg dark:border-zinc-800 dark:bg-zinc-950"
        >
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {title}
          </p>
          {description && (
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {description}
            </p>
          )}

          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => setIsOpen(false)}
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {cancelText}
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={handleConfirm}
              className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isLoading ? 'Working...' : confirmText}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}