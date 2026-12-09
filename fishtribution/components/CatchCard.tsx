/* eslint-disable @next/next/no-img-element */
import { removeCatch } from '@/actions/catch';
import { CatchWithRelations } from '@/types/CatchWithRelations';
import { TrashIcon } from '@heroicons/react/24/solid';

interface CatchTileProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    catchRecord: CatchWithRelations & { taxonImageKey: string | null };
    showUser: boolean;
    imagePosition?: 'top' | 'bottom';
    isLoading?: boolean;
}

export function CatchTile({
    catchRecord,
    showUser = false,
    imagePosition = 'top',
    isLoading = false,
    className = '',
    children,
    ...props
}: CatchTileProps) {
    const baseClasses = 'flex w-full overflow-hidden rounded-md text-left shadow-[6px_7px_4px_0px_rgba(0,0,0,0.25)] transition-colors focus:outline-none focus:ring-2 focus:ring-brand-primary';

    const combinedClasses = `
        ${baseClasses}
        ${imagePosition === 'top' ? 'flex-col' : 'flex-col-reverse'}
        ${className}
    `.trim().replace(/\s+/g, ' ');

    console.log({
        taxon: catchRecord.fishTaxon.scientific_name,
        taxonImageKey: catchRecord.taxonImageKey,
        imageKeys: catchRecord.imageKeys,
    });

    return (
        <div className="relative w-full">
            <button
                type="button"
                className={combinedClasses}
                {...props}
            >
                <img
                    src={catchRecord.imageKeys.length
                        ? `/api/files/catch_photos/${encodeURIComponent(catchRecord.imageKeys[0])}`
                        : catchRecord.taxonImageKey
                            ? `/api/files/taxon_photos/${encodeURIComponent(catchRecord.taxonImageKey)}`
                            : "betta.jpg"
                    }
                    alt={catchRecord.fishTaxon.scientific_name}
                    className="h-22 w-full shrink-0 object-cover"
                />
                <div className="flex h-24 w-full flex-col bg-white p-2">
                    <h3 className="font-title text-lg font-bold leading-none text-slate-700">
                        {isLoading ? "Loading..." : catchRecord.fishTaxon.common_name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[8px] leading-3 font-bold text-slate-700">
                        {isLoading ? "Loading..." : catchRecord.fishTaxon.scientific_name}
                    </p>
                    <p className="mt-auto text-[6px] leading-3 text-slate-400 truncate">
                        {isLoading
                            ? "Loading..."
                            : `${catchRecord.catchRecord.caught_at.getMonth() + 1}/${catchRecord.catchRecord.caught_at.getDate()}/${catchRecord.catchRecord.caught_at.getFullYear()}${showUser
                                ? " ・ " + (catchRecord.user.display_name || catchRecord.user.username)
                                : ""
                            }`
                        }
                    </p>
                </div>
                {children}
            </button>

            {!showUser && (
                <button
                    type="button"
                    aria-label="Delete catch"
                    title="Delete catch"
                    onClick={async () => {
                        await removeCatch(catchRecord.catchRecord.catch_id);
                    }}
                    className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-red-600 shadow-md backdrop-blur-sm transition-all hover:scale-110 hover:bg-red-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                >
                    <TrashIcon className="h-4 w-4" />
                </button>
            )}
        </div>
    );
}