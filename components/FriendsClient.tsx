'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { fmt } from '@/lib/calc';
import type { FriendDue } from '@/lib/calc';

export default function FriendsClient({ friends }: { friends: FriendDue[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ type: 'gave' as 'gave' | 'owe', name: '', amount: 0, notes: '' });
  const [returning, setReturning] = useState<number | null>(null);

  const gave = friends.filter(f => f.type === 'gave');
  const owe  = friends.filter(f => f.type === 'owe');
  const gaveBalance = gave.reduce((s, f) => s + f.amount - f.amount_returned, 0);
  const oweBalance  = owe.reduce((s,  f) => s + f.amount - f.amount_returned, 0);

  async function save() {
    await fetch('/api/friends', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    router.refresh();
    setAdding(false);
    setForm({ type: 'gave', name: '', amount: 0, notes: '' });
  }

  async function del(id: number) {
    await fetch(`/api/friends/${id}`, { method: 'DELETE' });
    router.refresh();
  }

  async function updateReturn(id: number, amount_returned: number) {
    await fetch(`/api/friends/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount_returned }) });
    router.refresh();
    setReturning(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between pt-1">
        <h1 className="text-xl font-bold text-slate-900">Friends</h1>
        <button onClick={() => setAdding(true)} className="flex items-center gap-1 text-sm text-blue-600 font-semibold glass rounded-xl px-3 py-2">
          <Plus size={15} /> Add
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="glass rounded-2xl p-3.5">
          <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">I Gave</div>
          <div className="text-lg font-bold text-blue-600 mt-0.5">{fmt(gaveBalance, true)}</div>
          <div className="text-xs text-slate-400">pending recovery</div>
        </div>
        <div className="glass rounded-2xl p-3.5">
          <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">They Owe Me</div>
          <div className="text-lg font-bold text-red-600 mt-0.5">{fmt(oweBalance, true)}</div>
          <div className="text-xs text-slate-400">I owe them</div>
        </div>
      </div>

      {/* Add form */}
      {adding && (
        <div className="glass rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            {(['gave', 'owe'] as const).map(t => (
              <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))}
                className={`py-2 rounded-lg text-sm font-semibold transition-colors ${form.type === t ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}>
                {t === 'gave' ? '↑ I Gave' : '↓ They Owe Me'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">Name</label>
              <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Friend's name" />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 uppercase tracking-wide mb-1 block">Amount (₹)</label>
              <input type="number" value={form.amount || ''} onChange={e => setForm(f => ({ ...f, amount: parseInt(e.target.value) || 0 }))} placeholder="500" />
            </div>
          </div>
          <input type="text" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Notes (optional)" />
          <div className="flex gap-2">
            <button onClick={save} className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold">Save</button>
            <button onClick={() => setAdding(false)} className="px-4 py-2.5 rounded-xl glass text-sm text-slate-600 border border-slate-200">Cancel</button>
          </div>
        </div>
      )}

      {/* I Gave */}
      {gave.length > 0 && (
        <section>
          <h2 className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">
            <ArrowUpRight size={14} className="text-blue-500" /> I Gave
          </h2>
          <div className="space-y-2">
            {gave.map(f => (
              <FriendRow key={f.id} f={f} onDelete={del} isReturning={returning === f.id} onReturn={() => setReturning(f.id)} onUpdateReturn={updateReturn} onCancelReturn={() => setReturning(null)} />
            ))}
          </div>
        </section>
      )}

      {/* They Owe Me */}
      {owe.length > 0 && (
        <section>
          <h2 className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">
            <ArrowDownLeft size={14} className="text-red-500" /> They Owe Me
          </h2>
          <div className="space-y-2">
            {owe.map(f => (
              <FriendRow key={f.id} f={f} onDelete={del} isReturning={returning === f.id} onReturn={() => setReturning(f.id)} onUpdateReturn={updateReturn} onCancelReturn={() => setReturning(null)} />
            ))}
          </div>
        </section>
      )}

      {friends.length === 0 && !adding && (
        <p className="text-sm text-slate-400 text-center py-8">No entries yet</p>
      )}
      <div className="h-2" />
    </div>
  );
}

function FriendRow({ f, onDelete, isReturning, onReturn, onUpdateReturn, onCancelReturn }: {
  f: FriendDue;
  onDelete: (id: number) => void;
  isReturning: boolean;
  onReturn: () => void;
  onUpdateReturn: (id: number, v: number) => void;
  onCancelReturn: () => void;
}) {
  const [retVal, setRetVal] = useState(f.amount_returned);
  const pending = f.amount - f.amount_returned;
  const done = pending === 0;

  return (
    <div className={`glass rounded-2xl p-4 ${done ? 'opacity-60' : ''}`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-slate-900">{f.name}</span>
            {done && <span className="text-[10px] bg-emerald-100 text-emerald-600 rounded-full px-2 py-0.5 font-semibold">Settled</span>}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Total: {fmt(f.amount)} · Returned: {fmt(f.amount_returned)} ·{' '}
            Pending: <span className={done ? 'text-emerald-600' : f.type === 'gave' ? 'text-blue-600' : 'text-red-600'}>{fmt(pending)}</span>
          </div>
          {f.notes && <div className="text-xs text-slate-400 mt-0.5">{f.notes}</div>}
        </div>
        <div className="flex gap-1">
          {!done && <button onClick={onReturn} className="text-xs text-blue-600 font-semibold p-2">Return</button>}
          <button onClick={() => onDelete(f.id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={14} /></button>
        </div>
      </div>
      {isReturning && (
        <div className="mt-3 flex gap-2">
          <input type="number" value={retVal || ''} onChange={e => setRetVal(parseInt(e.target.value) || 0)} placeholder="Amount returned so far" className="flex-1" />
          <button onClick={() => onUpdateReturn(f.id, retVal)} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold">Save</button>
          <button onClick={onCancelReturn} className="px-3 py-2 rounded-xl bg-slate-100 text-sm text-slate-600">×</button>
        </div>
      )}
    </div>
  );
}
