'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import type { ComputedMonth } from '@/lib/calc';
import { fmt, EST_RENT, EST_FOOD, MIN_BUFFER } from '@/lib/calc';

interface Props {
  month: ComputedMonth;
  onClose: () => void;
}

type FormData = {
  other_income: number;
  actual_debt_paid: number;
  rent: number;
  food: number;
  electricity: number;
  mobile: number;
  other_expense: number;
  actual_ef: number;
  actual_savings: number;
};

export default function MonthModal({ month, onClose }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<FormData>({
    other_income:    month.otherIncome,
    actual_debt_paid: month.actualDebtPaid || month.plannedDebt,
    rent:            month.hasEntry ? month.rent        : 1950,
    food:            month.hasEntry ? month.food        : 3000,
    electricity:     month.electricity,
    mobile:          month.mobile,
    other_expense:   month.hasEntry ? month.otherExpense  : month.suggestedMisc,
    actual_ef:       month.hasEntry ? month.actualEF      : month.suggestedEF,
    actual_savings:  month.hasEntry ? month.actualSavings : month.suggestedSavings,
  });
  const [saving, setSaving] = useState(false);

  const set = (k: keyof FormData, v: string) =>
    setForm(f => ({ ...f, [k]: parseInt(v) || 0 }));

  async function save() {
    setSaving(true);
    await fetch(`/api/entries/${month.monthIndex}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    router.refresh();
    onClose();
  }

  const totalExpenses = form.rent + form.food + form.electricity + form.mobile + form.other_expense;
  const net = month.plannedSalary + form.other_income - form.actual_debt_paid - month.totalEMIs - totalExpenses;

  // Financial advisor: use sustainable debt (capped to leave MIN_BUFFER)
  const rentEst  = form.rent  || EST_RENT;
  const foodEst  = form.food  || EST_FOOD;
  const sustainableDebt = Math.min(
    form.actual_debt_paid,
    Math.max(0, month.plannedSalary - rentEst - foodEst - month.totalEMIs - MIN_BUFFER)
  );
  const afterBasics = month.plannedSalary - sustainableDebt - rentEst - foodEst - month.totalEMIs;
  const afterAll    = Math.max(0, afterBasics - form.electricity - form.mobile);
  const hintMisc    = afterAll > 0 ? Math.floor(afterAll * 0.40) : 0;
  const hintEF      = afterAll > 0 ? Math.floor(afterAll * 0.30) : 0;
  const hintSavings = afterAll > 0 ? afterAll - hintMisc - hintEF : 0;

  const fields: { key: keyof FormData; label: string }[] = [
    { key: 'other_income',    label: 'Other Income' },
    { key: 'actual_debt_paid', label: 'Debt Paid' },
    { key: 'rent',            label: 'Room Rent' },
    { key: 'food',            label: 'Food' },
    { key: 'electricity',     label: 'Electricity' },
    { key: 'mobile',          label: 'Mobile Recharge' },
    { key: 'other_expense',   label: 'Miscellaneous' },
    { key: 'actual_ef',       label: 'Emergency Fund' },
    { key: 'actual_savings',  label: 'Savings' },
  ];

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end z-50" onClick={onClose}>
      <div className="glass-strong rounded-t-3xl w-full max-w-lg mx-auto p-5 pb-8 max-h-[90dvh] overflow-y-auto"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{month.monthName}</h2>
            <p className="text-xs text-slate-500">
              Salary: {fmt(month.plannedSalary)}{month.totalEMIs > 0 ? ` · EMI: ${fmt(month.totalEMIs)}` : ''}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-400">
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-5">
          {fields.map(({ key, label }) => (
            <div key={key}>
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1 block">{label}</label>
              <input
                type="number"
                value={form[key] || ''}
                onChange={e => set(key, e.target.value)}
                placeholder="0"
              />
            </div>
          ))}
        </div>

        <div className="glass rounded-xl p-3 mb-3 flex justify-between items-center">
          <span className="text-sm text-slate-600 font-medium">Net Available</span>
          <span className={`text-base font-bold ${net >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt(net)}</span>
        </div>

        {/* Financial advisor hints */}
        <div className="glass rounded-xl p-3 mb-5">
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-2">Suggested Allocation</div>
          {afterBasics <= 0 ? (
            <p className="text-xs text-red-500">Deficit of {fmt(Math.abs(afterBasics))} after debt + rent + food. Try reducing debt payment.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xs font-bold text-amber-600">{fmt(hintMisc)}</div>
                <div className="text-[10px] text-slate-400">Misc (40%)</div>
              </div>
              <div>
                <div className="text-xs font-bold text-blue-600">{fmt(hintEF)}</div>
                <div className="text-[10px] text-slate-400">Emergency (30%)</div>
              </div>
              <div>
                <div className="text-xs font-bold text-emerald-600">{fmt(hintSavings)}</div>
                <div className="text-[10px] text-slate-400">Savings (30%)</div>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={save}
          disabled={saving}
          className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base transition-colors disabled:opacity-50">
          {saving ? 'Saving…' : 'Save Month'}
        </button>
      </div>
    </div>
  );
}
