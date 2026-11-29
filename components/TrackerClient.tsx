'use client';
import { useState } from 'react';
import { CheckCircle, Circle, Edit3 } from 'lucide-react';
import MonthModal from './MonthModal';
import { fmt, EST_RENT, DEFERRED_RENT_ELECTRICITY_MONTH_INDEX } from '@/lib/calc';
import type { ComputedMonth } from '@/lib/calc';

export default function TrackerClient({ months }: { months: ComputedMonth[] }) {
  const [editing, setEditing] = useState<ComputedMonth | null>(null);

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold text-slate-900 pt-1">Monthly Tracker</h1>
      <p className="text-xs text-slate-500 -mt-2">Tap a month to enter actual values</p>

      {months.map(m => (
        <button
          key={m.monthIndex}
          onClick={() => setEditing(m)}
          className="w-full text-left glass rounded-2xl p-4 flex items-center gap-3 active:scale-[0.98] transition-transform hover:shadow-md">
          <div className={m.hasEntry ? 'text-emerald-500' : 'text-slate-300'}>
            {m.hasEntry ? <CheckCircle size={20} /> : <Circle size={20} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-slate-900">{m.monthName}</span>
              {m.loanEMIs.length > 0 && (
                <span className="text-[10px] bg-orange-100 text-orange-600 rounded-full px-2 py-0.5 font-semibold">EMI</span>
              )}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {m.hasEntry
                ? `Debt: ${fmt(m.actualDebtPaid)} · Expenses: ${fmt(m.totalExpenses)}${m.monthIndex === DEFERRED_RENT_ELECTRICITY_MONTH_INDEX ? ` · Room rent: ${fmt(m.rent + m.deferredRent)}` : ''}`
                : `Planned: ${fmt(m.plannedDebt)} · Salary: ${fmt(m.plannedSalary)}${m.salaryMonthName ? ` (${m.salaryMonthName})` : ''}${m.monthIndex === DEFERRED_RENT_ELECTRICITY_MONTH_INDEX ? ` · Room rent: ${fmt(EST_RENT + m.deferredRent)}` : ''}`}
            </div>
          </div>
          <div className="text-right">
            <div className={`text-sm font-bold ${m.hasEntry ? (m.unallocated >= 0 ? 'text-emerald-600' : 'text-red-600') : 'text-slate-400'}`}>
              {m.hasEntry ? fmt(m.unallocated) : fmt(m.netAvailable)}
            </div>
            <div className="text-[10px] text-slate-400">{m.hasEntry ? 'unallocated' : 'est. net'}</div>
          </div>
          <Edit3 size={14} className="text-slate-300 shrink-0" />
        </button>
      ))}

      {editing && <MonthModal month={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
