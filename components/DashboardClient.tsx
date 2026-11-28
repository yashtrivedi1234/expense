'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import MetricCard from './MetricCard';
import { fmt, MONTHS, DAD_TOTAL, DI_TOTAL, PLANNED_DEBT } from '@/lib/calc';
import type { ComputedMonth, FriendDue } from '@/lib/calc';

interface Props {
  months: ComputedMonth[];
  initialMonth: number;
  totalPaid: number;
  pct: number;
  friends: FriendDue[];
}

function monthsRemainingFor(balance: number, monthlyPayment: number): number {
  if (balance <= 0 || monthlyPayment <= 0) return 0;
  return Math.ceil(balance / monthlyPayment);
}

function fmtDate(d: string) {
  if (!d) return '';
  const dt = new Date(d);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });
}

export default function DashboardClient({ months, initialMonth, totalPaid, pct, friends }: Props) {
  const [current, setCurrent] = useState(initialMonth);
  const m = months[current - 1];
  const totalDebt = DAD_TOTAL + DI_TOTAL;

  const avgMonthly = PLANNED_DEBT.reduce((a, b) => a + b, 0) / PLANNED_DEBT.length;
  const dadMonthsLeft = monthsRemainingFor(m.dadBalance, avgMonthly / 2);
  const diMonthsLeft  = monthsRemainingFor(m.diBalance,  avgMonthly / 2);

  const pendingGave = friends.filter(f => f.type === 'gave' && f.amount - f.amount_returned > 0);
  const pendingOwe  = friends.filter(f => f.type === 'owe'  && f.amount - f.amount_returned > 0);
  const totalOwedToMe = pendingGave.reduce((s, f) => s + f.amount - f.amount_returned, 0);
  const totalIOwe     = pendingOwe.reduce((s, f) => s + f.amount - f.amount_returned, 0);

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

      {/* Debt Balance + Months Remaining */}
      <div>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Debt Balance</h2>
        <div className="grid grid-cols-2 gap-2.5 mb-2.5">
          <div className="glass rounded-2xl p-3.5">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Dad</div>
            <div className="text-lg font-bold text-orange-600 mt-0.5">{fmt(m.dadBalance, true)}</div>
            <div className="text-xs text-slate-400 mt-0.5">
              {m.dadBalance === 0 ? '✓ Cleared!' : `~${dadMonthsLeft} months left`}
            </div>
          </div>
          <div className="glass rounded-2xl p-3.5">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Di</div>
            <div className="text-lg font-bold text-orange-600 mt-0.5">{fmt(m.diBalance, true)}</div>
            <div className="text-xs text-slate-400 mt-0.5">
              {m.diBalance === 0 ? '✓ Cleared!' : `~${diMonthsLeft} months left`}
            </div>
          </div>
        </div>
        <div className="glass rounded-2xl p-3.5 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Total Remaining</div>
            <div className="text-lg font-bold text-red-600 mt-0.5">{fmt(m.totalDebtBalance, true)}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400">Est. clearance</div>
            <div className="text-sm font-bold text-slate-600">
              {m.totalDebtBalance === 0 ? 'Done!' : `~${Math.max(dadMonthsLeft, diMonthsLeft)} months`}
            </div>
          </div>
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

      {/* Friend money summary */}
      {(totalOwedToMe > 0 || totalIOwe > 0) && (
        <div className="grid grid-cols-2 gap-2.5">
          {totalOwedToMe > 0 && (
            <div className="glass rounded-2xl p-3.5">
              <div className="flex items-center gap-1 text-[10px] text-slate-500 uppercase tracking-widest font-semibold">
                <ArrowUpRight size={11} className="text-blue-500" /> They Owe Me
              </div>
              <div className="text-base font-bold text-blue-600 mt-0.5">{fmt(totalOwedToMe, true)}</div>
              <div className="text-xs text-slate-400">{pendingGave.length} pending</div>
            </div>
          )}
          {totalIOwe > 0 && (
            <div className="glass rounded-2xl p-3.5">
              <div className="flex items-center gap-1 text-[10px] text-slate-500 uppercase tracking-widest font-semibold">
                <ArrowDownLeft size={11} className="text-red-500" /> I Owe
              </div>
              <div className="text-base font-bold text-red-600 mt-0.5">{fmt(totalIOwe, true)}</div>
              <div className="text-xs text-slate-400">{pendingOwe.length} pending</div>
            </div>
          )}
        </div>
      )}

      {/* Friend transaction log */}
      {friends.length > 0 && (
        <div className="glass rounded-2xl p-4">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Money Log</h3>
          <div className="space-y-3">
            {friends.map(f => {
              const pending = f.amount - f.amount_returned;
              const isGave = f.type === 'gave';
              return (
                <div key={f.id} className="flex items-start gap-3">
                  <div className={`mt-0.5 rounded-full p-1 shrink-0 ${isGave ? 'bg-blue-50 text-blue-500' : 'bg-red-50 text-red-500'}`}>
                    {isGave ? <ArrowUpRight size={12} /> : <ArrowDownLeft size={12} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">{f.name}</span>
                      <span className={`text-sm font-bold shrink-0 ${isGave ? 'text-blue-600' : 'text-red-600'}`}>
                        {isGave ? '+' : '-'}{fmt(f.amount, true)}
                      </span>
                    </div>
                    {f.reason && (
                      <div className="text-xs text-slate-600 mt-0.5 truncate">{f.reason}</div>
                    )}
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-slate-400">{fmtDate(f.transaction_date)}</span>
                      {pending > 0 && (
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${isGave ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-red-600'}`}>
                          {fmt(pending, true)} pending
                        </span>
                      )}
                      {pending === 0 && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600">Settled</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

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
