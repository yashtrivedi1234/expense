'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MetricCard from './MetricCard';
import { fmt, MONTHS, DAD_TOTAL, DI_TOTAL } from '@/lib/calc';
import type { ComputedMonth } from '@/lib/calc';

interface Props {
  months: ComputedMonth[];
  initialMonth: number;
  totalPaid: number;
  pct: number;
}

export default function DashboardClient({ months, initialMonth, totalPaid, pct }: Props) {
  const [current, setCurrent] = useState(initialMonth);
  const m = months[current - 1];
  const totalDebt = DAD_TOTAL + DI_TOTAL;

  const dadMonthsLeft = m.dadBalance > 0 ? Math.ceil(m.dadBalance / (m.plannedDebt / 2)) : 0;
  const diMonthsLeft  = m.diBalance > 0  ? Math.ceil(m.diBalance  / (m.plannedDebt / 2)) : 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {pct}% cleared · {totalDebt - totalPaid > 0 ? fmt(totalDebt - totalPaid, true) + ' remaining' : 'All paid! 🎉'}
          </p>
        </div>
        {/* Month selector */}
        <div className="flex items-center gap-2 glass rounded-2xl px-3 py-2">
          <button onClick={() => setCurrent(c => Math.max(1, c - 1))} disabled={current === 1} className="text-slate-400 disabled:opacity-30 p-0.5">
            <ChevronLeft size={16} />
          </button>
          <div className="text-center min-w-[60px]">
            <div className="text-sm font-bold text-blue-600">{m.monthName}</div>
            <div className="text-[10px] text-slate-400">M{current}/{MONTHS}</div>
          </div>
          <button onClick={() => setCurrent(c => Math.min(MONTHS, c + 1))} disabled={current === MONTHS} className="text-slate-400 disabled:opacity-30 p-0.5">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="glass rounded-2xl p-4">
        <div className="flex justify-between text-xs text-slate-500 mb-2">
          <span>Debt Cleared</span>
          <span className="font-bold text-blue-600">{pct}%</span>
        </div>
        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all" style={{ width: `${Math.max(pct, 1)}%` }} />
        </div>
        <div className="flex justify-between text-xs text-slate-400 mt-2">
          <span>Paid: {fmt(totalPaid, true)}</span>
          <span>Total: {fmt(totalDebt, true)}</span>
        </div>
      </div>

      {/* This Month */}
      <div>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">This Month</h2>
        <div className="grid grid-cols-3 gap-2.5">
          <MetricCard label="Salary" value={fmt(m.plannedSalary, true)} color="blue" />
          <MetricCard label="Debt Due" value={fmt(m.plannedDebt, true)} color="orange" />
          <MetricCard label="Net Left" value={fmt(m.netAvailable, true)} color={m.netAvailable >= 0 ? 'green' : 'red'} />
        </div>
      </div>

      {/* Debt Balance */}
      <div>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Debt Balance</h2>
        <div className="grid grid-cols-3 gap-2.5">
          <MetricCard label="Dad Remaining" value={fmt(m.dadBalance, true)} sub={dadMonthsLeft > 0 ? `~${dadMonthsLeft}m left` : 'Cleared!'} color={m.dadBalance === 0 ? 'green' : 'orange'} />
          <MetricCard label="Di Remaining"  value={fmt(m.diBalance, true)}  sub={diMonthsLeft  > 0 ? `~${diMonthsLeft}m left`  : 'Cleared!'} color={m.diBalance  === 0 ? 'green' : 'orange'} />
          <MetricCard label="Total Debt"    value={fmt(m.totalDebtBalance, true)} color={m.totalDebtBalance === 0 ? 'green' : 'red'} />
        </div>
      </div>

      {/* Actual entered data */}
      {m.hasEntry && (
        <div>
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Actual This Month</h2>
          <div className="grid grid-cols-3 gap-2.5">
            <MetricCard label="Debt Paid"   value={fmt(m.actualDebtPaid, true)} color="blue" />
            <MetricCard label="Expenses"    value={fmt(m.totalExpenses, true)}  color="orange" />
            <MetricCard label="Unallocated" value={fmt(m.unallocated, true)}    color={m.unallocated >= 0 ? 'green' : 'red'} />
          </div>
        </div>
      )}

      {/* EMIs */}
      {m.loanEMIs.length > 0 && (
        <div className="glass rounded-2xl p-4">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Loan EMIs This Month</h3>
          <div className="space-y-2">
            {m.loanEMIs.map(l => (
              <div key={l.loanId} className="flex justify-between text-sm">
                <span className="text-slate-600">{l.loanName}</span>
                <span className="font-bold text-orange-600">{fmt(l.emi, true)}</span>
              </div>
            ))}
            <div className="border-t border-slate-100 pt-2 flex justify-between text-sm font-bold">
              <span className="text-slate-700">Total EMIs</span>
              <span className="text-orange-600">{fmt(m.totalEMIs, true)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Suggested allocation */}
      <div className="glass rounded-2xl p-4">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Suggested Allocation</h3>
        <div className="space-y-2.5">
          <Row label="Emergency Fund" value={fmt(m.suggestedEF, true)}    color="text-amber-600" />
          <Row label="Savings"        value={fmt(m.suggestedSavings, true)} color="text-emerald-600" />
          <Row label="To Dad"         value={fmt(m.toDad || Math.floor(m.plannedDebt / 2), true)} color="text-blue-600" />
          <Row label="To Di"          value={fmt(m.toDi  || Math.ceil(m.plannedDebt / 2),  true)} color="text-blue-600" />
        </div>
      </div>

      <div className="h-2" />
    </div>
  );
}

function Row({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-sm text-slate-600">{label}</span>
      <span className={`text-sm font-bold ${color}`}>{value}</span>
    </div>
  );
}
