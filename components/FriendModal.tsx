'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X, Trash2 } from 'lucide-react';
import { fmt } from '@/lib/calc';
import type { FriendDue } from '@/lib/calc';

interface AddProps { mode: 'add'; onClose: () => void; }
interface EditProps { mode: 'edit'; due: FriendDue; onClose: () => void; }
type Props = AddProps | EditProps;

export default function FriendModal(props: Props) {
  const router = useRouter();
  const isEdit = props.mode === 'edit';
  const due = isEdit ? props.due : null;

  const [type, setType]   = useState<'gave' | 'owe'>(due?.type ?? 'owe');
  const [name, setName]   = useState(due?.name ?? '');
  const [amount, setAmount] = useState(due?.amount ?? 0);
  const [reason, setReason] = useState(due?.reason ?? '');
  const [date, setDate]   = useState(
    due?.transaction_date
      ? new Date(due.transaction_date).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  );
  const [returned, setReturned] = useState(due?.amount_returned ?? 0);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const pending = isEdit ? (due!.amount - returned) : 0;

  async function save() {
    setSaving(true);
    if (isEdit) {
      await fetch(`/api/friends/${due!.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_returned: returned }),
      });
    } else {
      await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, name, amount, reason, transaction_date: date }),
      });
    }
    router.refresh();
    props.onClose();
  }

  async function remove() {
    if (!isEdit) return;
    setDeleting(true);
    await fetch(`/api/friends/${due!.id}`, { method: 'DELETE' });
    router.refresh();
    props.onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end z-50" onClick={props.onClose}>
      <div className="glass-strong rounded-t-3xl w-full max-w-lg mx-auto p-5 pb-8"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-slate-900">
            {isEdit ? `${due!.name}` : 'Add Due'}
          </h2>
          <div className="flex items-center gap-2">
            {isEdit && (
              <button onClick={remove} disabled={deleting}
                className="p-2 rounded-full hover:bg-red-50 text-red-400 disabled:opacity-50">
                <Trash2 size={18} />
              </button>
            )}
            <button onClick={props.onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-400">
              <X size={20} />
            </button>
          </div>
        </div>

        {isEdit ? (
          /* Settle mode: just update amount_returned */
          <div className="space-y-4">
            <div className="glass rounded-xl p-3 flex justify-between items-center">
              <span className="text-sm text-slate-600">
                {due!.type === 'gave' ? 'They owe you' : 'You owe'}: {fmt(due!.amount)}
              </span>
              <span className={`text-sm font-bold ${pending > 0 ? (due!.type === 'gave' ? 'text-blue-600' : 'text-red-600') : 'text-emerald-600'}`}>
                {pending > 0 ? `${fmt(pending)} pending` : '✓ Settled'}
              </span>
            </div>
            {due!.reason && <p className="text-xs text-slate-500 px-1">{due!.reason}</p>}
            <div>
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1 block">
                Amount Returned / Settled
              </label>
              <input
                type="number"
                value={returned || ''}
                onChange={e => setReturned(parseInt(e.target.value) || 0)}
                placeholder="0"
                max={due!.amount}
              />
            </div>
          </div>
        ) : (
          /* Add mode */
          <div className="space-y-4">
            {/* Type toggle */}
            <div className="grid grid-cols-2 gap-2">
              {(['owe', 'gave'] as const).map(t => (
                <button key={t}
                  onClick={() => setType(t)}
                  className={`py-2.5 rounded-2xl text-sm font-bold transition-colors ${
                    type === t
                      ? t === 'owe' ? 'bg-red-500 text-white' : 'bg-blue-500 text-white'
                      : 'glass text-slate-500'
                  }`}>
                  {t === 'owe' ? 'I Owe' : 'They Owe Me'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Friend's name" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Amount (₹)</label>
                <input type="number" value={amount || ''} onChange={e => setAmount(parseInt(e.target.value) || 0)} placeholder="0" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Reason</label>
                <input type="text" value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. PUBG friend" />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Date</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </div>
            </div>
          </div>
        )}

        <button
          onClick={save}
          disabled={saving || (!isEdit && (!name || !amount))}
          className="w-full mt-5 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base transition-colors disabled:opacity-50">
          {saving ? 'Saving…' : isEdit ? 'Update' : 'Add'}
        </button>
      </div>
    </div>
  );
}
