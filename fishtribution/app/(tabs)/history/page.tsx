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
      <Link
        href="/profile"
        aria-label="Back to profile"
        className="h-9 w-9 text-brand-primary hover:text-brand-primary-light"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-6" />
      </Link>
      <h1 className="font-title text-2xl font-bold">Catch History</h1>
      {catches.length === 0 && <p>No catches found.</p>}
      <ul className="divide-y divide-slate-300 rounded border border-slate-300">
        {catches.map(({ catchRecord, fishTaxon }) => (
          <li key={catchRecord.catch_id}>
            <Link className="flex justify-between gap-4 p-3 text-text-link" href={`/catch/${catchRecord.catch_id}`}>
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
