'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { formatINR } from '@/lib/date';
import type { Plan } from '@/lib/types';
import { useLanguage } from './LanguageProvider';

export function PlansManager({ plans }: { plans: Plan[] }) {
  const { t } = useLanguage();
  const router = useRouter();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [months, setMonths] = useState('1');
  const [fee, setFee] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function startEdit(plan: Plan) {
    setEditingId(plan.id);
    setName(plan.name);
    setMonths(String(plan.months));
    setFee(String(plan.fee));
    setNotice(null);
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setMonths('1');
    setFee('');
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);

    const url = editingId ? `/api/admin/plans/${editingId}` : '/api/admin/plans';
    const method = editingId ? 'PATCH' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, months, fee }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        errors?: Record<string, string>;
      };

      if (res.status === 409 && data.error === 'duplicate_name') {
        setError(t.plansPage.duplicateName);
        return;
      }
      if (!res.ok) {
        const firstKey = data.errors ? Object.values(data.errors)[0] : undefined;
        setError((firstKey && t.fieldErrors[firstKey]) || t.common.errorGeneric);
        return;
      }

      resetForm();
      setNotice(t.plansPage.planSaved);
      router.refresh();
    } catch {
      setError(t.common.errorGeneric);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.plansPage.title}</h1>
        <p className="text-sm text-slate-600">{t.plansPage.subtitle}</p>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? t.plansPage.editPlan : t.plansPage.addPlan}
          </h2>

          {error && (
            <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                {t.plansPage.nameLabel}
              </label>
              <input
                type="text"
                required
                placeholder={t.plansPage.namePlaceholder}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {t.plansPage.monthsLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  required
                  value={months}
                  onChange={(e) => setMonths(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {t.plansPage.feeLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? t.common.saving : t.common.save}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t.common.cancel}
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-2">
          {plans.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              {t.plansPage.empty}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">{t.plansPage.nameLabel}</th>
                    <th className="px-4 py-3 font-semibold">{t.plansPage.monthsLabel}</th>
                    <th className="px-4 py-3 text-right font-semibold">{t.plansPage.feeLabel}</th>
                    <th className="px-4 py-3 text-right font-semibold">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plans.map((plan) => (
                    <tr key={plan.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-900">{plan.name}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {plan.months}{' '}
                        {plan.months === 1 ? t.common.monthSingular : t.common.monthPlural}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatINR(plan.fee)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => startEdit(plan)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          {t.common.edit}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
