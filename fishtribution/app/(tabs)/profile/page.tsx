import { auth } from '@/lib/auth/server'
import { getUserProfile } from '@/lib/db';
import ProfileView, { type Profile } from '@/components/ProfileView'

export default async function ProfilePage() {
  const { data: session, error } = await auth.getSession();
  const [data] = session ? await getUserProfile(session) : [];
  
  const profileData: Profile = {
    username: data['username'],
    email: data['email'],
    display_name: data['display_name'],
    description: null,
    location: null,
    avatar_url: null,
  }

  return <ProfileView profile={profileData} />
}
