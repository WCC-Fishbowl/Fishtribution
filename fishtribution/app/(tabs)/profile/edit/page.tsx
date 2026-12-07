
import Link from 'next/link';
import { authServer } from '@/lib/auth/guard';
import { getUserProfile } from '@/lib/db';
import EditProfileForm from './form';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default async function EditProfilePage() {
  const session = await authServer(true);
  if (!session) return null;
  const profile = await getUserProfile(session);
  return (
    <section className="mx-auto max-w-lg space-y-4 p-6">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-zinc-200 pb-2">
      <div className="flex justify-self-start">
          <button
            type="button"
            aria-label="Back"
            className="h-9 w-9 text-brand-primary hover:text-brand-primary-light">
            <ArrowLeftIcon className="h-full w-full" />
          </button>
        </div>
        <h1 className="col-start-2 font-title text-2xl font-bold">Edit</h1>
      </header>
      <EditProfileForm description={profile?.description ?? ''} location={profile?.location_supported ? profile.profile_location ?? '' : null} photoSupported={Boolean(profile?.photo_supported)} />
    </section>
  );
}
