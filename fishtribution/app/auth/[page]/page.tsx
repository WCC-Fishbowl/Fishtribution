import Link from 'next/link';
import { AuthClientView } from './client';
import { authViewPaths } from "@neondatabase/auth-ui/server";

export const dynamic = 'force-dynamic';
export const dynamicParams = false;

// Pre-builds pages for sign-in, sign-up, forgot-password, etc.
export function generateStaticParams() {
  return Object.values(authViewPaths).map((page) => ({ page }));
}

export default async function AuthPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;

  return (
    <main className="container mx-auto flex min-h-screen flex-col items-center justify-center p-4">
      {/* Feed the page dynamic param into your Client-Isolated View */}
      <AuthClientView page={page} />
      {page === authViewPaths.SIGN_IN && <Link className="mt-4 rounded bg-white px-3 py-2 font-medium text-sky-800 underline" href="/auth/sign-up">Create an account</Link>}
      {page === authViewPaths.SIGN_UP && <Link className="mt-4 rounded bg-white px-3 py-2 font-medium text-sky-800 underline" href="/auth/sign-in">Sign in instead</Link>}
    </main>
  );
}
