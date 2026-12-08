import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { getTaxonDetails } from '@/lib/db';

export default async function TaxonPage({ params }: PageProps<'/taxon/[id]'>) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const taxon = await getTaxonDetails(id.data);
  if (!taxon) notFound();
  return (
    <article className="mx-auto max-w-lg space-y-4 p-6">
      <Link href="/home" className="text-text-link">Back to catches</Link>
      <header>
        <h1 className="font-title text-2xl font-bold">{taxon.common_name}</h1>
        <p className="italic">{taxon.scientific_name}</p>
      </header>
      {taxon.preview_key && <Image unoptimized src={`/api/files/taxon_previews/${encodeURIComponent(taxon.preview_key)}`}
        alt={taxon.common_name} width={270} height={206} className="h-auto w-full rounded" />}
      {taxon.description && <p className="whitespace-pre-wrap">{taxon.description}</p>}
    </article>
  );
}
