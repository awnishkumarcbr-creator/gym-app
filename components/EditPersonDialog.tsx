'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Pencil, RefreshCw, X } from 'lucide-react';
import { formatDateTimeIST } from '@/lib/date';
import type { Lang, Person } from '@/lib/types';
import { useLanguage } from './LanguageProvider';
import { StatusBadge } from './StatusBadge';

type ConflictInfo = {
  id: string;
  member_code: string;
  name: string;
  status: string;
};

export function EditPersonDialog({
  open,
  person,
  onClose,
  onSaved,
  onReload,
}: {
  open: boolean;
  person: Person | null;
  onClose: () => void;
  onSaved: (updated: Person, mobileChanged: boolean) => void;
  onReload?: () => void;
}) {
  const { lang, t } = useLanguage();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [language, setLanguage] = useState<Lang>('en');
  const [aadhaarLast4, setAadhaarLast4] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [expectedUpdatedAt, setExpectedUpdatedAt] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [conflict, setConflict] = useState<ConflictInfo | null>(null);
  const [staleRecord, setStaleRecord] = useState(false);

  useEffect(() => {
    if (open && person) {
      setName(person.name);
      setMobile(person.mobile);
      setDob(person.dob ?? '');
      setAddress(person.address ?? '');
      setLanguage(person.language);
      setAadhaarLast4(person.aadhaar_last4 ?? '');
      setInternalNote(person.internal_note ?? '');
      setExpectedUpdatedAt(person.updated_at ?? null);
      setError(null);
      setFieldErrors({});
      setConflict(null);
      setStaleRecord(false);
    }
  }, [open, person]);

  if (!open || !person) return null;

  const c = {
    en: {
      title: 'Edit Member Details',
      code: 'Member Code',
      createdAt: 'Created',
      status: 'Status',
      name: 'Full Name',
      mobile: 'Mobile Number',
      mobileResetNote: 'Changing the mobile number will mark it as not verified.',
      dob: 'Date of Birth (Optional)',
      address: 'Address (Optional)',
      language: 'Preferred Language',
      aadhaar: 'Aadhaar Last 4 Digits (Optional)',
      aadhaarHint: 'Exactly 4 digits only (never enter the full 12-digit number).',
      note: 'Internal Note (Optional)',
      notePlaceholder: 'Staff-only note (max 500 characters)',
      save: 'Save Changes',
      saving: 'Saving...',
      noteTooLong: 'Internal note cannot exceed 500 characters.',
      duplicateMsg: 'This mobile number already belongs to {name} ({code}).',
      inactiveAction: 'Open {name} to reactivate or renew',
      staleMsg: 'This record was updated by someone else while you were editing. Please reload before saving.',
      reload: 'Reload',
    },
    hi: {
      title: 'सदस्य विवरण बदलें',
      code: 'सदस्य कोड',
      createdAt: 'जुड़ने की तिथि',
      status: 'स्थिति',
      name: 'पूरा नाम',
      mobile: 'मोबाइल नंबर',
      mobileResetNote: 'मोबाइल नंबर बदलने पर यह "असत्यापित" (Not verified) हो जाएगा।',
      dob: 'जन्म तिथि (वैकल्पिक)',
      address: 'पता (वैकल्पिक)',
      language: 'पसंदीदा भाषा',
      aadhaar: 'आधार के अंतिम 4 अंक (वैकल्पिक)',
      aadhaarHint: 'केवल 4 अंक लिखें (पूरा 12 अंकों का नंबर कभी नहीं)।',
      note: 'आंतरिक नोट (वैकल्पिक)',
      notePlaceholder: 'केवल स्टाफ के लिए नोट (अधिकतम 500 अक्षर)',
      save: 'बदलाव सहेजें',
      saving: 'सहेजा जा रहा है...',
      noteTooLong: 'आंतरिक नोट 500 अक्षरों से अधिक नहीं हो सकता।',
      duplicateMsg: 'यह मोबाइल नंबर पहले से {name} ({code}) के नाम से दर्ज है।',
      inactiveAction: 'पुनः सक्रिय या रिन्यू करने के लिए {name} खोलें',
      staleMsg: 'जब आप बदल रहे थे, तब यह रिकॉर्ड किसी और ने अपडेट कर दिया। कृपया सहेजने से पहले रीलोड करें।',
      reload: 'रीलोड करें',
    },
  }[lang];

  const errText = (key: string) => {
    const code = fieldErrors[key];
    if (!code) return null;
    if (code === 'note_too_long') return c.noteTooLong;
    return t.fieldErrors[code] ?? code;
  };

  const mobileChangedPreview =
    mobile.replace(/\D/g, '').slice(-10) !== person.mobile.replace(/\D/g, '').slice(-10);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!person || saving) return;
    setSaving(true);
    setError(null);
    setFieldErrors({});
    setConflict(null);
    setStaleRecord(false);

    try {
      const res = await fetch(`/api/admin/people/${person.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          mobile,
          dob,
          address,
          language,
          aadhaar_last4: aadhaarLast4.trim(),
          internal_note: internalNote,
          updated_at: expectedUpdatedAt,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        person?: Person;
        mobile_changed?: boolean;
        error?: string;
        errors?: Record<string, string>;
        conflict?: ConflictInfo;
      };

      if (res.status === 409 && data.error === 'concurrent_modification') {
        setStaleRecord(true);
        setError(c.staleMsg);
        return;
      }

      if (res.status === 409 && data.error === 'duplicate_mobile') {
        if (data.conflict) {
          setConflict(data.conflict);
          setError(
            c.duplicateMsg
              .replace('{name}', data.conflict.name)
              .replace('{code}', data.conflict.member_code),
          );
        } else {
          setError(t.inquiriesPage.duplicateAdmin);
        }
        return;
      }

      if (!res.ok || !data.person) {
        if (data.errors) setFieldErrors(data.errors);
        else setError(t.common.errorGeneric);
        return;
      }

      onSaved(data.person, Boolean(data.mobile_changed));
      onClose();
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <Pencil className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{c.title}</h2>
              <p className="font-mono text-xs text-slate-500">{person.member_code}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Read-only metadata */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
          <div>
            <p className="text-slate-500">{c.code}</p>
            <p className="mt-0.5 font-mono font-bold text-slate-800">{person.member_code}</p>
          </div>
          <div>
            <p className="text-slate-500">{c.createdAt}</p>
            <p className="mt-0.5 font-medium text-slate-800">
              {formatDateTimeIST(person.created_at, lang)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">{c.status}</p>
            <div className="mt-0.5">
              <StatusBadge status={person.status} />
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {error && (
            <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              {conflict && conflict.status === 'inactive' && (
                <Link
                  href={`/admin/members/${conflict.id}`}
                  onClick={onClose}
                  className="inline-block font-bold text-rose-900 underline"
                >
                  {c.inactiveAction.replace('{name}', conflict.name)} →
                </Link>
              )}
              {staleRecord && onReload && (
                <button
                  type="button"
                  onClick={onReload}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {c.reload}
                </button>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700">
              {c.name} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="gym-input mt-1"
            />
            {errText('name') && <p className="mt-1 text-xs text-rose-600">{errText('name')}</p>}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {c.mobile} <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                inputMode="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="gym-input mt-1"
              />
              {mobileChangedPreview && person.mobile_verified && (
                <p className="mt-1 text-[11px] font-medium text-amber-700">{c.mobileResetNote}</p>
              )}
              {errText('mobile') && <p className="mt-1 text-xs text-rose-600">{errText('mobile')}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">{c.dob}</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="gym-input mt-1"
              />
              {errText('dob') && <p className="mt-1 text-xs text-rose-600">{errText('dob')}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">{c.address}</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="gym-input mt-1"
            />
            {errText('address') && <p className="mt-1 text-xs text-rose-600">{errText('address')}</p>}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">{c.language}</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Lang)}
                className="gym-input mt-1"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">{c.aadhaar}</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={aadhaarLast4}
                onChange={(e) => setAadhaarLast4(e.target.value.replace(/\D/g, ''))}
                className="gym-input mt-1 font-mono"
              />
              <p className="mt-1 text-[11px] text-slate-500">{c.aadhaarHint}</p>
              {errText('aadhaar_last4') && (
                <p className="mt-1 text-xs text-rose-600">{errText('aadhaar_last4')}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">{c.note}</label>
            <textarea
              rows={2}
              maxLength={500}
              placeholder={c.notePlaceholder}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              className="gym-input mt-1"
            />
            {errText('internal_note') && (
              <p className="mt-1 text-xs text-rose-600">{errText('internal_note')}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="gym-btn-secondary px-4 py-2 text-sm">
              {t.common.cancel}
            </button>
            <button type="submit" disabled={saving} className="gym-btn-primary px-5 py-2 text-sm disabled:opacity-60">
              {saving ? c.saving : c.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
