'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownLeft, ChevronDown, ChevronUp, Pencil } from 'lucide-react';
import MetricCard from './MetricCard';
import MonthModal from './MonthModal';
import FriendModal from './FriendModal';
import { fmt, MONTHS, DAD_TOTAL, DI_TOTAL, DEBT_RATIO, EST_RENT, EST_FOOD } from '@/lib/calc';
import type { ComputedMonth, FriendDue } from '@/lib/calc';

interface Props {
  months: ComputedMonth[];
  initialMonth: number;
  totalPaid: number;
  pct: number;
  friends: FriendDue[];
}

function fmtDate(d: string) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });
}

function pct(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export default function DashboardClient({ months, initialMonth, totalPaid, pct: pctProp, friends }: Props) {
  const [current, setCurrent] = useState(initialMonth);
  const [editMonth, setEditMonth] = useState<ComputedMonth | null>(null);
  const [showClearBreakdown, setShowClearBreakdown] = useState(false);
  const [friendModal, setFriendModal] = useState<{ mode: 'add' } | { mode: 'edit'; due: FriendDue } | null>(null);
  const m = months[current - 1];
  const totalDebt = DAD_TOTAL + DI_TOTAL;

  // Find projected clearance month (first month where both balances hit 0)
  const clearanceMonth = months.find(mo => mo.totalDebtBalance === 0);

  const pendingGave = friends.filter(f => f.type === 'gave' && f.amount - f.amount_returned > 0);
  const pendingOwe  = friends.filter(f => f.type === 'owe'  && f.amount - f.amount_returned > 0);
  const totalOwedToMe = pendingGave.reduce((s, f) => s + f.amount - f.amount_returned, 0);
  const totalIOwe     = pendingOwe.reduce((s, f) => s + f.amount - f.amount_returned, 0);

  // Salary breakdown for selected month
  // For non-entered months use estimates so the bar and free amount are realistic
  const isEstimate = !m.hasEntry;

  // Use totalIncome (salary + otherIncome) so bar/free amounts match netAvailable
  const salary   = m.totalIncome;
  const debtAmount = m.hasEntry ? m.actualDebtPaid : m.plannedDebt;
  const rentAmt  = m.hasEntry ? m.rent        : EST_RENT;
  const foodAmt  = m.hasEntry ? m.food        : EST_FOOD;
  const elecAmt  = m.hasEntry ? m.electricity : 0;
  const mobAmt   = m.hasEntry ? m.mobile      : 0;
  const otherAmt = m.hasEntry ? m.otherExpense : 0;
  const emiAmt   = m.totalEMIs;
  const expTotal = rentAmt + foodAmt + elecAmt + mobAmt + otherAmt + emiAmt;
  const freeAmt  = Math.max(0, salary - debtAmount - expTotal);

  // Bar segments (% of salary) — must sum to 100
  const debtPct = pct(debtAmount, salary);
  const expPct  = pct(expTotal, salary);
  const freePct = Math.max(0, 100 - debtPct - expPct);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {pctProp}% cleared · {totalDebt - totalPaid > 0 ? fmt(totalDebt - totalPaid) + ' remaining' : 'All paid! 🎉'}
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
          <span className="font-bold text-blue-600">{pctProp}%</span>
        </div>
        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all" style={{ width: `${Math.max(pctProp, 1)}%` }} />
        </div>
        <div className="flex justify-between text-xs text-slate-400 mt-2">
          <span>Paid: {fmt(totalPaid)}</span>
          {clearanceMonth && (
            <span className="text-emerald-600 font-semibold">Clears by {clearanceMonth.monthName}</span>
          )}
          <span>Total: {fmt(totalDebt)}</span>
        </div>
      </div>

      {/* Salary breakdown — WHERE YOUR MONEY GOES */}
      <div className="glass rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Salary Breakdown</h3>
          <span className="text-sm font-bold text-slate-900">{fmt(salary)}</span>
        </div>

        {/* Stacked bar */}
        <div className="flex h-3 rounded-full overflow-hidden mb-3 gap-0.5">
          {debtPct > 0 && <div className="bg-orange-400 rounded-l-full" style={{ width: `${debtPct}%` }} />}
          {expPct > 0 && <div className="bg-blue-400" style={{ width: `${expPct}%` }} />}
          {freePct > 0 && <div className="bg-emerald-400 rounded-r-full flex-1" />}
        </div>

        {/* Legend + rows */}
        <div className="space-y-1.5">
          <BreakRow dot="bg-orange-400" label="Debt → Dad + Di" amount={debtAmount} salary={salary}
            sub={`${Math.round(DEBT_RATIO * 100)}% · Dad ${fmt(m.toDad)} / Di ${fmt(m.toDi)}`} />
          {emiAmt > 0 && <BreakRow dot="bg-purple-400" label="Loan EMIs" amount={emiAmt} salary={salary} />}
          <BreakRow dot="bg-blue-400" label="Rent" amount={rentAmt} salary={salary} sub={isEstimate ? 'est.' : undefined} />
          <BreakRow dot="bg-sky-400"  label="Food" amount={foodAmt} salary={salary} sub={isEstimate ? 'est.' : undefined} />
          {elecAmt > 0 && <BreakRow dot="bg-yellow-400" label="Electricity" amount={elecAmt} salary={salary} />}
          {mobAmt  > 0 && <BreakRow dot="bg-pink-400"   label="Mobile"      amount={mobAmt}  salary={salary} />}
          {otherAmt > 0 && <BreakRow dot="bg-slate-400" label="Misc"        amount={otherAmt} salary={salary} />}
          <div className="border-t border-slate-100 pt-1.5">
            <BreakRow dot="bg-emerald-400" label={isEstimate ? 'Free (est.)' : 'Free / Savings'} amount={freeAmt} salary={salary} bold />
          </div>
        </div>
      </div>

      {/* This Month */}
      <div>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">This Month</h2>
        <div className="grid grid-cols-3 gap-2.5">
          <MetricCard label="Salary" value={fmt(m.plannedSalary)} color="blue" />
          <MetricCard label={m.hasEntry ? 'Debt Paid' : 'Debt Due'} value={fmt(m.hasEntry ? m.actualDebtPaid : m.plannedDebt)} color="orange" />
          <MetricCard label="Net Left" value={fmt(m.netAvailable)} color={m.netAvailable >= 0 ? 'green' : 'red'} />
        </div>
      </div>

      {/* Debt Balance */}
      <div>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Debt Balance</h2>
        <div className="grid grid-cols-2 gap-2.5 mb-2.5">
          <div className="glass rounded-2xl p-3.5">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Dad</div>
            <div className="text-lg font-bold text-orange-600 mt-0.5">{fmt(m.dadBalance)}</div>
            <div className="text-xs text-slate-400 mt-0.5">
              {m.dadBalance === 0 ? '✓ Cleared!' : `Pay ${fmt(m.toDad)}/mo`}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">of {fmt(DAD_TOTAL)} total</div>
          </div>
          <div className="glass rounded-2xl p-3.5">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Di</div>
            <div className="text-lg font-bold text-orange-600 mt-0.5">{fmt(m.diBalance)}</div>
            <div className="text-xs text-slate-400 mt-0.5">
              {m.diBalance === 0 ? '✓ Cleared!' : `Pay ${fmt(m.toDi)}/mo`}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">of {fmt(DI_TOTAL)} total</div>
          </div>
        </div>
        <div className="glass rounded-2xl p-3.5 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Total Remaining</div>
            <div className="text-lg font-bold text-red-600 mt-0.5">{fmt(m.totalDebtBalance)}</div>
            <div className="text-[10px] text-slate-500 mt-1">of {fmt(totalDebt)} total</div>
          </div>
          {clearanceMonth && (
            <div className="text-right">
              <div className="text-[10px] text-slate-400">Projected clearance</div>
              <div className="text-sm font-bold text-emerald-600">{clearanceMonth.monthName}</div>
            </div>
          )}
        </div>
      </div>

      {/* Actual entered data */}
      {m.hasEntry && (
        <div>
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Actual This Month</h2>
          <div className="grid grid-cols-3 gap-2.5">
            <MetricCard label="Debt Paid"   value={fmt(m.actualDebtPaid)} color="blue" />
            <MetricCard label="Expenses"    value={fmt(m.totalExpenses)}  color="orange" />
            <MetricCard label="Unallocated" value={fmt(m.unallocated)}    color={m.unallocated >= 0 ? 'green' : 'red'} />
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
                <span className="font-bold text-orange-600">{fmt(l.emi)}</span>
              </div>
            ))}
            <div className="border-t border-slate-100 pt-2 flex justify-between text-sm font-bold">
              <span className="text-slate-700">Total EMIs</span>
              <span className="text-orange-600">{fmt(m.totalEMIs)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Financial Plan — where every rupee goes */}
      {(() => {
        const afterRec  = m.netAvailable;
        const hasBuffer = m.suggestedMisc > 0 || m.suggestedEF > 0 || m.suggestedSavings > 0;
        return (
          <div className="glass rounded-2xl p-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">
              Financial Plan {isEstimate && <span className="font-normal normal-case tracking-normal text-slate-400">· estimated</span>}
            </h3>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <span className="text-sm font-semibold text-slate-700">
                  Salary{m.otherIncome > 0 ? ' + Other' : ''}
                </span>
                <span className="text-sm font-bold text-slate-900">{fmt(m.totalIncome)}</span>
              </div>
              <PlanRow label="Debt → Dad + Di" amount={debtAmount} color="text-orange-600" />
              <PlanRow label={isEstimate ? 'Rent (est.)' : 'Rent'} amount={rentAmt} color="text-blue-600" />
              <PlanRow label={isEstimate ? 'Food (est.)' : 'Food'} amount={foodAmt} color="text-blue-600" />
              {emiAmt > 0 && <PlanRow label="Loan EMIs" amount={emiAmt} color="text-purple-600" />}
              {m.hasEntry && elecAmt > 0 && <PlanRow label="Electricity" amount={elecAmt} color="text-yellow-600" />}
              {m.hasEntry && mobAmt  > 0 && <PlanRow label="Mobile"      amount={mobAmt}  color="text-pink-600" />}
              {m.hasEntry && otherAmt > 0 && <PlanRow label="Miscellaneous" amount={otherAmt} color="text-slate-500" />}
              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <span className="text-sm font-semibold text-slate-700">Remaining</span>
                <span className={`text-sm font-bold ${afterRec >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {fmt(afterRec)}
                </span>
              </div>
              {m.hasEntry ? (
                /* Entered month: show actual allocation */
                (m.actualEF > 0 || m.actualSavings > 0) && (
                  <>
                    <div className="pt-1 border-t border-slate-100 text-[10px] text-slate-400 uppercase tracking-widest">Actual allocation</div>
                    {m.actualEF      > 0 && <PlanRow label="Emergency Fund" amount={m.actualEF}      color="text-blue-600"    indent />}
                    {m.actualSavings > 0 && <PlanRow label="Savings"        amount={m.actualSavings} color="text-emerald-600" indent />}
                  </>
                )
              ) : hasBuffer && (
                /* Projected month: show suggested allocation */
                <>
                  <div className="pt-1 border-t border-slate-100 text-[10px] text-slate-400 uppercase tracking-widest">Suggested allocation</div>
                  <PlanRow label="Miscellaneous (40%)" amount={m.suggestedMisc}     color="text-amber-600"   indent />
                  <PlanRow label="Emergency Fund (30%)" amount={m.suggestedEF}      color="text-blue-600"    indent />
                  <PlanRow label="Savings (30%)"        amount={m.suggestedSavings} color="text-emerald-600" indent />
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* Projected wealth at debt clearance */}
      {clearanceMonth && (() => {
        const upTo = clearanceMonth.monthIndex;
        const monthsUpTo = months.slice(0, upTo);
        const totalMisc    = monthsUpTo.reduce((s, mo) => s + (mo.hasEntry ? mo.otherExpense  : mo.suggestedMisc),    0);
        const totalEF      = monthsUpTo.reduce((s, mo) => s + (mo.hasEntry ? mo.actualEF      : mo.suggestedEF),      0);
        const totalSavings = monthsUpTo.reduce((s, mo) => s + (mo.hasEntry ? mo.actualSavings : mo.suggestedSavings), 0);
        return (
          <div className="glass rounded-2xl p-4">
            <button
              className="w-full flex items-center justify-between mb-3"
              onClick={() => setShowClearBreakdown(v => !v)}
            >
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">By Debt Clearance</h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-emerald-600 font-semibold">{clearanceMonth.monthName}</span>
                {showClearBreakdown ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
              </div>
            </button>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-amber-50 rounded-xl p-3 text-center">
                <div className="text-[10px] text-amber-500 uppercase tracking-widest font-semibold mb-1">Misc</div>
                <div className="text-sm font-bold text-amber-700">{fmt(totalMisc)}</div>
              </div>
              <div className="bg-blue-50 rounded-xl p-3 text-center">
                <div className="text-[10px] text-blue-500 uppercase tracking-widest font-semibold mb-1">Emerg. Fund</div>
                <div className="text-sm font-bold text-blue-700">{fmt(totalEF)}</div>
              </div>
              <div className="bg-emerald-50 rounded-xl p-3 text-center">
                <div className="text-[10px] text-emerald-500 uppercase tracking-widest font-semibold mb-1">Savings</div>
                <div className="text-sm font-bold text-emerald-700">{fmt(totalSavings)}</div>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 mt-2 text-center">projected if plan followed · uses actual where entered</p>

            {/* Per-month breakdown — tap any row to edit */}
            {showClearBreakdown && (
              <div className="mt-3 border-t border-slate-100 pt-3 space-y-1">
                <div className="grid grid-cols-4 gap-1 text-[10px] text-slate-400 uppercase tracking-widest font-semibold pb-1">
                  <span>Month</span>
                  <span className="text-right text-amber-500">Misc</span>
                  <span className="text-right text-blue-500">EF</span>
                  <span className="text-right text-emerald-500">Savings</span>
                </div>
                {monthsUpTo.map(mo => {
                  const misc = mo.hasEntry ? mo.otherExpense : mo.suggestedMisc;
                  const ef   = mo.hasEntry ? mo.actualEF     : mo.suggestedEF;
                  const sav  = mo.hasEntry ? mo.actualSavings : mo.suggestedSavings;
                  return (
                    <button
                      key={mo.monthIndex}
                      onClick={() => setEditMonth(mo)}
                      className="w-full grid grid-cols-4 gap-1 py-1.5 px-2 rounded-xl hover:bg-slate-50 active:bg-slate-100 text-left transition-colors"
                    >
                      <div className="flex items-center gap-1">
                        <span className={`text-xs font-semibold ${mo.hasEntry ? 'text-slate-800' : 'text-slate-400'}`}>
                          {mo.monthName.slice(0, 3)}
                        </span>
                        {mo.hasEntry && <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />}
                      </div>
                      <span className={`text-xs text-right ${mo.hasEntry ? 'font-bold text-amber-700' : 'text-slate-400'}`}>{fmt(misc)}</span>
                      <span className={`text-xs text-right ${mo.hasEntry ? 'font-bold text-blue-700' : 'text-slate-400'}`}>{fmt(ef)}</span>
                      <div className="flex items-center justify-end gap-1">
                        <span className={`text-xs ${mo.hasEntry ? 'font-bold text-emerald-700' : 'text-slate-400'}`}>{fmt(sav)}</span>
                        <Pencil size={9} className="text-slate-300 shrink-0" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Friend money summary */}
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Money Log</h2>
        <button
          onClick={() => setFriendModal({ mode: 'add' })}
          className="text-xs font-bold text-blue-600 glass px-3 py-1.5 rounded-xl">
          + Add
        </button>
      </div>
      {(totalOwedToMe > 0 || totalIOwe > 0) && (
        <div className="grid grid-cols-2 gap-2.5">
          {totalOwedToMe > 0 && (
            <div className="glass rounded-2xl p-3.5">
              <div className="flex items-center gap-1 text-[10px] text-slate-500 uppercase tracking-widest font-semibold">
                <ArrowUpRight size={11} className="text-blue-500" /> They Owe Me
              </div>
              <div className="text-base font-bold text-blue-600 mt-0.5">{fmt(totalOwedToMe)}</div>
              <div className="text-xs text-slate-400">{pendingGave.length} pending</div>
            </div>
          )}
          {totalIOwe > 0 && (
            <div className="glass rounded-2xl p-3.5">
              <div className="flex items-center gap-1 text-[10px] text-slate-500 uppercase tracking-widest font-semibold">
                <ArrowDownLeft size={11} className="text-red-500" /> I Owe
              </div>
              <div className="text-base font-bold text-red-600 mt-0.5">{fmt(totalIOwe)}</div>
              <div className="text-xs text-slate-400">{pendingOwe.length} pending</div>
            </div>
          )}
        </div>
      )}

      {/* Friend transaction log */}
      {friends.filter(f => f.amount - f.amount_returned > 0).length > 0 && (
        <div className="glass rounded-2xl p-4">
          <div className="space-y-1">
            {friends.filter(f => f.amount - f.amount_returned > 0).map(f => {
              const pending = f.amount - f.amount_returned;
              const isGave = f.type === 'gave';
              return (
                <button
                  key={f.id}
                  onClick={() => setFriendModal({ mode: 'edit', due: f })}
                  className="w-full flex items-start gap-3 py-2 px-1 rounded-xl hover:bg-slate-50 active:bg-slate-100 transition-colors text-left">
                  <div className={`mt-0.5 rounded-full p-1 shrink-0 ${isGave ? 'bg-blue-50 text-blue-500' : 'bg-red-50 text-red-500'}`}>
                    {isGave ? <ArrowUpRight size={12} /> : <ArrowDownLeft size={12} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">{f.name}</span>
                      <span className={`text-sm font-bold shrink-0 ${isGave ? 'text-blue-600' : 'text-red-600'}`}>
                        {isGave ? '+' : '-'}{fmt(f.amount)}
                      </span>
                    </div>
                    {f.reason && <div className="text-xs text-slate-600 mt-0.5 truncate">{f.reason}</div>}
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-slate-400">{fmtDate(f.transaction_date)}</span>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${isGave ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-red-600'}`}>
                        {fmt(pending)} pending
                      </span>
                      <span className="text-[10px] text-slate-300 ml-auto">tap to settle →</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="h-2" />

      {editMonth && (
        <MonthModal
          month={editMonth}
          onClose={() => setEditMonth(null)}
        />
      )}

      {friendModal && (
        friendModal.mode === 'add'
          ? <FriendModal mode="add" onClose={() => setFriendModal(null)} />
          : <FriendModal mode="edit" due={friendModal.due} onClose={() => setFriendModal(null)} />
      )}
    </div>
  );
}

function BreakRow({ dot, label, amount, salary, sub, bold }: {
  dot: string; label: string; amount: number; salary: number; sub?: string; bold?: boolean;
}) {
  const p = pct(amount, salary);
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 min-w-0">
        <div className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
        <div className="min-w-0">
          <span className={`text-sm ${bold ? 'font-bold text-slate-900' : 'text-slate-600'}`}>{label}</span>
          {sub && <span className="text-[10px] text-slate-400 ml-1.5">{sub}</span>}
        </div>
      </div>
      <div className="text-right shrink-0 ml-2">
        <span className={`text-sm ${bold ? 'font-bold text-emerald-600' : 'font-semibold text-slate-700'}`}>{fmt(amount)}</span>
        <span className="text-[10px] text-slate-400 ml-1">{p}%</span>
      </div>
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

function PlanRow({ label, amount, color, indent }: { label: string; amount: number; color: string; indent?: boolean }) {
  return (
    <div className={`flex justify-between items-center ${indent ? 'pl-3' : ''}`}>
      <span className={`text-sm ${indent ? 'text-slate-500' : 'text-slate-600'}`}>{label}</span>
      <span className={`text-sm font-semibold ${color}`}>- {fmt(amount)}</span>
    </div>
  );
}
