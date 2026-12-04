import React, { useRef } from 'react';

import { CameraIcon } from '@heroicons/react/24/solid';
import { ArrowUpOnSquareIcon } from '@heroicons/react/24/outline';

interface ImageInputProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    source?: 'camera' | 'gallery';
    onFiles: (files: File[]) => void;
}

export default function ImageInput({
    source = 'gallery',
    className = '',
    onFiles,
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
                    onFiles(Array.from(event.target.files ?? []));
                    event.target.value = '';
                }}
                {...(source === 'gallery' ? { multiple: true } : { capture: 'environment' })}
            />
            <button
                type="button"
                aria-label={source === 'camera' ? 'Take photo' : 'Choose photos'}
                className={combinedClasses}
                {...props}
                onClick={() => fileInputRef.current?.click()}
            >
                <Icon className="h-full w-full" />
            </button>
        </>
    );
}
