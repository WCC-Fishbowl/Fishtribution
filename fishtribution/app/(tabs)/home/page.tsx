import { searchCatches } from '@/actions/catch';
import { defaultCatchWithRelationsSearch } from '@/types/CatchWithRelations';
import HomeClient from './client';
import { authServer } from '@/lib/auth/guard';

export default async function HomePage() {
  const session = await authServer();
  const initialFeed = session ? 'User' : 'Global';
  const catches = await searchCatches(initialFeed, null, defaultCatchWithRelationsSearch);
  return <HomeClient catchesParam={catches} initialFeed={initialFeed} isSignedIn={Boolean(session)} />;
}
