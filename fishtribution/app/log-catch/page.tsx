import { authServer } from '@/lib/auth/guard';
import LogCatchClient from './client';

export default async function LogCatchPage() {
    await authServer(true);
    return <LogCatchClient />;
}
