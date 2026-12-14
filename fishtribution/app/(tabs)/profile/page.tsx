import { authServer } from '@/lib/auth/guard'
import { getImageKeyForCatch, getMostRecentCatchForUser, getUserProfile } from '@/lib/db';
import ProfileView, { type Profile } from '@/components/ProfileView'

export default async function ProfilePage() {
  const session = await authServer(true);
  if (!session) return null;
  const [userData] = await getUserProfile(session);
  
  const [mrcData] = await getMostRecentCatchForUser(session);
  const [imgData] = mrcData?.['catch_id'] ? await getImageKeyForCatch(mrcData['catch_id']) : [];

  const profileData: Profile = {
    username: userData?.['username'] ?? session.user.email.split('@')[0],
    email: userData?.['email'] ?? session.user.email,
    display_name: userData?.['display_name'] ?? session.user.name ?? null,
    description: userData?.['description'] ?? null,
    location: userData?.['profile_location'] ?? null,
    avatar_url: userData?.['profile_image_key'] ? '/api/profile/photo' : null,
    mostRecentCatch_key: imgData?.['s3_key'],
  }

  return <ProfileView profile={profileData} />
}
