'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { useToast } from './ToastProvider';

const COPY = {
  en: {
    title: 'Change Password',
    subtitle: 'Update your admin login password. Other signed-in devices will be logged out automatically.',
    currentLabel: 'Current Password',
    newLabel: 'New Password (min 10 characters)',
    confirmLabel: 'Confirm New Password',
    submit: 'Update Password',
    submitting: 'Updating...',
    success: 'Password updated! Other sessions have been signed out.',
    show: 'Show password',
    hide: 'Hide password',
    errors: {
      wrong_current_password: 'Your current password is incorrect.',
      password_too_short: 'New password must be at least 10 characters long.',
      password_mismatch: 'New password and confirm password do not match.',
      password_same: 'New password must be different from your current password.',
      rate_limited: 'Too many attempts. Please wait a few minutes and try again.',
      generic: 'Could not update password. Please try again.',
    },
  },
  hi: {
    title: 'पासवर्ड बदलें',
    subtitle: 'अपना एडमिन पासवर्ड अपडेट करें। अन्य सभी लॉग-इन डिवाइस अपने आप लॉगआउट हो जाएँगे।',
    currentLabel: 'वर्तमान पासवर्ड',
    newLabel: 'नया पासवर्ड (कम से कम 10 अक्षर)',
    confirmLabel: 'नया पासवर्ड दोबारा लिखें',
    submit: 'पासवर्ड अपडेट करें',
    submitting: 'अपडेट हो रहा है...',
    success: 'पासवर्ड बदल गया! अन्य सभी सेशन लॉगआउट कर दिए गए हैं।',
    show: 'पासवर्ड दिखाएँ',
    hide: 'पासवर्ड छुपाएँ',
    errors: {
      wrong_current_password: 'वर्तमान पासवर्ड गलत है।',
      password_too_short: 'नया पासवर्ड कम से कम 10 अक्षरों का होना चाहिए।',
      password_mismatch: 'नया पासवर्ड और पुष्टि पासवर्ड मेल नहीं खाते।',
      password_same: 'नया पासवर्ड पुराने पासवर्ड से अलग होना चाहिए।',
      rate_limited: 'बहुत अधिक प्रयास हुए हैं। कृपया कुछ मिनट बाद फिर कोशिश करें।',
      generic: 'पासवर्ड अपडेट नहीं हो सका। कृपया फिर से प्रयास करें।',
    },
  },
};

export function ChangePasswordForm() {
  const { lang } = useLanguage();
  const c = COPY[lang];
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);

    if (!currentPassword) {
      setError(c.errors.wrong_current_password);
      return;
    }
    if (newPassword.length < 10) {
      setError(c.errors.password_too_short);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(c.errors.password_mismatch);
      return;
    }
    if (newPassword === currentPassword) {
      setError(c.errors.password_same);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        const key = (data.error || 'generic') as keyof typeof c.errors;
        setError(c.errors[key] ?? c.errors.generic);
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setDone(true);
      showToast(c.success);
    } catch {
      setError(c.errors.generic);
    } finally {
      setSaving(false);
    }
  }

  const inputType = showPasswords ? 'text' : 'password';

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
          <KeyRound className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {c.title}
          </h1>
          <p className="text-sm text-slate-600">{c.subtitle}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="gym-card space-y-4 p-6" noValidate>
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}
        {done && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {c.success}
          </div>
        )}

        <div>
          <label htmlFor="pw-current" className="block text-sm font-medium text-slate-700">
            {c.currentLabel}
          </label>
          <input
            id="pw-current"
            type={inputType}
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="gym-input mt-1"
          />
        </div>

        <div>
          <label htmlFor="pw-new" className="block text-sm font-medium text-slate-700">
            {c.newLabel}
          </label>
          <input
            id="pw-new"
            type={inputType}
            required
            minLength={10}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="gym-input mt-1"
          />
        </div>

        <div>
          <label htmlFor="pw-confirm" className="block text-sm font-medium text-slate-700">
            {c.confirmLabel}
          </label>
          <input
            id="pw-confirm"
            type={inputType}
            required
            minLength={10}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="gym-input mt-1"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowPasswords((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {showPasswords ? c.hide : c.show}
        </button>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="gym-btn-primary w-full py-2.5 text-sm disabled:opacity-60"
          >
            {saving ? c.submitting : c.submit}
          </button>
        </div>
      </form>
    </div>
  );
}
