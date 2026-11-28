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
  const [returning, setReturning] = useState<{ id: number; val: number } | null>(null);

  const gave = friends.filter(f => f.type === 'gave');
  const owe = friends.filter(f => f.type === 'owe');
  const gaveBalance = gave.reduce((s, f) => s + f.amount - f.amount_returned, 0);
  const oweBalance = owe.reduce((s, f) => s + f.amount - f.amount_returned, 0);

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
        <h1 className="text-xl font-bold">Friends</h1>
        <button onClick={() => setAdding(true)} className="flex items-center gap-1 text-sm text-blue-400 font-semibold glass rounded-xl px-3 py-2">
          <Plus size={15} /> Add
        </button>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="glass rounded-2xl p-3.5">
          <div className="text-[10px] text-slate-400 uppercase tracking-widest">Maine Diya</div>
          <div className="text-lg font-bold text-blue-400 mt-0.5">{fmt(gaveBalance, true)}</div>
          <div className="text-xs text-slate-500">pending recovery</div>
        </div>
        <div className="glass rounded-2xl p-3.5">
          <div className="text-[10px] text-slate-400 uppercase tracking-widest">Mujhe Lena</div>
          <div className="text-lg font-bold text-red-400 mt-0.5">{fmt(oweBalance, true)}</div>
          <div className="text-xs text-slate-500">I owe them</div>
        </div>
      </div>

      {/* Add form */}
      {adding && (
        <div className="glass rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 p-1 glass rounded-xl">
            {(['gave', 'owe'] as const).map(t => (
              <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))}
                className={`py-2 rounded-lg text-sm font-semibold transition-colors ${form.type === t ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
                {t === 'gave' ? '↑ Maine Diya' : '↓ Mujhe Lena'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 uppercase tracking-wide mb-1 block">Name</label>
              <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Friend's name" />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 uppercase tracking-wide mb-1 block">Amount (₹)</label>
              <input type="number" value={form.amount || ''} onChange={e => setForm(f => ({ ...f, amount: parseInt(e.target.value) || 0 }))} placeholder="500" />
            </div>
          </div>
          <input type="text" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Notes (optional)" />
          <div className="flex gap-2">
            <button onClick={save} className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold">Save</button>
            <button onClick={() => setAdding(false)} className="px-4 py-2.5 rounded-xl glass text-sm text-slate-400">Cancel</button>
          </div>
        </div>
      )}

      {/* Maine Diya */}
      {gave.length > 0 && (
        <section>
          <h2 className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
            <ArrowUpRight size={14} className="text-blue-400" /> Maine Diya
          </h2>
          <div className="space-y-2">
            {gave.map(f => <FriendRow key={f.id} f={f} onDelete={del} onReturn={id => setReturning({ id, val: f.amount_returned })} returning={returning} onUpdateReturn={updateReturn} onCancelReturn={() => setReturning(null)} />)}
          </div>
        </section>
      )}

      {/* Mujhe Lena */}
      {owe.length > 0 && (
        <section>
          <h2 className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
            <ArrowDownLeft size={14} className="text-red-400" /> Mujhe Lena
          </h2>
          <div className="space-y-2">
            {owe.map(f => <FriendRow key={f.id} f={f} onDelete={del} onReturn={id => setReturning({ id, val: f.amount_returned })} returning={returning} onUpdateReturn={updateReturn} onCancelReturn={() => setReturning(null)} />)}
          </div>
        </section>
      )}

      {friends.length === 0 && !adding && (
        <p className="text-sm text-slate-500 text-center py-8">No entries yet</p>
      )}

      <div className="h-2" />
    </div>
  );
}

function FriendRow({ f, onDelete, onReturn, returning, onUpdateReturn, onCancelReturn }: {
  f: FriendDue;
  onDelete: (id: number) => void;
  onReturn: (id: number) => void;
  returning: { id: number; val: number } | null;
  onUpdateReturn: (id: number, v: number) => void;
  onCancelReturn: () => void;
}) {
  const pending = f.amount - f.amount_returned;
  const done = pending === 0;
  const isReturning = returning?.id === f.id;

  return (
    <div className={`glass rounded-2xl p-4 ${done ? 'opacity-60' : ''}`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">{f.name}</span>
            {done && <span className="text-[10px] bg-emerald-500/20 text-emerald-400 rounded-full px-2 py-0.5 font-semibold">Settled</span>}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">
            Total: {fmt(f.amount)} · Returned: {fmt(f.amount_returned)} · Pending: <span className={done ? 'text-emerald-400' : f.type === 'gave' ? 'text-blue-400' : 'text-red-400'}>{fmt(pending)}</span>
          </div>
          {f.notes && <div className="text-xs text-slate-500 mt-0.5">{f.notes}</div>}
        </div>
        <div className="flex gap-1">
          {!done && (
            <button onClick={() => onReturn(f.id)} className="text-xs text-blue-400 font-semibold p-2">
              Return
            </button>
          )}
          <button onClick={() => onDelete(f.id)} className="text-red-400/60 hover:text-red-400 p-2">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      {isReturning && (
        <div className="mt-3 flex gap-2">
          <input
            type="number"
            value={returning!.val || ''}
            onChange={e => { /* handled inline */ }}
            onInput={e => onReturn(f.id)}
            placeholder="Amount returned so far"
            className="flex-1"
            defaultValue={f.amount_returned}
            id={`ret-${f.id}`}
          />
          <button onClick={() => {
            const el = document.getElementById(`ret-${f.id}`) as HTMLInputElement;
            onUpdateReturn(f.id, parseInt(el?.value) || 0);
          }} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold">Save</button>
          <button onClick={onCancelReturn} className="px-3 py-2 rounded-xl glass text-sm text-slate-400">×</button>
        </div>
      )}
    </div>
  );
}
