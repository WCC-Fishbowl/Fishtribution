import { authServer } from '@/lib/auth/guard';
import { getUserSettings } from '@/lib/db';
import SettingsView, { type Settings } from '@/components/SettingsView';

export default async function SettingsPage() {
  const session = await authServer(true);
  if (!session) return null;
  const [row] = await getUserSettings(session);

  const initial: Settings = {
    visibility:
      String(row?.profile_visibility ?? '').toLowerCase() === 'public' ? 'public' : 'private',
    notifications: row?.notifications_enabled === false ? 'off' : 'on',
    lengthUnit: String(row?.preferred_length_unit ?? '').toLowerCase().startsWith('in') ? 'in' : 'cm',
    weightUnit: /^(lb|pound)/i.test(String(row?.preferred_weight_unit ?? '')) ? 'lb' : 'kg',
  };

  return <SettingsView initial={initial} />;
}