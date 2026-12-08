import Link from 'next/link';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { AccountView } from '@neondatabase/auth-ui';
import { accountViewPaths } from '@neondatabase/auth-ui/server';

export const dynamic = 'force-dynamic';
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.values(accountViewPaths).map((page) => ({ page }));
}

export default async function AccountPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;

  return (
    <main className="container p-10 pb-24 md:p-6">
      <Link
        href="/settings"
        aria-label="Back to settings"
        className="h-12 w-9 text-brand-primary hover:text-brand-primary-light"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-6" />
      </Link>
      <AccountView path={page} />
    </main>
  );
}