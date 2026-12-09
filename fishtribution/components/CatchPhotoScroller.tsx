'use client';

import RadioButton from './RadioButton';
import React from 'react';
import {
    TrashIcon,
} from '@heroicons/react/24/solid';
import Lightbox from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';

type CatchPhotoScrollerProps = {
    className: string,
    editPhotos?: { id: string, file: File }[],
    setEditPhotos?: React.Dispatch<React.SetStateAction<{ id: string, file: File }[]>>,
    viewPhotos?: string[],
    onView?: (photoKey: string) => void,
    lbOpen?: boolean,
    setLbOpen?: React.Dispatch<React.SetStateAction<boolean>>,
    openPhoto?: string | null,
    selectedPhoto?: string | null,
    setSelectedPhoto?: React.Dispatch<React.SetStateAction<string | null>>,
}

export default function CatchPhotoScroller({
    className,
    editPhotos,
    setEditPhotos,
    viewPhotos,
    selectedPhoto,
    setSelectedPhoto,
    onView,
    lbOpen,
    setLbOpen,
    openPhoto,
}: CatchPhotoScrollerProps) {
    const baseClasses = 'relative w-full overflow-hidden';
    const scrollerClasses = 'flex gap-3 overflow-x-auto px-3';

    const combinedBaseClasses = `
        ${baseClasses}
        ${className}
    `.trim().replace(/\s+/g, ' ');

    return (
        <>
            <div className={combinedBaseClasses}>
                <div className={scrollerClasses}>
                    {editPhotos ? editPhotos.length ? editPhotos.map((photo) => (
                        <div key={photo.id} className="relative w-40 shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={URL.createObjectURL(photo.file)}
                                alt={'Catch Photo'}
                                className="h-40 w-full rounded-lg object-cover"
                                onClick={() => setSelectedPhoto?.(photo.id)}
                            />
                            <div className="absolute left-2 top-2">
                                <RadioButton
                                    size="md"
                                    name="selectedPhoto"
                                    value={photo.id}
                                    checked={selectedPhoto === photo.id}
                                    onChange={() => setSelectedPhoto?.(photo.id)}
                                />
                            </div>
                            <div className="absolute right-2 top-2">
                                <button
                                    type="button"
                                    aria-label="Delete photo"
                                    className="h-6 w-6 text-red-600 hover:text-red-400"
                                    onClick={() => {
                                        const remainingPhotos = editPhotos?.filter((p) => p.id !== photo.id);

                                        setEditPhotos?.(remainingPhotos);

                                        if (selectedPhoto === photo.id) {
                                            setSelectedPhoto?.(remainingPhotos?.[0]?.id ?? null);
                                        }
                                    }}
                                >
                                    <TrashIcon className="h-full w-full" />
                                </button>
                            </div>
                        </div>
                    )) : <div className="relative w-40 shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={'upload_placeholder.png'}
                            alt={'Placeholder Image'}
                            className="h-40 w-full rounded-lg object-cover"
                        />
                    </div> : viewPhotos && viewPhotos.length ? viewPhotos.map((photoKey) => (
                        <div key={photoKey} className="relative w-40 shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={`/api/files/catch_photos/${encodeURIComponent(photoKey)}`}
                                alt={'Catch Photo'}
                                className="h-40 w-full rounded-lg object-cover"
                                onClick={() => {
                                    onView?.(photoKey);
                                    setLbOpen?.(true);
                                }}
                            />
                        </div>
                    )) : <div className="relative w-40 shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={'upload_placeholder.png'}
                            alt={'Placeholder Image'}
                            className="h-40 w-full rounded-lg object-cover"
                        />
                    </div>}
                </div>

                <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white to-transparent" />
                <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent" />
            </div>

            <Lightbox
                open={lbOpen ?? false}
                close={() => setLbOpen?.(false)}
                index={viewPhotos?.findIndex((photoKey) => photoKey === openPhoto) ?? 0}
                slides={viewPhotos?.map((photoKey) => ({
                    src: `/api/files/catch_photos/${encodeURIComponent(photoKey)}`,
                })) ?? []}
            />
        </>
    );
}