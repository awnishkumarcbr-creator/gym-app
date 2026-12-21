'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Plus,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserMinus,
  X,
} from 'lucide-react';
import { formatDateTimeIST } from '@/lib/date';
import type { AdminRole, AdminUser } from '@/lib/types';
import { useLanguage } from './LanguageProvider';
import { AccentBadge } from './StatusBadge';
import { useToast } from './ToastProvider';

export function AdminUsersView({
  users,
  currentAdminId,
}: {
  users: AdminUser[];
  currentAdminId: string;
}) {
  const { lang } = useLanguage();
  const router = useRouter();
  const { showToast } = useToast();

  const [showAdd, setShowAdd] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('admin');
  const [tempPwInput, setTempPwInput] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [oneTimeSecret, setOneTimeSecret] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const c = {
    en: {
      title: 'Admin Users',
      subtitle: 'Manage staff accounts, roles, temporary passwords, and access.',
      addBtn: 'Add Admin',
      email: 'Email',
      role: 'Role',
      tempPassword: 'Temporary Password (min 10 chars)',
      create: 'Create Admin',
      creating: 'Creating...',
      colEmail: 'Email',
      colRole: 'Role',
      colStatus: 'Status',
      colLastLogin: 'Last Login (IST)',
      colActions: 'Actions',
      superAdmin: 'Super Admin',
      admin: 'Admin',
      active: 'Active',
      disabled: 'Disabled',
      mustChange: 'Must change pw',
      resetPw: 'Reset Password',
      disable: 'Disable',
      enable: 'Enable',
      secretTitle: 'Temporary Password (shown once!)',
      secretNote: 'Copy and share this securely with {email}. They will be forced to change it on first login.',
      copy: 'Copy',
      copied: 'Copied',
      addedOk: 'Admin account created.',
      updatedOk: 'Admin account updated.',
      lastSuperAdmin: 'Cannot disable or demote the last active Super Admin.',
      duplicateEmail: 'An admin with this email already exists.',
      tooShort: 'Temporary password must be at least 10 characters.',
      never: 'Never',
      you: 'You',
    },
    hi: {
      title: 'एडमिन उपयोगकर्ता',
      subtitle: 'स्टाफ खाते, भूमिकाएँ (Role), अस्थायी पासवर्ड और एक्सेस प्रबंधित करें।',
      addBtn: 'एडमिन जोड़ें',
      email: 'ईमेल',
      role: 'भूमिका (Role)',
      tempPassword: 'अस्थायी पासवर्ड (कम से कम 10 अक्षर)',
      create: 'एडमिन बनाएँ',
      creating: 'बन रहा है...',
      colEmail: 'ईमेल',
      colRole: 'भूमिका',
      colStatus: 'स्थिति',
      colLastLogin: 'आखिरी लॉगिन (IST)',
      colActions: 'कार्रवाई',
      superAdmin: 'सुपर एडमिन',
      admin: 'एडमिन',
      active: 'सक्रिय',
      disabled: 'निष्क्रिय',
      mustChange: 'पासवर्ड बदलना जरूरी',
      resetPw: 'पासवर्ड रीसेट',
      disable: 'बंद करें',
      enable: 'चालू करें',
      secretTitle: 'अस्थायी पासवर्ड (केवल एक बार दिखाया जाएगा!)',
      secretNote: 'इसे कॉपी करके {email} के साथ सुरक्षित रूप से साझा करें। अगले लॉगिन पर उन्हें पासवर्ड बदलना होगा।',
      copy: 'कॉपी करें',
      copied: 'कॉपी हो गया',
      addedOk: 'एडमिन खाता बन गया।',
      updatedOk: 'एडमिन खाता अपडेट हो गया।',
      lastSuperAdmin: 'अंतिम सक्रिय सुपर एडमिन को बंद या डिमोट नहीं किया जा सकता।',
      duplicateEmail: 'इस ईमेल से एडमिन पहले से मौजूद है।',
      tooShort: 'अस्थायी पासवर्ड कम से कम 10 अक्षरों का होना चाहिए।',
      never: 'कभी नहीं',
      you: 'आप',
    },
  }[lang];

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (tempPwInput.length < 10) {
      setError(c.tooShort);
      return;
    }
    setAdding(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role, password: tempPwInput }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        if (data.error === 'duplicate_email') setError(c.duplicateEmail);
        else if (data.error === 'password_too_short') setError(c.tooShort);
        else setError('Could not create admin.');
        return;
      }
      setOneTimeSecret({ email: email.trim().toLowerCase(), password: tempPwInput });
      setEmail('');
      setTempPwInput('');
      setRole('admin');
      setShowAdd(false);
      showToast(c.addedOk);
      router.refresh();
    } finally {
      setAdding(false);
    }
  }

  async function handleResetPassword(user: AdminUser) {
    setBusyId(user.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset_password' }),
      });
      const data = (await res.json().catch(() => ({}))) as { temp_password?: string };
      if (!res.ok || !data.temp_password) {
        showToast('Error resetting password', 'error');
        return;
      }
      setCopied(false);
      setOneTimeSecret({ email: user.email, password: data.temp_password });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(user: AdminUser) {
    setBusyId(user.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !user.is_active }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        if (data.error === 'last_super_admin') setError(c.lastSuperAdmin);
        else showToast('Could not update user', 'error');
        return;
      }
      showToast(c.updatedOk);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopy() {
    if (!oneTimeSecret) return;
    await navigator.clipboard.writeText(oneTimeSecret.password);
    setCopied(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {c.title}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">{c.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAdd((v) => !v);
            setError(null);
          }}
          className={showAdd ? 'gym-btn-secondary px-4 py-2 text-sm' : 'gym-btn-primary px-4 py-2 text-sm'}
        >
          {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAdd ? 'Close' : c.addBtn}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {oneTimeSecret && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-amber-950">{c.secretTitle}</h2>
              <p className="mt-1 text-xs text-amber-900">
                {c.secretNote.replace('{email}', oneTimeSecret.email)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOneTimeSecret(null)}
              className="rounded-lg p-1 text-amber-700 hover:bg-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="rounded-xl border border-amber-300 bg-white px-4 py-2 font-mono text-sm font-bold text-slate-900">
              {oneTimeSecret.password}
            </code>
            <button type="button" onClick={handleCopy} className="gym-btn-secondary px-3 py-2 text-xs">
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? c.copied : c.copy}
            </button>
          </div>
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleAdd} className="gym-card grid gap-4 p-5 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">{c.email}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="gym-input mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">{c.role}</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
              className="gym-input mt-1"
            >
              <option value="admin">{c.admin}</option>
              <option value="super_admin">{c.superAdmin}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">{c.tempPassword}</label>
            <input
              type="text"
              required
              minLength={10}
              value={tempPwInput}
              onChange={(e) => setTempPwInput(e.target.value)}
              className="gym-input mt-1 font-mono"
            />
          </div>
          <div className="sm:col-span-4">
            <button type="submit" disabled={adding} className="gym-btn-primary px-5 py-2 text-sm">
              {adding ? c.creating : c.create}
            </button>
          </div>
        </form>
      )}

      <div className="gym-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3.5 font-semibold">{c.colEmail}</th>
                <th className="px-4 py-3.5 font-semibold">{c.colRole}</th>
                <th className="px-4 py-3.5 font-semibold">{c.colStatus}</th>
                <th className="px-4 py-3.5 font-semibold">{c.colLastLogin}</th>
                <th className="px-4 py-3.5 text-right font-semibold">{c.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {users.map((user) => {
                const isSelf = String(user.id) === currentAdminId;
                return (
                  <tr key={user.id} className={user.is_active ? 'hover:bg-slate-50' : 'bg-slate-50/70 opacity-75'}>
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      {user.email}{' '}
                      {isSelf && <AccentBadge tone="blue">{c.you}</AccentBadge>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      {user.role === 'super_admin' ? (
                        <AccentBadge tone="purple">
                          <ShieldCheck className="h-3 w-3" />
                          {c.superAdmin}
                        </AccentBadge>
                      ) : (
                        <AccentBadge tone="blue">{c.admin}</AccentBadge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        <AccentBadge tone={user.is_active ? 'green' : 'gray'}>
                          {user.is_active ? c.active : c.disabled}
                        </AccentBadge>
                        {user.must_change_password && (
                          <AccentBadge tone="amber">{c.mustChange}</AccentBadge>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                      {user.last_login_at ? formatDateTimeIST(user.last_login_at, lang) : c.never}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {!isSelf && (
                          <button
                            type="button"
                            disabled={busyId === user.id}
                            onClick={() => handleResetPassword(user)}
                            className="gym-btn-secondary min-h-[34px] px-2.5 py-1 text-xs"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            {c.resetPw}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === user.id}
                          onClick={() => handleToggleActive(user)}
                          className={
                            user.is_active
                              ? 'gym-btn-danger min-h-[34px] px-2.5 py-1 text-xs'
                              : 'gym-btn-primary min-h-[34px] px-2.5 py-1 text-xs'
                          }
                        >
                          {user.is_active ? (
                            <UserMinus className="h-3.5 w-3.5" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5" />
                          )}
                          {user.is_active ? c.disable : c.enable}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
