import React, { useRef } from 'react';

import { CameraIcon } from '@heroicons/react/24/solid';
import { ArrowUpOnSquareIcon } from '@heroicons/react/24/outline';

interface ImageInputProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    source?: 'camera' | 'gallery';
    setPhotos: React.Dispatch<React.SetStateAction<{ id: string, file: File }[]>>;
    selectedPhoto: string | null;
    setSelectedPhoto: React.Dispatch<React.SetStateAction<string | null>>;
}

export default function ImageInput({
    source = 'gallery',
    setPhotos,
    selectedPhoto,
    setSelectedPhoto,
    className = '',
    ...props
}: ImageInputProps) {
  
    const baseClasses = 'relative inline-flex items-center h-9 w-9 text-brand-primary hover:text-brand-primary-light';

    const combinedClasses = `
        ${baseClasses}
        ${className}
    `.trim().replace(/\s+/g, ' ');

    const Icon = source === 'camera' ? CameraIcon : ArrowUpOnSquareIcon;

    const fileInputRef = useRef<HTMLInputElement>(null);

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                    const idPhotos = Array.from(event.target.files ?? []).map((file) => ({
                        id: crypto.randomUUID(),
                        file,
                    }));

                    setPhotos((previous) => [...previous, ...idPhotos]);

                    if (!selectedPhoto)
                        setSelectedPhoto(idPhotos[0].id);

                    event.target.value = '';
                }}
                {...(source === 'gallery' ? { multiple: true } : { capture: 'environment' })}
            />
            <button
                type="button"
                className={combinedClasses}
                {...props}
                onClick={() => fileInputRef.current?.click()}
            >
                <Icon className="h-full w-full" />
            </button>
        </>
    );
}
