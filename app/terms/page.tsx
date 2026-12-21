import { TermsView } from '@/components/TermsView';
import { getGymSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function TermsPage() {
  const settings = await getGymSettings();
  return (
    <TermsView
      termsEn={settings.terms_en}
      termsHi={settings.terms_hi}
      termsVersion={settings.terms_version}
    />
  );
}
