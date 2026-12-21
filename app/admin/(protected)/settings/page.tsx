import { SettingsForm } from '@/components/SettingsForm';
import { getGymSettings, toClientSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const settings = await getGymSettings();
  return <SettingsForm initialSettings={toClientSettings(settings)} />;
}
