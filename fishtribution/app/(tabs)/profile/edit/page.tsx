import Link from 'next/link';
import { authServer } from '@/lib/auth/guard';
import { getUserProfile } from '@/lib/db';
import EditProfileForm from './form';

export default async function EditProfilePage() {
  const session = await authServer(true);
  if (!session) return null;
  const [profile] = await getUserProfile(session);
  return (
    <section className="mx-auto max-w-lg space-y-4 p-6">
      <Link href="/profile" className="text-text-link">Back to profile</Link>
      <h1 className="font-title text-2xl font-bold">Edit Profile</h1>
      <EditProfileForm description={profile?.description ?? ''} location={profile?.location_supported ? profile.profile_location ?? '' : null} photoSupported={Boolean(profile?.photo_supported)} />
    </section>
  );
}
