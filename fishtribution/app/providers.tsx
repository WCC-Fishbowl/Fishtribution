'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { NeonAuthUIProvider } from '@neondatabase/auth-ui';
import { authClient } from '@/lib/auth/client';
import { runOnFirstLoginCheck } from '@/actions/account';

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  // TODO: Hacky, try to replace. Intended solution is webhooks but they won't work for preview branches (no stable url).
  const navigateWithCallback = async (href: string) => {
    const origin = window.location.origin;
    const requested = URL.canParse(href, origin) ? new URL(href, origin) : null;
    const destination = requested?.origin === origin && /^https?:$/.test(requested.protocol)
      ? requested
      : new URL('/', origin);

    if (destination.pathname !== '/auth' && !destination.pathname.startsWith('/auth/')) {
      try {
        await runOnFirstLoginCheck();
      } catch (error) {
        console.error('Account initialization failed:', error);
      }
    }
    router.push(destination.href);
  };

  return (
    <NeonAuthUIProvider 
      authClient={authClient} 
      emailOTP 
      navigate={navigateWithCallback}
      Link={Link}
      social={process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === 'true' ? { providers: ['google'] } : undefined}
    >
      {children}
    </NeonAuthUIProvider>
  );
}
