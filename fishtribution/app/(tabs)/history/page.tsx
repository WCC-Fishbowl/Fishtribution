import Link from 'next/link';
import { authServer } from '@/lib/auth/guard';
import { getCatchesWithRelations } from '@/lib/db';
import { defaultCatchWithRelationsSearch } from '@/types/CatchWithRelations';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default async function HistoryPage({ searchParams }: PageProps<'/history'>) {
  const session = await authServer(true);
  if (!session) return null;
  const { page } = await searchParams;
  const index = typeof page === 'string' && /^\d{1,4}$/.test(page) ? Number(page) : 0;
  const catches = await getCatchesWithRelations(session, null, { ...defaultCatchWithRelationsSearch, offset: index * 20 });
  return (
    <section className="mx-auto max-w-lg space-y-4 p-6">
       <header className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-zinc-200 pb-2">
      <Link
        href="/profile"
        aria-label="Back to profile"
        className="h-9 w-9 text-brand-primary hover:text-brand-primary-light"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-6" />
      </Link>
      <h1 className="col-start-2 font-title text-2xl font-bold">Catch Details</h1>
      </header>
      {catches.length === 0 && <p>No catches found.</p>}
      <ul className="flex items-center justify-between rounded-md bg-white px-6 py-3 shadow-[5px_5px_4px_0px_rgba(0,0,0,0.25)]">
        {catches.map(({ catchRecord, fishTaxon }) => (
          <li key={catchRecord.catch_id}>
            <Link className="flex justify-between gap-45 p-3 text-brand-primary" href={`/catch/${catchRecord.catch_id}`}>
              <span>{fishTaxon.common_name}</span>
              <time dateTime={catchRecord.caught_at.toISOString()}>{catchRecord.caught_at.toLocaleDateString('en-US', { timeZone: 'America/Detroit' })}</time>
            </Link>
          </li>
        ))}
      </ul>
      <nav aria-label="History pages" className="flex justify-between text-text-link">
        {index > 0 && <Link href={`/history?page=${index - 1}`}>Previous</Link>}
        {catches.length === 20 && <Link className="ml-auto" href={`/history?page=${index + 1}`}>Next</Link>}
      </nav>
    </section>
  );
}
