'use client';

import RadioButton from './RadioButton';
import Image from 'next/image';
import { TrashIcon } from '@heroicons/react/24/solid';

type Props = {
    className: string;
    photos: { id: string; url: string }[];
    selectedPhotoId: string | null;
    disabled: boolean;
    onSelect: (id: string) => void;
    onRemove: (id: string) => void;
};

export default function CatchPhotoScroller({ className, photos, selectedPhotoId, disabled, onSelect, onRemove }: Props) {
    const baseClasses = 'relative w-full overflow-hidden';
    const scrollerClasses = 'flex gap-3 overflow-x-auto px-3';

    const combinedBaseClasses = `
        ${baseClasses}
        ${className}
    `.trim().replace(/\s+/g, ' ');

    return (
        <div className={combinedBaseClasses}>
            <div className={scrollerClasses}>
                {photos.map((photo) => (
                    <div key={photo.id} className="relative w-40 shrink-0">
                        <Image
                            unoptimized
                            width={160}
                            height={160}
                            src={photo.url}
                            alt={'Catch Photo'}
                            className="h-40 w-full rounded-lg object-cover"
                        />
                        <div className="absolute left-2 top-2">
                            <RadioButton
                                size="md"
                                name="selectedPhoto"
                                value={photo.id}
                                checked={selectedPhotoId === photo.id}
                                disabled={disabled}
                                onChange={() => onSelect(photo.id)}
                            />
                        </div>
                        <div className="absolute right-2 top-2">
                            <button
                                type="button"
                                aria-label="Delete photo"
                                className="h-6 w-6 text-red-600 hover:text-red-400"
                                disabled={disabled}
                                onClick={() => onRemove(photo.id)}
                            >
                                <TrashIcon className="h-full w-full" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent" />
        </div>
    );
}
