import type { MetadataRoute } from 'next';
import { getGymSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getGymSettings();
  const gymName = settings.gym_name;
  return {
    name: `${gymName} — Gym Management`,
    short_name: gymName,
    description: 'Bilingual (Hindi & English) gym management web app.',
    start_url: '/admin',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#059669',
    orientation: 'portrait-primary',
  };
}
