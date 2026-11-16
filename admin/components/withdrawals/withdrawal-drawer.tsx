'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Loader2, X } from 'lucide-react';
import { withdrawalsService } from '@/admin/services/withdrawals-service';
import type { WithdrawalDetail } from '@/admin/types/withdrawals';

const nf = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const inr = (n: number) => `₹${nf.format(n)}`;
const fmt = (v?: string | null) => {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d.getTime()) ? v : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const msg = (e: unknown, fb: string) => (e as { message?: string })?.message ?? fb;

function CopyRow({ label, value }: { label: string; value?: string | null }) {
  const [done, setDone] = useState(false);
  if (!value) return null;
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="truncate font-mono text-sm font-medium text-slate-900">{value}</p>
      </div>
      <button
        onClick={async () => {
          try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1200); } catch { /* clipboard blocked */ }
        }}
        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        aria-label={`Copy ${label}`}
      >
        {done ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function WithdrawalDrawer({ id, onClose, onChanged }: { id: string | null; onClose: () => void; onChanged: () => void }) {
  const [d, setD] = useState<WithdrawalDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'paid' | 'failed' | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try { setD(await withdrawalsService.detail(id)); setError(null); } catch (e) { setError(msg(e, 'Could not load withdrawal')); }
  }, [id]);

  useEffect(() => { setD(null); setMode(null); setText(''); setError(null); if (id) load(); }, [id, load]);

  if (!id) return null;
  const w = d?.withdrawal;
  const pending = w?.status === 'pending';

  const submit = async () => {
    if (!mode) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === 'paid') await withdrawalsService.markPaid(id, text.trim());
      else await withdrawalsService.markFailed(id, text.trim());
      setMode(null);
      setText('');
      await load();
      onChanged();
    } catch (e) {
      setError(msg(e, 'Action failed'));
      await load();
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const bankWarn = d && (d.kyc_status !== 'verified' || d.bank?.verification_status !== 'verified');

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">Withdrawal</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
          {!d ? (
            !error && <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
          ) : (
            <>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                <p className="text-xs text-slate-400">Pay this host</p>
                <p className="mt-1 text-3xl font-bold text-slate-900">{inr(w!.amount_to_pay)}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Requested {inr(w!.amount)} − platform fee {inr(w!.platform_fee)} · {fmt(w!.created_at)}
                </p>
                <span className={`mt-3 inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  w!.status === 'pending' ? 'border-amber-200 bg-amber-50 text-amber-700'
                  : w!.status === 'processed' ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-red-200 bg-red-50 text-red-600'}`}>
                  {w!.status === 'processed' ? 'paid' : w!.status}
                </span>
              </div>

              <div className="rounded-xl border border-slate-100 px-4 py-2">
                <p className="pt-2 text-xs font-medium text-slate-400">Host</p>
                <p className="text-sm font-semibold text-slate-900">{d.host.name || '—'}</p>
                <p className="text-xs text-slate-500">{d.host.phone} · earnings balance {inr(d.host.current_earnings)}</p>
                <p className="mt-2 pb-2 text-xs text-slate-500">KYC: <b className="capitalize">{(d.kyc_status ?? 'none').replace('_', ' ')}</b></p>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 px-4">
                <p className="pt-3 text-xs font-medium text-slate-400">Bank account</p>
                {d.bank ? (
                  <>
                    <CopyRow label="Account holder" value={d.bank.account_holder_name} />
                    <CopyRow label="Account number" value={d.bank.account_number} />
                    <CopyRow label="IFSC" value={d.bank.ifsc_code} />
                    <CopyRow label="Amount to send" value={String(w!.amount_to_pay)} />
                    <p className="py-2 text-xs text-slate-500">{d.bank.bank_name || 'Bank'} · verification: <b className="capitalize">{d.bank.verification_status.replace('_', ' ')}</b></p>
                  </>
                ) : (
                  <p className="py-3 text-sm text-slate-500">No bank details on file.</p>
                )}
              </div>

              {pending && bankWarn && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  KYC or bank details are not marked verified. Check the Host KYC page before paying.
                </div>
              )}

              {!pending && (
                <div className="rounded-xl border border-slate-100 px-4 py-3 text-sm">
                  {w!.status === 'processed' && <p>Paid on {fmt(w!.processed_at)}<br /><span className="text-xs text-slate-500">Reference: </span><span className="font-mono text-xs">{w!.payout_reference || '— (marked before references were recorded)'}</span></p>}
                  {w!.status === 'failed' && <p>Failed{w!.processed_at ? ` on ${fmt(w!.processed_at)}` : ''}<br /><span className="text-xs text-slate-500">Reason: {w!.failure_reason || '—'}</span></p>}
                </div>
              )}

              {d.ledger.length > 0 && (
                <div className="rounded-xl border border-slate-100 px-4 py-3">
                  <p className="mb-2 text-xs font-medium text-slate-400">Ledger</p>
                  <ul className="space-y-1.5 text-xs">
                    {d.ledger.map((t) => (
                      <li key={t.id} className="flex justify-between gap-2">
                        <span className="text-slate-600">{t.type.replace(/_/g, ' ').toLowerCase()} · {fmt(t.created_at)}</span>
                        <span className="font-semibold text-slate-800">{inr(t.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        {pending && d && (
          <div className="border-t border-slate-200 px-5 py-4">
            {mode ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-slate-900">
                  {mode === 'paid' ? `Confirm you sent ${inr(w!.amount_to_pay)}` : `Fail and refund ${inr(w!.amount)} to the host`}
                </p>
                <input
                  autoFocus
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={mode === 'paid' ? 64 : 500}
                  placeholder={mode === 'paid' ? 'Bank UTR / reference number' : 'Reason (shown to the host)'}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
                />
                <p className="text-xs text-slate-500">
                  {mode === 'paid' ? 'This cannot be undone. Only mark paid after the transfer has gone through.' : 'The earnings go back to the host immediately. This cannot be undone.'}
                </p>
                <div className="flex justify-end gap-2">
                  <button onClick={() => { setMode(null); setText(''); }} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">Cancel</button>
                  <button
                    onClick={submit}
                    disabled={busy || text.trim().length < (mode === 'paid' ? 4 : 3)}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${mode === 'paid' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}`}
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    {mode === 'paid' ? 'Mark as paid' : 'Fail & refund'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <button onClick={() => setMode('failed')} className="flex-1 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">Fail & refund</button>
                <button onClick={() => setMode('paid')} className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Mark as paid</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
