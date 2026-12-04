import Image from 'next/image';
import Link from 'next/link';
import { Cog8ToothIcon } from '@heroicons/react/24/outline';
import { authServer } from '@/lib/auth/guard';
import { getCatchesWithRelations, getUserProfile } from '@/lib/db';
import { defaultCatchWithRelationsSearch } from '@/types/CatchWithRelations';

export default async function ProfilePage() {
  const session = await authServer(true);
  if (!session) return null;
  const [profile, catches] = await Promise.all([
    getUserProfile(session),
    getCatchesWithRelations(session, null, defaultCatchWithRelationsSearch),
  ]);
  const preview = catches[0]?.previewKey;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col p-4 font-sans">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-zinc-200 pb-2">
        <h1 className="col-start-2 font-title text-2xl font-bold">My Profile</h1>
        <Link href="/settings" aria-label="Settings" className="justify-self-end p-2.5">
          <Cog8ToothIcon className="h-6 w-6 text-sky-950" />
        </Link>
      </header>
      <section className="flex items-center gap-4 p-2.5">
        <Image src="/betta.jpg" alt="" width={64} height={64}
          className="h-16 w-16 shrink-0 rounded-full border border-rose-300 object-cover p-0.5" />
        <div className="min-w-0">
          <p className="truncate font-title text-xl font-medium">{profile?.display_name ?? profile?.username ?? session.user.name}</p>
          <p className="truncate text-xs text-zinc-600">{profile?.email ?? session.user.email}</p>
          <Link href="/account/settings" className="text-xs text-text-link">Edit profile</Link>
        </div>
      </section>
      <Link href="/home" className="mt-8 flex h-24 overflow-hidden rounded-md shadow-md">
        <Image unoptimized src={preview ? `/api/files/catch_previews/${encodeURIComponent(preview)}` : '/betta.jpg'}
          alt="" width={128} height={96} className="h-24 w-32 shrink-0 object-cover" />
        <span className="flex flex-1 items-center justify-center p-2 text-lg">Catch History</span>
      </Link>
    </div>
  );
}
