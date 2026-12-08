import { getCatchesWithRelations, getUserSettings } from '@/lib/db';
import { defaultCatchWithRelationsSearch } from '@/types/CatchWithRelations';
import { authServer } from '@/lib/auth/guard';
import HomeClient from './client';

export default async function HomePage() {
  const session = await authServer();
  const initialFeed = session ? "User" : "Global";
  const [catches, settings] = await Promise.all([
    getCatchesWithRelations(session, null, defaultCatchWithRelationsSearch, initialFeed),
    session ? getUserSettings(session) : [],
  ]);
  return <HomeClient catchesParam={catches} initialFeed={initialFeed} signedIn={Boolean(session)} needsProvisioning={Boolean(session) && !settings.length} />;
}
