import Link from 'next/link';
import { authServer } from '@/lib/auth/guard';
import { getUserSettings } from '@/lib/db';

export default async function SettingsPage() {
  const session = await authServer(true);
  if (!session) return null;
  const [settings] = await getUserSettings(session);

  return (
    <section className="mx-auto max-w-lg space-y-4 p-6">
      <h1 className="font-title text-2xl font-bold">Settings</h1>
      <Link href="/account/settings" className="block text-text-link">Account settings</Link>
      <Link href="/account/security" className="block text-text-link">Security settings</Link>
      {settings && <dl className="grid grid-cols-2 gap-2 text-sm">
        <dt>Profile visibility</dt><dd>{settings.profile_visibility}</dd>
        <dt>Notifications</dt><dd>{settings.notifications_enabled ? 'On' : 'Off'}</dd>
        <dt>Length unit</dt><dd>{settings.preferred_length_unit}</dd>
        <dt>Weight unit</dt><dd>{settings.preferred_weight_unit}</dd>
      </dl>}
    </section>
  );
}
