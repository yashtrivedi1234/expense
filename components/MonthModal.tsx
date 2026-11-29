'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import type { ComputedMonth } from '@/lib/calc';
import {
  fmt, EST_RENT, EST_FOOD, MIN_BUFFER, MONTH_NAMES,
  MOBILE_RECHARGE_BORROWED_FROM_DAD, MOBILE_RECHARGE_BORROW_MONTH_INDEX,
  ELECTRICITY_RATE_PER_UNIT, DEFERRED_RENT_ELECTRICITY_MONTH_INDEX,
} from '@/lib/calc';

interface Props {
  month: ComputedMonth;
  onClose: () => void;
}

type FormData = {
  other_income: number;
  actual_debt_paid: number;
  rent: number;
  deferred_rent: number;
  food: number;
  electricity: number;
  electricity_units: number | null;
  deferred_electricity: number;
  deferred_electricity_units: number | null;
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
    rent:            month.hasEntry ? month.rent + month.deferredRent : EST_RENT + month.deferredRent,
    deferred_rent:   0,
    food:            month.hasEntry ? month.food        : EST_FOOD,
    electricity:     month.electricity,
    electricity_units: month.electricityUnits,
    deferred_electricity: month.deferredElectricity,
    deferred_electricity_units: month.deferredElectricityUnits,
    mobile:          month.mobile,
    other_expense:   month.hasEntry ? month.otherExpense  : month.suggestedMisc,
    actual_ef:       month.hasEntry ? month.actualEF      : month.suggestedEF,
    actual_savings:  month.hasEntry ? month.actualSavings : month.suggestedSavings,
  });
  const [saving, setSaving] = useState(false);

  const set = (k: keyof FormData, v: string) => {
    if (k === 'electricity_units' || k === 'deferred_electricity_units') {
      const units = v === '' ? null : Math.max(0, parseInt(v, 10) || 0);
      const amountKey = k === 'electricity_units' ? 'electricity' : 'deferred_electricity';
      setForm(f => ({ ...f, [k]: units, [amountKey]: units === null && f[k] === null ? f[amountKey] : 0 }));
      return;
    }
    setForm(f => ({ ...f, [k]: parseInt(v, 10) || 0 }));
  };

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

  const electricityBill = form.electricity_units === null
    ? form.electricity
    : form.electricity_units * ELECTRICITY_RATE_PER_UNIT;
  const deferredElectricityBill = form.deferred_electricity_units === null
    ? form.deferred_electricity
    : form.deferred_electricity_units * ELECTRICITY_RATE_PER_UNIT;
  const totalExpenses = form.rent + form.deferred_rent + form.food + electricityBill + deferredElectricityBill + form.mobile + form.other_expense;
  const net = month.plannedSalary + form.other_income - form.actual_debt_paid - month.totalEMIs - totalExpenses;

  // Financial advisor: use sustainable debt (capped to leave MIN_BUFFER)
  const rentEst  = form.rent  || EST_RENT;
  const foodEst  = form.food  || EST_FOOD;
  const maxAffordableDebt = Math.max(
    0,
    month.plannedSalary + form.other_income - rentEst - form.deferred_rent - foodEst -
      electricityBill - deferredElectricityBill - form.mobile - month.totalEMIs - MIN_BUFFER
  );
  const recommendedDebt = Math.min(month.plannedDebt, maxAffordableDebt);
  const sustainableDebt = Math.min(form.actual_debt_paid, maxAffordableDebt);
  const afterBasics = month.plannedSalary + form.other_income - sustainableDebt - rentEst - form.deferred_rent - foodEst - electricityBill - deferredElectricityBill - form.mobile - month.totalEMIs;
  const afterAll    = Math.max(0, afterBasics - form.other_expense);
  const hintMisc    = afterAll > 0 ? Math.floor(afterAll * 0.40) : 0;
  const hintEF      = afterAll > 0 ? Math.floor(afterAll * 0.30) : 0;
  const hintSavings = afterAll > 0 ? afterAll - hintMisc - hintEF : 0;
  const isDeferredPaymentMonth = month.monthIndex === DEFERRED_RENT_ELECTRICITY_MONTH_INDEX;
  const electricityCycleNote = isDeferredPaymentMonth
    ? 'Dec 10: December rent + Nov 26 electricity bill. Dec 26: January rent + 26 Nov–26 Dec electricity bill.'
    : month.salaryMonthName
      ? `Electricity for 26 ${month.salaryMonthName}–26 ${month.monthName} is due on 26 ${month.monthName}, with rent.`
      : `Electricity bill is due on 26 ${month.monthName}, with rent.`;

  const fields: { key: keyof FormData; label: string }[] = [
    { key: 'other_income',    label: 'Other Income' },
    { key: 'actual_debt_paid', label: 'Debt Paid' },
    { key: 'rent',            label: isDeferredPaymentMonth ? 'Room Rent (December total; Dec 10 + Dec 26)' : `Room Rent (${month.expenseMonthName}, due 26 ${month.monthName})` },
    { key: 'food',            label: `Food (${month.expenseMonthName})` },
    ...(isDeferredPaymentMonth ? [{ key: 'deferred_electricity_units' as const, label: 'Nov 26 bill units (pay Dec 10, ₹8/unit)' }] : []),
    { key: 'electricity_units', label: `26 ${month.salaryMonthName ?? 'previous month'}–26 ${month.monthName} units (₹8/unit)` },
    { key: 'mobile',          label: 'Mobile Recharge (cash only)' },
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
              Salary: {fmt(month.plannedSalary)}{month.salaryMonthName ? ` · ${month.salaryMonthName} salary received 15 ${month.monthName}` : ''}{month.totalEMIs > 0 ? ` · EMI: ${fmt(month.totalEMIs)}` : ''}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">Rent/food for {month.expenseMonthName} are paid this month. {electricityCycleNote}</p>
            {month.monthIndex >= MOBILE_RECHARGE_BORROW_MONTH_INDEX && <p className="text-[10px] text-slate-400">{fmt(MOBILE_RECHARGE_BORROWED_FROM_DAD)} 1-year recharge borrowed from Dad on 15 {MONTH_NAMES[MOBILE_RECHARGE_BORROW_MONTH_INDEX - 1]}; leave cash recharge at 0.</p>}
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
                min={key === 'electricity_units' || key === 'deferred_electricity_units' ? 0 : undefined}
                step={key === 'electricity_units' || key === 'deferred_electricity_units' ? 1 : undefined}
                value={key === 'electricity_units' ? form.electricity_units ?? '' : key === 'deferred_electricity_units' ? form.deferred_electricity_units ?? '' : form[key] || ''}
                onChange={e => set(key, e.target.value)}
                placeholder="0"
              />
              {key === 'electricity_units' && (
                <p className="text-[10px] text-slate-500 mt-1">
                  {form.electricity_units === null
                    ? form.electricity > 0 ? `Saved bill: ${fmt(form.electricity)} (units not recorded)` : `Enter units × ₹${ELECTRICITY_RATE_PER_UNIT}`
                    : `${form.electricity_units} units × ₹${ELECTRICITY_RATE_PER_UNIT} = ${fmt(electricityBill)}`}
                </p>
              )}
              {key === 'deferred_electricity_units' && (
                <p className="text-[10px] text-slate-500 mt-1">
                  {form.deferred_electricity_units === null
                    ? form.deferred_electricity > 0 ? `Saved bill: ${fmt(form.deferred_electricity)} (units not recorded)` : `Enter units × ₹${ELECTRICITY_RATE_PER_UNIT}`
                    : `${form.deferred_electricity_units} units × ₹${ELECTRICITY_RATE_PER_UNIT} = ${fmt(deferredElectricityBill)}`}
                </p>
              )}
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
          <p className="text-xs text-slate-600 mb-2">Suggested debt payment after entered bills: <strong>{fmt(recommendedDebt)}</strong></p>
          {afterBasics <= 0 ? (
            <p className="text-xs text-red-500">Deficit of {fmt(Math.abs(afterBasics))} after debt, EMIs, rent, food, electricity and mobile. Try reducing debt payment.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xs font-bold text-amber-600">{fmt(hintMisc)}</div>
                <div className="text-[10px] text-slate-400">Misc</div>
              </div>
              <div>
                <div className="text-xs font-bold text-blue-600">{fmt(hintEF)}</div>
                <div className="text-[10px] text-slate-400">Emergency</div>
              </div>
              <div>
                <div className="text-xs font-bold text-emerald-600">{fmt(hintSavings)}</div>
                <div className="text-[10px] text-slate-400">Savings</div>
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
