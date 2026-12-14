'use client'
import { useRouter } from 'next/navigation';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function AccountViewClient() {
  const router = useRouter();
  return (
    <button type="button" aria-label="Back" onClick={() => router.back()}
      className="mb-4 h-9 w-9 text-brand-primary hover:text-brand-primary-light">
      <ArrowLeftIcon className="h-full w-full" />
    </button>
  );
}