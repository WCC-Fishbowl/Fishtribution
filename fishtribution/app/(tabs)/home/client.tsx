'use client'

import { useCallback, useEffect, useRef, useState } from 'react';
import { CatchTile } from '@/components/CatchCard';
import { useRouter } from 'next/navigation';
import { ArrowLeftIcon, MagnifyingGlassIcon, PlusIcon } from '@heroicons/react/24/outline';
import { CatchWithRelations, CatchWithRelationsSearch, defaultCatchWithRelationsSearch } from '@/types/CatchWithRelations';
import { searchCatches } from '@/actions/catch';
import { useLocationStore } from '@/stores/LocationStore';
import FilterPopover from '@/components/FilterPopover';
import { Point } from 'geojson';
import Button from '@/components/Button';

export type FeedType = "User" | "Local" | "Global";

const feeds: FeedType[] = ['Global', 'Local', 'User'];
const PAGE_SIZE = 20;

type HomeClientProps = {
  catchesParam: (CatchWithRelations & { taxonImageKey: string | null })[] | null;
  initialFeed: FeedType;
  isSignedIn: boolean;
};

export default function HomeClient({ catchesParam, initialFeed, isSignedIn }: HomeClientProps) {
  const [selectedFeed, setSelectedFeed] = useState(initialFeed);
  const [catches, setCatches] = useState(catchesParam);
  const [isLoading, setIsLoading] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [hasMore, setHasMore] = useState(catchesParam?.length === PAGE_SIZE);
  const [filters, setFilters] = useState(defaultCatchWithRelationsSearch);
  const [applied, setApplied] = useState(defaultCatchWithRelationsSearch);
  const [error, setError] = useState('');
  const request = useRef(0);
  const loading = useRef(false);
  const localPoint = useRef<Point | null>(null);
  const router = useRouter();
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const load = useCallback(async (feed: FeedType, next: CatchWithRelationsSearch) => {
    const requestId = ++request.current;
    loading.current = true;
    setIsLoading(true);
    setError('');
    if (next.offset === 0) {
      setCatches(null);
      setHasMore(false);
    }

    try {
      if (feed === 'User' && !isSignedIn) return;
      const location = feed === 'Local'
        ? localPoint.current ?? await useLocationStore.getState().getLocation().catch(() => null)
        : null;
      if (requestId !== request.current) return;
      if (feed === 'Local' && !location) return;
      if (location) localPoint.current = location;
      const results = await searchCatches(feed, location, {
        ...next,
        time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      if (requestId !== request.current) return;
      setHasMore(results?.length === PAGE_SIZE);
      setCatches(previous => results && next.offset > 0 && previous ? [...previous, ...results] : results);
    } catch {
      if (requestId === request.current) {
        setError('Could not load catches. Try again.');
        setHasMore(false);
      }
    } finally {
      if (requestId === request.current) {
        loading.current = false;
        setIsLoading(false);
      }
    }
  }, [isSignedIn]);

  useEffect(() => {
    const target = bottom.current;
    if (!target || !hasMore || !catches?.length) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !loading.current) {
        void load(selectedFeed, { ...applied, offset: catches.length });
      }
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [applied, catches, hasMore, load, selectedFeed]);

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
              submit={async next => {
                setApplied(next);
                setFilterMenuOpen(false);
                await load(selectedFeed, next);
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
              void load(feed, applied);
            }}
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold ${
              selectedFeed === feed ? 'bg-white text-neutral-800' : 'text-zinc-500'
            }`}
          >{feed}</button>
        ))}
      </div>

      {/* Fish list */}
      <div className="mt-6">
        {error && <p role="alert">{error}</p>}
        {isLoading && catches === null ? (
          <p className="text-center">Loading...</p>
        ) : error && catches === null ? null : catches === null ? (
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
                onClick={() => router.push(`/catch/${catchRecord.catchRecord.catch_id}`)}
              />
            ))}
          </div>
        )}
      </div>
      <div ref={bottom} />
    </div>
  )
}

