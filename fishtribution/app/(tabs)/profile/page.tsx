import { auth } from '@/lib/auth/server'
import { getImageKeyForCatch, getMostRecentCatchForUser, getUserProfile } from '@/lib/db';
import ProfileView, { type Profile } from '@/components/ProfileView'

export default async function ProfilePage() {
  const { data: session, error } = await auth.getSession();
  const [userData] = session ? await getUserProfile(session) : [];
  
  const [mrcData] = session ? await getMostRecentCatchForUser(session) : [];
  const [imgData] = mrcData?.['catch_id'] ? await getImageKeyForCatch(mrcData['catch_id']) : [];

  const profileData: Profile = {
    username: userData['username'],
    email: userData['email'],
    display_name: userData['display_name'],
    description: userData['description'],
    location: null,
    avatar_url: null,
    mostRecentCatch_key: imgData?.['s3_key'],
  }

  return <ProfileView profile={profileData} />
}
