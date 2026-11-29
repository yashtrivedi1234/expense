'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { fmt, calcEMI, MONTH_NAMES } from '@/lib/calc';
import type { SalaryTier, Loan } from '@/lib/calc';

export default function ConfigClient({ tiers, loans }: { tiers: SalaryTier[]; loans: Loan[] }) {
  const router = useRouter();

  const [newTier, setNewTier] = useState({ from_month_index: 1, monthly_salary: 0, notes: '' });
  const [newLoan, setNewLoan] = useState({ name: '', lender: '', principal: 0, annual_rate: 0, tenure_months: 1, start_month_index: 1, fixed_emi: 0 });
  const [fixedEmiMode, setFixedEmiMode] = useState(true);
  const [addingTier, setAddingTier] = useState(false);
  const [addingLoan, setAddingLoan] = useState(false);

  async function saveTier() {
    await fetch('/api/salary-tiers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newTier) });
    router.refresh();
    setAddingTier(false);
    setNewTier({ from_month_index: 1, monthly_salary: 0, notes: '' });
  }

  async function deleteTier(id: number) {
    await fetch(`/api/salary-tiers/${id}`, { method: 'DELETE' });
    router.refresh();
  }

  async function saveLoan() {
    const body = fixedEmiMode
      ? { name: newLoan.name, lender: newLoan.lender, principal: newLoan.fixed_emi * newLoan.tenure_months, annual_rate: 0, tenure_months: newLoan.tenure_months, start_month_index: newLoan.start_month_index, fixed_emi: newLoan.fixed_emi }
      : { ...newLoan, fixed_emi: null };
    await fetch('/api/loans', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    router.refresh();
    setAddingLoan(false);
    setNewLoan({ name: '', lender: '', principal: 0, annual_rate: 0, tenure_months: 1, start_month_index: 1, fixed_emi: 0 });
  }

  async function deleteLoan(id: number) {
    await fetch(`/api/loans/${id}`, { method: 'DELETE' });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900 pt-1">Configuration</h1>

      {/* Salary Tiers */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Salary Tiers</h2>
          <button onClick={() => setAddingTier(true)} className="flex items-center gap-1 text-xs text-blue-600 font-semibold">
            <Plus size={14} /> Add
          </button>
        </div>
        <div className="space-y-2">
          {tiers.map(t => (
            <div key={t.id} className="glass rounded-2xl p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-sm text-blue-600">{fmt(t.monthly_salary)}</div>
                <div className="text-xs text-slate-500">Earned from {MONTH_NAMES[t.from_month_index - 1]} · paid on 15th next month{t.notes ? ` · ${t.notes}` : ''}</div>
              </div>
              <button onClick={() => deleteTier(t.id)} className="text-red-400 hover:text-red-600 p-2">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        {addingTier && (
          <div className="glass rounded-2xl p-4 mt-2 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">Salary Earned From</label>
                <select value={newTier.from_month_index} onChange={e => setNewTier(t => ({ ...t, from_month_index: parseInt(e.target.value) }))}>
                  {MONTH_NAMES.map((n, i) => <option key={i} value={i + 1}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">Monthly Salary</label>
                <input type="number" value={newTier.monthly_salary || ''} onChange={e => setNewTier(t => ({ ...t, monthly_salary: parseInt(e.target.value) || 0 }))} placeholder="16000" />
              </div>
            </div>
            <input type="text" value={newTier.notes} onChange={e => setNewTier(t => ({ ...t, notes: e.target.value }))} placeholder="Notes (optional)" />
            <div className="flex gap-2">
              <button onClick={saveTier} className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold">Save</button>
              <button onClick={() => setAddingTier(false)} className="px-4 py-2.5 rounded-xl glass text-sm text-slate-600 border border-slate-200">Cancel</button>
            </div>
          </div>
        )}
      </section>

      {/* Loans */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Loans / EMIs</h2>
          <button onClick={() => setAddingLoan(true)} className="flex items-center gap-1 text-xs text-blue-600 font-semibold">
            <Plus size={14} /> Add
          </button>
        </div>
        <div className="space-y-2">
          {loans.map(l => {
            const emi = l.fixed_emi ?? calcEMI(l.principal, l.annual_rate, l.tenure_months);
            return (
              <div key={l.id} className="glass rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-slate-900">{l.name}{l.lender ? <span className="text-slate-400 font-normal text-xs"> · {l.lender}</span> : ''}</div>
                  <div className="text-xs text-slate-500">
                    {l.tenure_months}m · {l.fixed_emi ? 'fixed' : `${l.annual_rate}% · ${fmt(l.principal)}`}
                  </div>
                  <div className="text-xs text-orange-600 font-semibold mt-0.5">₹{emi}/mo · From {MONTH_NAMES[l.start_month_index - 1]}</div>
                </div>
                <button onClick={() => deleteLoan(l.id)} className="text-red-400 hover:text-red-600 p-2">
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
          {loans.length === 0 && !addingLoan && (
            <p className="text-sm text-slate-400 text-center py-4">No loans added yet</p>
          )}
        </div>
        {addingLoan && (
          <div className="glass rounded-2xl p-4 mt-2 space-y-3">
            {/* Mode toggle */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
              {(['fixed', 'calculated'] as const).map(m => (
                <button key={m} onClick={() => setFixedEmiMode(m === 'fixed')}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${(m === 'fixed') === fixedEmiMode ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}>
                  {m === 'fixed' ? 'App Loan (Fixed EMI)' : 'Bank Loan (Calculate)'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">Loan Name</label>
                <input type="text" value={newLoan.name} onChange={e => setNewLoan(l => ({ ...l, name: e.target.value }))} placeholder="True Balance" />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">App / Lender</label>
                <input type="text" value={newLoan.lender} onChange={e => setNewLoan(l => ({ ...l, lender: e.target.value }))} placeholder="mPocket" />
              </div>
              {fixedEmiMode ? (
                <div>
                  <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">EMI Amount (₹)</label>
                  <input type="number" value={newLoan.fixed_emi || ''} onChange={e => setNewLoan(l => ({ ...l, fixed_emi: parseInt(e.target.value) || 0 }))} placeholder="433" />
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">Principal (₹)</label>
                    <input type="number" value={newLoan.principal || ''} onChange={e => setNewLoan(l => ({ ...l, principal: parseInt(e.target.value) || 0 }))} placeholder="100000" />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">Annual Rate %</label>
                    <input type="number" value={newLoan.annual_rate || ''} onChange={e => setNewLoan(l => ({ ...l, annual_rate: parseFloat(e.target.value) || 0 }))} placeholder="12" />
                  </div>
                </>
              )}
              <div>
                <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">Months</label>
                <input type="number" value={newLoan.tenure_months || ''} onChange={e => setNewLoan(l => ({ ...l, tenure_months: parseInt(e.target.value) || 1 }))} placeholder="5" />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">Start Month</label>
                <select value={newLoan.start_month_index} onChange={e => setNewLoan(l => ({ ...l, start_month_index: parseInt(e.target.value) }))}>
                  {MONTH_NAMES.map((n, i) => <option key={i} value={i + 1}>{n}</option>)}
                </select>
              </div>
            </div>
            {fixedEmiMode && newLoan.fixed_emi > 0 && (
              <p className="text-xs text-orange-600 font-semibold">
                ₹{newLoan.fixed_emi}/month × {newLoan.tenure_months} months = ₹{newLoan.fixed_emi * newLoan.tenure_months} total
              </p>
            )}
            {!fixedEmiMode && newLoan.principal > 0 && (
              <p className="text-xs text-orange-600 font-semibold">
                EMI: {fmt(calcEMI(newLoan.principal, newLoan.annual_rate, newLoan.tenure_months))} / month
              </p>
            )}
            <div className="flex gap-2">
              <button onClick={saveLoan} className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold">Save Loan</button>
              <button onClick={() => setAddingLoan(false)} className="px-4 py-2.5 rounded-xl glass text-sm text-slate-600 border border-slate-200">Cancel</button>
            </div>
          </div>
        )}
      </section>

      <div className="h-2" />
    </div>
  );
}
