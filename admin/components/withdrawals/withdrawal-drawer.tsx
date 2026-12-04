'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Loader2, X } from 'lucide-react';
import { withdrawalsService } from '@/admin/services/withdrawals-service';
import type { WithdrawalDetail } from '@/admin/types/withdrawals';
import { labelOf } from '@/admin/lib/labels';
import { Avatar } from '@/admin/components/shared/bits';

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
  const [utr, setUtr] = useState('');
  const [proof, setProof] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [typedAmount, setTypedAmount] = useState('');
  const [notPaidBefore, setNotPaidBefore] = useState(false);
  const [notSent, setNotSent] = useState(false);
  const [viewProof, setViewProof] = useState<string | null>(null);

  const resetForm = () => {
    setMode(null); setText(''); setUtr(''); setProof(null); setTypedAmount(''); setNotPaidBefore(false); setNotSent(false);
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofPreview(null);
  };

  const pickProof = (f: File | null) => {
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProof(f);
    setProofPreview(f && f.type.startsWith('image/') ? URL.createObjectURL(f) : null);
  };

  const openProof = async () => {
    if (!id) return;
    try {
      const blob = await withdrawalsService.proof(id);
      const url = URL.createObjectURL(blob);
      if (blob.type === 'application/pdf') window.open(url, '_blank', 'noopener');
      else setViewProof(url);
    } catch (e) { setError(msg(e, 'Could not open the payment screenshot')); }
  };

  const load = useCallback(async () => {
    if (!id) return;
    try { setD(await withdrawalsService.detail(id)); setError(null); } catch (e) { setError(msg(e, 'Could not load withdrawal')); }
  }, [id]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setD(null); resetForm(); setError(null); setViewProof(null); if (id) load(); }, [id, load]);

  if (!id) return null;
  const w = d?.withdrawal;
  const pending = w?.status === 'pending';

  const submit = async () => {
    if (!mode) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === 'paid') await withdrawalsService.markPaid(id, { utr: utr.trim(), amount: Number(typedAmount), proof: proof! });
      else await withdrawalsService.markFailed(id, text.trim());
      resetForm();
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
              {/* Where this request is */}
              <ol className="flex items-center gap-2 text-xs font-medium">
                {(() => {
                  const st = w!.status;
                  const steps = [
                    { label: 'Requested', done: true, tone: 'bg-emerald-500' },
                    { label: st === 'failed' ? 'Failed and refunded' : 'Paid', done: st !== 'pending', tone: st === 'failed' ? 'bg-red-500' : 'bg-emerald-500' },
                  ];
                  return steps.map((x, i) => (
                    <li key={x.label} className="flex flex-1 items-center gap-2">
                      <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-full text-[0.7rem] text-[#fff] ${x.done ? x.tone : 'bg-slate-300'}`}>{i + 1}</span>
                      <span className={x.done ? 'text-slate-900' : 'text-slate-400'}>{x.label}{!x.done && ' (waiting)'}</span>
                      {i === 0 && <span className={`h-0.5 flex-1 rounded ${st === 'pending' ? 'bg-slate-200' : st === 'failed' ? 'bg-red-300' : 'bg-emerald-300'}`} />}
                    </li>
                  ));
                })()}
              </ol>

              {/* Amount breakdown */}
              <div className={`rounded-2xl p-5 ${w!.status === 'failed' ? 'bg-red-50' : w!.status === 'processed' ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                <p className="text-xs font-medium text-slate-500">{w!.status === 'pending' ? 'Send this amount' : w!.status === 'processed' ? 'Amount paid' : 'Not paid'}</p>
                <p className="mt-1 text-4xl font-extrabold tracking-tight text-slate-900">{inr(w!.amount_to_pay)}</p>
                <dl className="mt-4 space-y-1.5 text-sm">
                  <div className="flex justify-between"><dt className="text-slate-500">Host asked for</dt><dd className="font-medium text-slate-900">{inr(w!.amount)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Platform fee</dt><dd className="font-medium text-slate-900">− {inr(w!.platform_fee)}</dd></div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5"><dt className="font-medium text-slate-700">Host receives</dt><dd className="font-bold text-slate-900">{inr(w!.amount_to_pay)}</dd></div>
                </dl>
                <p className="mt-3 text-xs text-slate-500">Requested {fmt(w!.created_at)}</p>
              </div>

              {/* Host */}
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3">
                <Avatar name={d.host.name} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{d.host.name || '—'}</p>
                  <p className="truncate text-xs text-slate-500">{d.host.phone}{d.host.email ? ` · ${d.host.email}` : ''}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">Earnings now</p>
                  <p className="text-sm font-semibold text-slate-900">{inr(d.host.current_earnings)}</p>
                </div>
              </div>

              {/* Bank card */}
              {d.bank ? (
                <div>
                  <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#1e293b_0%,#0f172a_60%,#065f46_100%)] p-5 text-[#fff] shadow-md">
                    <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#fff]/5" />
                    <div className="relative flex items-start justify-between">
                      <p className="text-sm font-semibold">{d.bank.bank_name || 'Bank account'}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[0.65rem] font-semibold ${d.bank.verification_status === 'verified' ? 'bg-[#10b981]/25 text-[#a7f3d0]' : 'bg-[#f59e0b]/25 text-[#fde68a]'}`}>
                        Bank {labelOf(d.bank.verification_status).toLowerCase()}
                      </span>
                    </div>
                    <p className="relative mt-6 font-mono text-lg tracking-[0.2em]">{d.bank.account_number.replace(/(.{4})/g, '$1 ').trim()}</p>
                    <div className="relative mt-4 flex justify-between text-xs">
                      <span><span className="block text-[#fff]/50">Account holder</span>{d.bank.account_holder_name}</span>
                      <span className="text-right"><span className="block text-[#fff]/50">IFSC</span><span className="font-mono">{d.bank.ifsc_code}</span></span>
                    </div>
                  </div>
                  <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-100 px-4">
                    <CopyRow label="Account holder" value={d.bank.account_holder_name} />
                    <CopyRow label="Account number" value={d.bank.account_number} />
                    <CopyRow label="IFSC" value={d.bank.ifsc_code} />
                    <CopyRow label="Amount to send" value={String(w!.amount_to_pay)} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">KYC: <b>{labelOf(d.kyc_status ?? 'none')}</b></p>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 px-4 py-4 text-sm text-slate-500">No bank details on file.</p>
              )}

              {pending && bankWarn && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  KYC or bank details are not marked verified. Check the Host KYC page before paying.
                </div>
              )}

              {!pending && (
                <div className="rounded-xl border border-slate-100 px-4 py-3 text-sm">
                  {w!.status === 'processed' && (
                    <div className="space-y-1.5">
                      <p className="font-semibold text-emerald-700">Paid {fmt(w!.processed_at)}</p>
                      <p className="text-xs text-slate-500">UTR: <span className="font-mono font-semibold text-slate-800">{w!.payout_reference || '— (paid before UTRs were recorded)'}</span></p>
                      {w!.processed_by && <p className="text-xs text-slate-500">Marked paid by {w!.processed_by}</p>}
                      {w!.has_proof
                        ? <button onClick={openProof} className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">View payment screenshot</button>
                        : <p className="text-xs text-amber-700">No payment screenshot on file.</p>}
                    </div>
                  )}
                  {w!.status === 'failed' && <p>Failed and refunded{w!.processed_at ? ` ${fmt(w!.processed_at)}` : ''}<br /><span className="text-xs text-slate-500">Reason: {w!.failure_reason || '—'}</span>{w!.processed_by && <><br /><span className="text-xs text-slate-500">By {w!.processed_by}</span></>}</p>}
                </div>
              )}

              {d.ledger.length > 0 && (
                <div className="rounded-xl border border-slate-100 px-4 py-3">
                  <p className="mb-2 text-xs font-medium text-slate-400">Money movements for this request</p>
                  <ul className="space-y-1.5 text-xs">
                    {d.ledger.map((t) => (
                      <li key={t.id} className="flex justify-between gap-2">
                        <span className="text-slate-600">{labelOf(t.type)} · {fmt(t.created_at)}</span>
                        {(() => {
                          // The backend stores amounts as positive numbers; the type says which way the money moved.
                          const out = t.amount < 0 || (/withdraw|hold|debit|charge|penalty/i.test(t.type) && !/refund/i.test(t.type));
                          return <span className={`font-semibold ${out ? 'text-red-600' : 'text-emerald-700'}`}>{out ? '−' : '+'} {inr(Math.abs(t.amount))}</span>;
                        })()}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        {pending && d && (
          <div className="max-h-[75dvh] overflow-y-auto border-t border-slate-200 px-5 py-4">
            {mode === 'paid' ? (
              <div className="space-y-4">
                <p className="text-base font-semibold text-slate-900">Record the payment of {inr(w!.amount_to_pay)}</p>

                <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  <input type="checkbox" checked={notPaidBefore} onChange={(e) => setNotPaidBefore(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none" />
                  <span>I checked the bank. <b>This host has not already been paid</b> for this request, and I have sent {inr(w!.amount_to_pay)} now.</span>
                </label>

                <div>
                  <label htmlFor="utr" className="mb-1 block text-sm font-medium text-slate-700">UTR / bank reference</label>
                  <input
                    id="utr" value={utr} inputMode="text" autoCapitalize="characters" autoComplete="off"
                    onChange={(e) => setUtr(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 32))}
                    placeholder="e.g. 412345678901"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 font-mono text-sm tracking-wider outline-none focus:border-emerald-400"
                  />
                  <p className={`mt-1 text-xs ${utr && utr.length < 6 ? 'text-red-600' : 'text-slate-500'}`}>From the bank's payment confirmation. 6–32 letters or numbers. Each UTR can only be used once.</p>
                </div>

                <div>
                  <p className="mb-1 text-sm font-medium text-slate-700">Screenshot of the payment page</p>
                  <label className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-5 text-center text-sm ${proof ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-300 text-slate-500 hover:border-emerald-400'}`}>
                    <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => pickProof(e.target.files?.[0] ?? null)} />
                    {proofPreview
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={proofPreview} alt="Payment screenshot" className="max-h-40 rounded-lg object-contain" />
                      : <span className="font-semibold">{proof ? proof.name : 'Tap to add a screenshot or photo'}</span>}
                    <span className="text-xs">{proof ? `${proof.size < 1024 * 1024 ? `${Math.max(1, Math.round(proof.size / 1024))} KB` : `${(proof.size / 1024 / 1024).toFixed(1)} MB`} · tap to change` : 'JPG, PNG, HEIC or PDF, up to 10 MB. On a phone you can take a photo.'}</span>
                  </label>
                  {proof && proof.size > 10 * 1024 * 1024 && <p className="mt-1 text-xs text-red-600">This file is larger than 10 MB.</p>}
                </div>

                <div>
                  <label htmlFor="amt" className="mb-1 block text-sm font-medium text-slate-700">Type the amount you sent</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">₹</span>
                    <input id="amt" inputMode="decimal" value={typedAmount} onChange={(e) => setTypedAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                      className="w-full rounded-lg border border-slate-200 py-2.5 pl-7 pr-3 text-sm outline-none focus:border-emerald-400" />
                  </div>
                  {typedAmount && Number(typedAmount) !== w!.amount_to_pay && <p className="mt-1 text-xs text-red-600">This does not match the amount the host should receive ({inr(w!.amount_to_pay)}).</p>}
                </div>

                <p className="text-xs text-slate-500">Once saved, this withdrawal is final: it cannot be paid again, failed or refunded.</p>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button onClick={resetForm} className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100">Cancel</button>
                  <button
                    onClick={submit}
                    disabled={busy || !notPaidBefore || utr.length < 6 || !proof || proof.size > 10 * 1024 * 1024 || Number(typedAmount) !== w!.amount_to_pay}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save payment
                  </button>
                </div>
              </div>
            ) : mode === 'failed' ? (
              <div className="space-y-4">
                <p className="text-base font-semibold text-slate-900">Fail this payout and refund the host</p>
                <label className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                  <input type="checkbox" checked={notSent} onChange={(e) => setNotSent(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none" />
                  <span>I confirm <b>no money was sent</b> for this request. {inr(w!.amount)} goes back to the host's earnings right away.</span>
                </label>
                <div>
                  <label htmlFor="reason" className="mb-1 block text-sm font-medium text-slate-700">Reason (the host sees this)</label>
                  <textarea id="reason" rows={3} value={text} maxLength={500} onChange={(e) => setText(e.target.value)}
                    placeholder="e.g. Bank rejected the transfer: account closed"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-red-300" />
                </div>
                <p className="text-xs text-slate-500">This is final and can only happen once.</p>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button onClick={resetForm} className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-100">Cancel</button>
                  <button onClick={submit} disabled={busy || !notSent || text.trim().length < 5}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />} Fail and refund
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <button onClick={() => setMode('failed')} className="flex-1 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">Fail and refund</button>
                <button onClick={() => setMode('paid')} className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Record payment</button>
              </div>
            )}
          </div>
        )}
        {viewProof && (
          <div className="fixed inset-0 z-[60] flex flex-col bg-[#020617]/95 p-4" onClick={() => { URL.revokeObjectURL(viewProof); setViewProof(null); }}>
            <p className="mb-3 text-center text-sm text-[#fff]/80">Payment screenshot · tap anywhere to close</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={viewProof} alt="Payment screenshot" className="m-auto max-h-full max-w-full object-contain" />
          </div>
        )}
      </div>
    </div>
  );
}
