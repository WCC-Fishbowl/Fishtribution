import { getCatchesWithRelations } from '@/lib/db';
import { defaultCatchWithRelationsSearch } from '@/types/CatchWithRelations';
import HomeClient from './client';
import { authServer } from '@/lib/auth/guard';

export default async function HomePage() {
  const session = await authServer(false);
  if (session) {
    const catches = await getCatchesWithRelations(session, null, defaultCatchWithRelationsSearch);
    return <HomeClient catchesParam={catches} />;
  } else {
    return <HomeClient catchesParam={null} />;
  }
}