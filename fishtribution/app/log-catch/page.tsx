import LogCatchClient from './client';
import { authServer } from '@/lib/auth/guard';

export default async function LogCatchPage() {
    const session = await authServer(true);
    return <LogCatchClient user_id={session!.user.id} />;
}
