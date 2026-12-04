import LogCatchClient from './client';
import { authServer } from '@/lib/auth/guard';

export default async function LogCatchPage() {
    await authServer(true);
    return <LogCatchClient />;
}
