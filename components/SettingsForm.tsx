'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ExternalLink, FileText, Settings, Trash2, Upload } from 'lucide-react';
import { getExtraMessages } from '@/lib/i18n/extra';
import type { GymSettings } from '@/lib/types';
import { GymLogo } from './GymLogo';
import { useLanguage } from './LanguageProvider';
import { useToast } from './ToastProvider';

const MAX_LOGO_BYTES = 300 * 1024;

export function SettingsForm({ initialSettings }: { initialSettings: GymSettings }) {
  const { lang, t } = useLanguage();
  const tx = getExtraMessages(lang).settings;
  const router = useRouter();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [gymName, setGymName] = useState(initialSettings.gym_name);
  const [gymNameHi, setGymNameHi] = useState(initialSettings.gym_name_hi ?? '');
  const [logoPreview, setLogoPreview] = useState<string | null>(initialSettings.logo_url);
  const [ownerPhone, setOwnerPhone] = useState(initialSettings.owner_phone ?? '');
  const [address, setAddress] = useState(initialSettings.address ?? '');
  const [receiptFooter, setReceiptFooter] = useState(initialSettings.receipt_footer ?? '');
  const [termsEn, setTermsEn] = useState(initialSettings.terms_en ?? '');
  const [termsHi, setTermsHi] = useState(initialSettings.terms_hi ?? '');
  const [termsVersion, setTermsVersion] = useState(initialSettings.terms_version);

  const [logoBusy, setLogoBusy] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logoMsg = {
    en: {
      title: 'Gym Logo',
      hint: 'PNG, JPG, or SVG (max 300 KB). Shown in header, inquiry page, and favicon.',
      upload: 'Upload logo',
      uploading: 'Uploading...',
      remove: 'Remove logo',
      uploaded: 'Logo updated!',
      removed: 'Logo removed.',
      tooLarge: 'File is too large. Maximum size is 300 KB.',
      invalidType: 'Only PNG, JPG, or SVG files are allowed.',
      unsafeSvg: 'SVG contains disallowed scripts or event handlers.',
      termsTitle: 'Terms & Privacy Text',
      termsHint: 'Use blank lines between paragraphs and start bullet points with "- ". Saving changes increments the version automatically.',
      termsEnLabel: 'Terms & Privacy (English)',
      termsHiLabel: 'Terms & Privacy (Hindi)',
      previewLink: 'Preview /terms page',
      versionBadge: `Current version: v${termsVersion}`,
    },
    hi: {
      title: 'जिम लोगो',
      hint: 'PNG, JPG या SVG (अधिकतम 300 KB)। हेडर, पूछताछ पेज और फ़ेविकॉन में दिखेगा।',
      upload: 'लोगो अपलोड करें',
      uploading: 'अपलोड हो रहा है...',
      remove: 'लोगो हटाएँ',
      uploaded: 'लोगो अपडेट हो गया!',
      removed: 'लोगो हटा दिया गया।',
      tooLarge: 'फ़ाइल बहुत बड़ी है। अधिकतम आकार 300 KB है।',
      invalidType: 'केवल PNG, JPG या SVG फ़ाइलें ही अपलोड की जा सकती हैं।',
      unsafeSvg: 'इस SVG फ़ाइल में अमान्य स्क्रिप्ट हैं।',
      termsTitle: 'नियम, शर्तें और गोपनीयता टेक्स्ट',
      termsHint: 'पैराग्राफ के बीच खाली लाइन छोड़ें और बुलेट पॉइंट के लिए "- " लिखें। बदलाव सहेजने पर संस्करण नंबर अपने आप बढ़ेगा।',
      termsEnLabel: 'नियम और गोपनीयता (English)',
      termsHiLabel: 'नियम और गोपनीयता (हिन्दी)',
      previewLink: '/terms पेज देखें',
      versionBadge: `वर्तमान संस्करण: v${termsVersion}`,
    },
  }[lang];

  async function handleLogoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError(null);

    if (file.size > MAX_LOGO_BYTES) {
      setLogoError(logoMsg.tooLarge);
      e.target.value = '';
      return;
    }

    setLogoBusy(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);
      const res = await fetch('/api/admin/settings/logo', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json().catch(() => ({}))) as { logo_url?: string; error?: string };
      if (!res.ok) {
        if (data.error === 'logo_too_large') setLogoError(logoMsg.tooLarge);
        else if (data.error === 'logo_unsafe_svg') setLogoError(logoMsg.unsafeSvg);
        else if (data.error === 'logo_invalid_type') setLogoError(logoMsg.invalidType);
        else setLogoError(t.common.errorGeneric);
        return;
      }
      setLogoPreview(data.logo_url ?? '/api/logo');
      showToast(logoMsg.uploaded);
      router.refresh();
    } catch {
      setLogoError(t.common.errorGeneric);
    } finally {
      setLogoBusy(false);
      e.target.value = '';
    }
  }

  async function handleRemoveLogo() {
    setLogoBusy(true);
    setLogoError(null);
    try {
      const res = await fetch('/api/admin/settings/logo', { method: 'DELETE' });
      if (!res.ok) {
        setLogoError(t.common.errorGeneric);
        return;
      }
      setLogoPreview(null);
      showToast(logoMsg.removed);
      router.refresh();
    } catch {
      setLogoError(t.common.errorGeneric);
    } finally {
      setLogoBusy(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gym_name: gymName,
          gym_name_hi: gymNameHi,
          owner_phone: ownerPhone,
          address,
          receipt_footer: receiptFooter,
          terms_en: termsEn,
          terms_hi: termsHi,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        errors?: Record<string, string>;
        terms_version?: number;
      };
      if (!res.ok) {
        const firstKey = data.errors ? Object.values(data.errors)[0] : undefined;
        setError((firstKey && t.fieldErrors[firstKey]) || t.common.errorGeneric);
        return;
      }
      if (data.terms_version) setTermsVersion(data.terms_version);
      showToast(tx.saved);
      router.refresh();
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <Settings className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {tx.title}
          </h1>
          <p className="text-sm text-slate-600">{tx.subtitle}</p>
        </div>
      </div>

      {/* Logo Upload Card */}
      <div className="gym-card space-y-4 p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900">{logoMsg.title}</h2>
          <p className="text-xs text-slate-500">{logoMsg.hint}</p>
        </div>

        {logoError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
            {logoError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <GymLogo gymName={gymName} logoUrl={logoPreview} size="lg" />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/svg+xml"
            onChange={handleLogoChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={logoBusy}
            onClick={() => fileInputRef.current?.click()}
            className="gym-btn-primary px-4 py-2 text-xs disabled:opacity-60"
          >
            <Upload className="h-4 w-4" />
            {logoBusy ? logoMsg.uploading : logoMsg.upload}
          </button>
          {logoPreview && (
            <button
              type="button"
              disabled={logoBusy}
              onClick={handleRemoveLogo}
              className="gym-btn-danger px-4 py-2 text-xs disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              {logoMsg.remove}
            </button>
          )}
        </div>
      </div>

      {/* Main Settings + Editable Terms */}
      <form onSubmit={handleSubmit} className="gym-card space-y-5 p-6">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="s-name" className="block text-sm font-medium text-slate-700">
              {tx.gymName} <span className="text-rose-500">*</span>
            </label>
            <input
              id="s-name"
              type="text"
              required
              maxLength={80}
              value={gymName}
              onChange={(e) => setGymName(e.target.value)}
              className="gym-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="s-name-hi" className="block text-sm font-medium text-slate-700">
              {tx.gymNameHi}
            </label>
            <input
              id="s-name-hi"
              type="text"
              maxLength={80}
              value={gymNameHi}
              onChange={(e) => setGymNameHi(e.target.value)}
              className="gym-input mt-1"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="s-phone" className="block text-sm font-medium text-slate-700">
              {tx.ownerPhone}
            </label>
            <input
              id="s-phone"
              type="tel"
              value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="gym-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="s-footer" className="block text-sm font-medium text-slate-700">
              {tx.receiptFooter}
            </label>
            <input
              id="s-footer"
              type="text"
              maxLength={300}
              value={receiptFooter}
              onChange={(e) => setReceiptFooter(e.target.value)}
              className="gym-input mt-1"
            />
            <p className="mt-1 text-xs text-slate-500">{tx.receiptFooterHint}</p>
          </div>
        </div>

        <div>
          <label htmlFor="s-addr" className="block text-sm font-medium text-slate-700">
            {tx.address}
          </label>
          <textarea
            id="s-addr"
            rows={2}
            maxLength={300}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="gym-input mt-1"
          />
        </div>

        {/* Editable Terms & Privacy */}
        <div className="space-y-4 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">{logoMsg.termsTitle}</h2>
              <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {logoMsg.versionBadge}
              </span>
            </div>
            <Link
              href="/terms"
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              {logoMsg.previewLink}
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="text-xs text-slate-500">{logoMsg.termsHint}</p>

          <div>
            <label htmlFor="s-terms-en" className="block text-sm font-medium text-slate-700">
              {logoMsg.termsEnLabel}
            </label>
            <textarea
              id="s-terms-en"
              rows={8}
              value={termsEn}
              onChange={(e) => setTermsEn(e.target.value)}
              className="gym-input mt-1 font-mono text-xs leading-relaxed"
            />
          </div>

          <div>
            <label htmlFor="s-terms-hi" className="block text-sm font-medium text-slate-700">
              {logoMsg.termsHiLabel}
            </label>
            <textarea
              id="s-terms-hi"
              rows={8}
              value={termsHi}
              onChange={(e) => setTermsHi(e.target.value)}
              className="gym-input mt-1 text-xs leading-relaxed"
            />
          </div>
        </div>

        <div className="pt-1">
          <button
            type="submit"
            disabled={saving}
            className="gym-btn-primary px-6 py-2.5 text-sm disabled:opacity-60"
          >
            {saving ? tx.saving : tx.save}
          </button>
        </div>
      </form>
    </div>
  );
}
