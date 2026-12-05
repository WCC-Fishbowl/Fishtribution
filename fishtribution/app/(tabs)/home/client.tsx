'use client'

import { useCallback, useEffect, useRef, useState } from 'react';
import { CatchTile } from '@/components/CatchCard';
import { useRouter } from 'next/navigation';
import type { Point } from 'geojson';
import Link from 'next/link';
import { MagnifyingGlassIcon, PlusIcon } from '@heroicons/react/24/outline';
import { CatchWithRelations, CatchWithRelationsSearch, defaultCatchWithRelationsSearch } from '@/types/CatchWithRelations';
import { searchCatches } from '@/actions/catch';
import { runOnFirstLoginCheck } from '@/actions/account';
import { useLocationStore } from '@/stores/LocationStore';
import FilterPopover from '@/components/FilterPopover';
import Button from '@/components/Button';

import type { FeedType } from "@/types/CatchWithRelations";
import MapSelectPopover from "@/components/MapSelectPopover";

const feeds: FeedType[] = ['User', 'Local', 'Global'];
const pageSize = 20;

type HomeClientProps = {
  initialFeed: FeedType;
  catchesParam: CatchWithRelations[];
  signedIn: boolean;
  needsProvisioning: boolean;
};

export default function HomeClient({ catchesParam, initialFeed, signedIn, needsProvisioning }: HomeClientProps) {
  const [selectedFeed, setSelectedFeed] = useState<FeedType>(initialFeed);
  const [catches, setCatches] = useState(catchesParam);
  const [isLoading, setIsLoading] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [hasMore, setHasMore] = useState(catchesParam.length === pageSize);
  const [filters, setFilters] = useState(defaultCatchWithRelationsSearch);
  const [error, setError] = useState('');
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [manualLocation, setManualLocation] = useState<Point | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const searchId = useRef(0);
  const loadingMore = useRef(false);
  const failedSearch = useRef<{ feed: FeedType; query: CatchWithRelationsSearch; append: boolean } | null>(null);
  const appliedSearch = useRef({ feed: selectedFeed, filters, location: null as Point | null });
  const nextOffset = useRef(pageSize);

  const fetchCatches = useCallback(async (feed: FeedType, query: CatchWithRelationsSearch, append = false, chosenLocation?: Point) => {
    if (append && loadingMore.current) return;
    loadingMore.current = append;
    const request = ++searchId.current;
    setIsLoading(true);
    setError('');
    failedSearch.current = null;
    if (!append) {
      setHasMore(false);
      setSelectedFeed(feed);
      setCatches([]);
    }
    try {
      const store = useLocationStore.getState();
      const location = feed !== 'Local' ? null : append ? appliedSearch.current.location :
        chosenLocation ?? manualLocation ?? store.location ?? await store.getLocation().catch(() => null);
      if (request !== searchId.current) return;
      if (feed === 'Local' && !location) {
        failedSearch.current = { feed, query, append };
        setError('Allow location access or select an area to view nearby catches.');
        return;
      }
      const results = await searchCatches(feed, location, query);
      if (request !== searchId.current) return;
      appliedSearch.current = { feed, filters: query, location };
      nextOffset.current = query.offset + pageSize;
      setCatches(previous => {
        if (!append) return results;
        const existing = new Set(previous.map(row => row.catchRecord.catch_id));
        return [...previous, ...results.filter(row => !existing.has(row.catchRecord.catch_id))];
      });
      setHasMore(results.length === pageSize);
    } catch {
      if (request !== searchId.current) return;
      failedSearch.current = { feed, query, append };
      setError('Could not load catches. Try again.');
      setHasMore(false);
    } finally {
      if (request === searchId.current) {
        loadingMore.current = false;
        setIsLoading(false);
      }
    }
  }, [manualLocation]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!needsProvisioning) return;
    void runOnFirstLoginCheck().catch(() => console.error('Account initialization failed.'));
  }, [needsProvisioning]);

  const loadMore = useCallback(() => {
    const { feed, filters } = appliedSearch.current;
    void fetchCatches(feed, { ...filters, offset: nextOffset.current }, true);
  }, [fetchCatches]);

  useEffect(() => {
    const target = bottom.current;
    if (!target || !hasMore || isLoading || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      loadMore();
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [loadMore, hasMore, isLoading]);

  return (
    <div className="flex flex-col p-6 pb-6 font-sans">
      {/* Header */}
      <header className="grid grid-cols-[1fr_auto_1fr] items-center">
        <h1 className="col-start-2 justify-self-center font-title text-2xl font-bold">
          {selectedFeed === 'User' ? 'Home' : 'Explore'}
        </h1>

        <div className="flex items-center justify-self-end gap-2">
          <button
            type="button"
            aria-label="Search/Filter"
            data-filter-toggle
            aria-expanded={filterMenuOpen}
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
              submit={async (query) => {
                setFilterMenuOpen(false);
                await fetchCatches(selectedFeed, query);
              }}
            />
          </span>
        </div>
      </header>
      <div className="my-4 border-b border-slate-400" />

      {/* Segmented control */}
      <div className="flex items-center rounded-2xl border border-slate-400 bg-slate-50 p-1">
        {feeds.map((feed) => (
          <button
            key={feed}
            aria-pressed={selectedFeed === feed}
            onClick={() => void fetchCatches(feed, { ...appliedSearch.current.filters, offset: 0 })}
            className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold ${
              selectedFeed === feed ? 'bg-white text-neutral-900 ring-1 ring-inset ring-slate-400' : 'text-zinc-500'
            }`}
          >{feed}</button>
        ))}
      </div>

      {selectedFeed === 'Local' && (
        <>
          <Button className="mt-3 self-start" variant="outline" onClick={() => setPickerOpen(true)}>Choose local area</Button>
          {pickerOpen && <MapSelectPopover isOpen
            onClose={() => setPickerOpen(false)} selectedLocation={manualLocation}
            setSelectedLocation={location => {
              setManualLocation(location);
              if (location) void fetchCatches('Local', { ...filters, offset: 0 }, false, location);
            }} />}
        </>
      )}
      {/* Fish list */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6">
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
      {error && <div className="mt-4 text-center text-sm">
        <p role="alert">{error}</p>
        <Button className="mt-2" onClick={() => {
          const failed = failedSearch.current;
          if (failed) void fetchCatches(failed.feed, failed.query, failed.append);
        }}>Retry</Button>
      </div>}
      {isLoading && <p role="status" className="mt-4 text-sm">Loading catches…</p>}
      {!error && !isLoading && catches.length === 0 && (
        selectedFeed === 'User' && !signedIn
          ? <Link href="/auth/sign-in" className="mt-4 text-text-link">Sign in to view your catches</Link>
          : <p className="mt-4 text-sm">No catches found.</p>
      )}
      {hasMore && !isLoading && <Button className="mt-4 self-center" onClick={loadMore}>Load more</Button>}
      <div ref={bottom} />
    </div>
  )
}
