import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { authServer } from '@/lib/auth/guard';
import { getCatchDetails } from '@/lib/db';

export default async function CatchPage({ params }: PageProps<'/catch/[id]'>) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const session = await authServer();
  const record = await getCatchDetails(session, id.data);
  if (!record) notFound();

  const photos: string[] = record.photo_keys;
  const bucket = record.is_owner ? 'catch_photos' : 'catch_previews';
  const date = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Detroit',
  }).format(new Date(record.caught_at));

  return (
    <article className="mx-auto max-w-lg space-y-4 p-6">
      <Link href="/home" className="text-text-link">Back to catches</Link>
      <header>
        <h1 className="font-title text-2xl font-bold">{record.common_name}</h1>
        <Link className="text-sm italic text-text-link" href={`/taxon/${record.taxon_id}`}>{record.scientific_name}</Link>
      </header>
      <p>{date}</p>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        {record.length_cm !== null && <><dt>Length</dt><dd>{record.length_cm} cm</dd></>}
        {record.weight_kg !== null && <><dt>Weight</dt><dd>{record.weight_kg} kg</dd></>}
        {record.bait_or_lure && <><dt>Bait or lure</dt><dd>{record.bait_or_lure}</dd></>}
      </dl>
      {record.notes && <p className="whitespace-pre-wrap wrap-break-word">{record.notes}</p>}
      {photos.map((key, index) => (
        <Image key={`${key}-${index}`} unoptimized
          src={`/api/files/${bucket}/${encodeURIComponent(key)}`}
          width={640} height={480} alt={record.common_name} className="h-auto w-full rounded-md" />
      ))}
    </article>
  );
}
