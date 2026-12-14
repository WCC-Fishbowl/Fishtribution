'use client'

import { useCallback, useEffect, useRef, useState } from 'react';
import { CatchTile } from '@/components/CatchCard';
import { useRouter } from 'next/navigation';
import { ArrowLeftIcon, MagnifyingGlassIcon, PlusIcon } from '@heroicons/react/24/outline';
import { CatchWithRelations, CatchWithRelationsSearch, defaultCatchWithRelationsSearch } from '@/types/CatchWithRelations';
import { removeCatch, searchCatches } from '@/actions/catch';
import { useLocationStore } from '@/stores/LocationStore';
import FilterPopover from '@/components/FilterPopover';
import { Point } from 'geojson';
import Button from '@/components/Button';
import DeletePopover from '@/components/DeletePopover';

export type FeedType = "User" | "Local" | "Global";

export function useSearchCatches() {
  const [filters, setFilters] =
    useState<CatchWithRelationsSearch>(defaultCatchWithRelationsSearch);

  const search = useCallback(
    async (
      feed: FeedType,
      user_loc: Point | null,
      isAuthenticated: boolean,
      override?: CatchWithRelationsSearch
    ) => {
      if ((feed === "User" && !isAuthenticated) || (feed === "Local" && !user_loc)) return null;
      return searchCatches(feed, user_loc, override ?? filters);
    },
    [filters]
  );

  return { filters, setFilters, search };
}

const feeds: FeedType[] = ['Global', 'Local', 'User'];

type HomeClientProps = {
    catchesParam: (CatchWithRelations & { taxonImageKey: string | null })[] | null;
    fallbackLocation: Point
};

export default function HomeClient({ catchesParam, fallbackLocation }: HomeClientProps) {
  const [selectedFeed, setSelectedFeed] = useState<"User" | "Local" | "Global">('Global')
  const [catches, setCatches] = useState(catchesParam);
  const [isLoading, setIsLoading] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [userLoc, setUserLoc] = useState<Point | null>(null);
  const { filters, setFilters, search } = useSearchCatches();
  const [showDelete, setShowDelete] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const deleteRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const bottom = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);
  const pending = useRef(false);
  const offset = useRef(0);
  const applied = useRef<CatchWithRelationsSearch>(defaultCatchWithRelationsSearch);

  const load = useCallback(
    async (feed: FeedType, f: CatchWithRelationsSearch, append: boolean) => {
      if (append && pending.current) return;
      const id = ++requestId.current;
      pending.current = true;
      const nextOffset = append ? offset.current + 20 : 0;
      if (!append) setIsLoading(true);
      try {
        const results = await search(feed, userLoc, !!catchesParam, { ...f, offset: nextOffset });
        if (id !== requestId.current) return;
        offset.current = nextOffset;
        setHasMore(results !== null && results.length === 20);
        setCatches((prev) =>
          append ? (results ? [...(prev ?? []), ...results] : prev) : results
        );
      } finally {
        if (id === requestId.current) {
          pending.current = false;
          setIsLoading(false);
        }
      }
    },
    [search, userLoc, catchesParam]
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      try {
        const location = await useLocationStore.getState().getLocation();
        setUserLoc(location ?? fallbackLocation);
      } catch {
        setUserLoc(fallbackLocation);
      } finally {
        setIsLoading(false);
      }

      console.log(userLoc)
    })();
  }, [setUserLoc, fallbackLocation, userLoc]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore && !isLoading && catches !== null && catches.length > 0) {
        load(selectedFeed, applied.current, true);
      }
    });
    if (bottom.current) observer.observe(bottom.current);
    return () => observer.disconnect();
  }, [hasMore, isLoading, catches, selectedFeed, load]);

  return (
    <div className="flex flex-col p-6 pb-24 font-sans">
      {/* Header */}
      <header className="grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex justify-self-start">
          <button
            type="button"
            aria-label="Back"
            className="h-9 w-9 text-brand-primary hover:text-brand-primary-light"
            onClick={() => router.back()}
          ><ArrowLeftIcon className="h-full w-full" /></button>
        </div>

        <h1 className="justify-self-center font-title text-2xl font-bold">
          {selectedFeed === 'User' ? 'Home' : 'Explore'}
        </h1>

        <div className="flex items-center justify-self-end gap-2">
          <button
            type="button"
            aria-label="Search/Filter"
            className="h-9 w-9 text-brand-primary hover:text-brand-primary-light"
            onClick={() => setFilterMenuOpen((open) => !open)}
          ><MagnifyingGlassIcon className="h-full w-full" /></button>

          <span className="relative">
            <button
              type="button"
              aria-label="Add catch"
              className="h-9 w-9 text-brand-primary hover:text-brand-primary-light"
              onClick={() => router.push('/log-catch')}
            ><PlusIcon className="h-full w-full" /></button>

            <FilterPopover
              isOpen={filterMenuOpen}
              onClose={() => setFilterMenuOpen(false)}
              filters={filters}
              setFilters={setFilters}
              submit={async (f?: CatchWithRelationsSearch) => {
                applied.current = f ?? filters;
                await load(selectedFeed, applied.current, false);
              }}
            />
          </span>
        </div>
      </header>
      <div className="my-4 border-b border-zinc-200" />

      {/* Segmented control */}
      <div className="flex items-center rounded-2xl bg-slate-50 p-1">
        {feeds.map((feed) => (
          <button
            key={feed}
            onClick={() => {
              setSelectedFeed(feed);
              load(feed, applied.current, false);
            }}
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold ${
              selectedFeed === feed ? 'bg-white text-neutral-800' : 'text-zinc-500'
            }`}
          >{feed}</button>
        ))}
      </div>

      {/* Fish list */}
      <div className="mt-6">
        {isLoading ? (
          <p className="text-center">Loading...</p>
        ) : catches === null ? (
          selectedFeed === 'User' ? (
            <div className="text-center">
              <Button
                onClick={() => router.push('/auth/sign-in')}
              >
                Sign In
              </Button>
            </div>
          ) : (
            <p className="text-center">Enable Location Services</p>
          )
        ) : catches.length === 0 ? (
          <p className="text-center">Search returned no catches.</p>
        ) : (
          <div className="grid grid-cols-2 gap-6">
            {catches.map((catchRecord) => (
              <CatchTile
                key={catchRecord.catchRecord.catch_id}
                catchRecord={catchRecord}
                showUser={selectedFeed !== 'User'}
                imagePosition="top"
                onDelete={() => {
                  setDeleteId(catchRecord.catchRecord.catch_id);
                  setShowDelete(true);
                }}
                onClick={() => router.push(`/catch/${catchRecord.catchRecord.catch_id}`)}
              />
            ))}
          </div>
        )}
      </div>
      <div ref={bottom} />
      {showDelete && (
        <DeletePopover
          isOpen={showDelete}
          onClose={() => setShowDelete(false)}
          onDelete={async () => {
            if (deleteId)
              await removeCatch(deleteId);
            setIsLoading(true);
            try {
              setSelectedFeed("User");
              setFilters(prev => ({ ...prev, offset: 0 }));
              const results = await search("User", userLoc, !!catchesParam);
              setCatches(results);
            } finally {
              setIsLoading(false);
            }
          }}
        />
      )}
    </div>
  )
}
