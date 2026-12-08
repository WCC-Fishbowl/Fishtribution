'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveProfileDetails } from '@/actions/account';

export default function EditProfileForm({ description, location, photoSupported }: { description: string; location: string | null; photoSupported: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  return (
    <form className="space-y-4" onSubmit={async event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      setBusy(true);
      setStatus('');
      try {
        await saveProfileDetails(String(form.get('description') ?? ''), location === null ? null : String(form.get('location') ?? ''));
        const photo = form.get('photo');
        if (photo instanceof File && photo.size > 0) {
          const body = new FormData();
          body.set('photo', photo);
          const result = await fetch('/api/profile/photo', { method: 'POST', body });
          if (!result.ok) {
            setStatus(result.status === 400 || result.status === 413
              ? 'Profile details saved. Choose a JPEG, PNG or WebP under 4 MB.'
              : 'Profile details saved. The photo could not be saved.');
            return;
          }
        }
        router.replace('/profile');
        router.refresh();
      } catch {
        setStatus('Could not save the profile. Your edits are still here.');
      } finally {
        setBusy(false);
      }
    }}>
      <label className="block text-sm font-semibold">Bio
        <textarea name="description" maxLength={500} defaultValue={description} rows={4} className="mt-1 block w-full rounded border border-slate-500 p-2" />
      </label>
      {location !== null && <label className="block text-sm font-semibold">Location (optional)
        <input name="location" maxLength={100} defaultValue={location} className="mt-1 block w-full rounded border border-slate-500 p-2" />
      </label>}
      {photoSupported && <label className="block text-sm font-semibold">Profile picture (optional)
        <input id="profile-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block max-w-full" />
      </label>}
      {status && <p role="alert">{status}</p>}
      <button className="w-full rounded-md bg-[#BCA3FF] px-4 py-2 font-semibold text-zinc-100 hover:brightness-95 disabled:bg-slate-300 disabled:text-slate-500 disabled:hover:brightness-100"
          >
        {busy ? 'Saving…' : 'Save profile'}
      </button>
    </form>
  );
}
