import Image from 'next/image';
import Link from 'next/link';
import { Cog8ToothIcon, MapPinIcon, PencilSquareIcon, UserCircleIcon } from '@heroicons/react/24/outline';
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
      </header>
      <section className="flex items-center gap-4 p-2.5">
        <Link href="/profile/edit#profile-photo" aria-label="Change profile photo" className="shrink-0 rounded-full">
          {profile?.profile_image_key ? <Image unoptimized src="/api/profile/photo" alt="" width={64} height={64}
            className="size-16 rounded-full border border-slate-400 object-cover" /> : <UserCircleIcon aria-hidden="true" className="size-16 text-slate-600" />}
        </Link>
        <div className="min-w-0">
          <p className="truncate font-title text-xl font-medium">{profile?.display_name ?? profile?.username ?? session.user.name}</p>
          <p className="truncate text-xs text-zinc-600">{profile?.email ?? session.user.email}</p>
          <Link href="/profile/edit" className="mt-1 inline-flex items-center gap-1 text-xs text-text-link">
            Edit profile <PencilSquareIcon aria-hidden="true" className="size-4" />
          </Link>
          {profile?.profile_location && <p className="mt-1 flex items-center gap-1 break-words text-sm">
            <MapPinIcon aria-hidden="true" className="size-4 shrink-0" />{profile.profile_location}
          </p>}
        </div>
      </section>
      <label className="block text-sm gap-2 font-medium"> Bio
      <div className="rounded-md shadow-md ">
      {profile?.description && <p className="whitespace-pre-wrap wrap-break-word px-2.5">{profile.description}</p>}
      </div>
      </label>
      <Link href="/history" className="mt-8 flex h-24 overflow-hidden rounded-md shadow-[6px_8px_4px_0px_rgba(0,0,0,0.25)]">
        {preview && <Image unoptimized src={`/api/files/catch_previews/${encodeURIComponent(preview)}`}
          alt="" width={128} height={96} className="h-24 w-32 shrink-0 object-cover" />}
        <span className="flex flex-1 items-center justify-center p-2 text-lg">Catch History</span>
      </Link>
    </div>
  );
}
