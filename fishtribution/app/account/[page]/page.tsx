import { AccountView } from '@neondatabase/auth-ui';
import { accountViewPaths } from '@neondatabase/auth-ui/server';
import AccountViewClient from './client';

export const dynamic = 'force-dynamic';
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.values(accountViewPaths).map((page) => ({ page }));
}

export default async function AccountPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;

  return (
    <main className="container p-4 md:p-6">
      <AccountViewClient/>
      <AccountView path={page} />
    </main>
  );
}