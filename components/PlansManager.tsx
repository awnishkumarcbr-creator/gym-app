'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { CreditCard, Pencil, Plus } from 'lucide-react';
import { formatINR } from '@/lib/date';
import type { Plan } from '@/lib/types';
import { useLanguage } from './LanguageProvider';
import { useToast } from './ToastProvider';

export function PlansManager({ plans }: { plans: Plan[] }) {
  const { t } = useLanguage();
  const router = useRouter();
  const { showToast } = useToast();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [months, setMonths] = useState('1');
  const [fee, setFee] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEdit(plan: Plan) {
    setEditingId(plan.id);
    setName(plan.name);
    setMonths(String(plan.months));
    setFee(String(plan.fee));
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
      showToast(t.plansPage.planSaved);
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
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {t.plansPage.title}
        </h1>
        <p className="mt-0.5 text-sm text-slate-600">{t.plansPage.subtitle}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="gym-card p-5">
          <div className="flex items-center gap-2">
            {editingId ? (
              <Pencil className="h-4 w-4 text-emerald-600" />
            ) : (
              <Plus className="h-4 w-4 text-emerald-600" />
            )}
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? t.plansPage.editPlan : t.plansPage.addPlan}
            </h2>
          </div>

          {error && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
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
                className="gym-input mt-1"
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
                  className="gym-input mt-1"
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
                  className="gym-input mt-1"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="gym-btn-primary px-4 py-2.5 text-sm disabled:opacity-60"
              >
                {saving ? t.common.saving : t.common.save}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="gym-btn-secondary px-4 py-2.5 text-sm"
                >
                  {t.common.cancel}
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-2">
          {plans.length === 0 ? (
            <div className="gym-card flex flex-col items-center justify-center gap-2 border-dashed p-10 text-center">
              <CreditCard className="h-9 w-9 text-slate-300" />
              <p className="text-sm font-medium text-slate-500">{t.plansPage.empty}</p>
            </div>
          ) : (
            <div className="gym-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3.5 font-semibold">{t.plansPage.nameLabel}</th>
                      <th className="px-4 py-3.5 font-semibold">{t.plansPage.monthsLabel}</th>
                      <th className="px-4 py-3.5 text-right font-semibold">{t.plansPage.feeLabel}</th>
                      <th className="px-4 py-3.5 text-right font-semibold">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {plans.map((plan) => (
                      <tr key={plan.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3.5 font-semibold text-slate-900">{plan.name}</td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {plan.months}{' '}
                          {plan.months === 1 ? t.common.monthSingular : t.common.monthPlural}
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-emerald-700">
                          {formatINR(plan.fee)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => startEdit(plan)}
                            className="gym-btn-secondary min-h-[34px] px-3 py-1 text-xs"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            {t.common.edit}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
