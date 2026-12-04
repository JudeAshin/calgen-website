'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, IndianRupee, Loader2, RefreshCw, Search, Wallet, XCircle } from 'lucide-react';
import { withdrawalsService } from '@/admin/services/withdrawals-service';
import { Avatar, GlowStat } from '@/admin/components/shared/bits';
import { WithdrawalDrawer } from '@/admin/components/withdrawals/withdrawal-drawer';
import type { WithdrawalQuery, WithdrawalRow, WithdrawalsResponse, WithdrawalStatus } from '@/admin/types/withdrawals';

const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const inr = (n: number) => `₹${nf.format(n)}`;
const TABS: { id: WithdrawalStatus | ''; label: string }[] = [
  { id: 'pending', label: 'Pending' },
  { id: 'processed', label: 'Paid' },
  { id: 'failed', label: 'Failed' },
  { id: '', label: 'All' },
];
const STYLE: Record<WithdrawalStatus, string> = {
  pending: 'border-amber-200 bg-amber-50 text-amber-700',
  processed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  failed: 'border-red-200 bg-red-50 text-red-600',
};

function ageOf(v: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(v).getTime()) / 60000));
  if (mins < 60) return `${mins}m`;
  if (mins < 1440) return `${Math.round(mins / 60)}h`;
  return `${Math.round(mins / 1440)}d`;
}

export function WithdrawalsContent() {
  const [status, setStatus] = useState<WithdrawalStatus | ''>('pending');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<WithdrawalsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const query: WithdrawalQuery = { status, search: debounced, page, limit: 20 };
  const key = JSON.stringify(query);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { setRes(await withdrawalsService.list(JSON.parse(key))); }
    catch (e) { setError((e as { message?: string })?.message ?? 'Could not load withdrawals'); }
    finally { setLoading(false); }
  }, [key]);
  useEffect(() => { load(); }, [load]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const csv = await withdrawalsService.exportCsv(query);
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `calgen-withdrawals-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch (e) { setError((e as { message?: string })?.message ?? 'Export failed'); }
    finally { setExporting(false); }
  };

  const s = res?.summary;
  const field = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Withdrawals</h2>
          <p className="text-sm text-slate-500">Host payout requests. Send the money from the bank, then mark the request as paid with the UTR.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button onClick={exportCsv} disabled={exporting || !res?.pagination.total} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#f59e0b_0%,#ea580c_60%,#c2410c_100%)] p-6 text-[#fff] shadow-sm sm:col-span-2">
          <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#fff]/10" />
          <p className="relative flex items-center gap-2 text-sm font-medium text-[#fff]/85"><Wallet className="h-4 w-4" /> To pay now</p>
          <p className="relative mt-2 text-4xl font-extrabold tracking-tight">{s ? inr(s.pending_to_pay) : '—'}</p>
          <p className="relative mt-2 text-sm text-[#fff]/85">
            {s ? (s.pending_count ? `${s.pending_count} host${s.pending_count === 1 ? '' : 's'} waiting · oldest asked ${s.oldest_pending ? ageOf(s.oldest_pending) : '—'} ago` : 'Nobody is waiting. All caught up.') : ' '}
          </p>
        </div>
        <GlowStat label="Paid out" value={s ? inr(s.paid_amount) : '—'} hint={s ? `${s.paid_count} paid · ${inr(s.fees_collected)} fees kept` : undefined} icon={IndianRupee} tone="emerald" />
        <GlowStat label="Failed and refunded" value={s ? String(s.failed_count) : '—'} hint={s ? `${inr(s.failed_amount)} returned to hosts` : undefined} icon={XCircle} tone="rose" />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="inline-flex rounded-lg bg-slate-100 p-1">
          {TABS.map((t) => (
            <button key={t.label} onClick={() => { setStatus(t.id); setPage(1); }} className={`rounded-md px-3 py-1.5 text-sm font-medium ${status === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Host name, phone, request ID or UTR" className={`${field} w-full pl-9`} />
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {!res ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
        ) : res.data.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">{status === 'pending' && !debounced ? 'No pending withdrawals. You are all caught up.' : 'No withdrawals match.'}</p>
        ) : (
          <table className={`w-full text-sm ${loading ? 'opacity-60' : ''}`}>
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3">Requested</th><th className="px-4 py-3">Host</th><th className="px-4 py-3">To pay</th>
                <th className="px-4 py-3">Bank</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {res.data.map((r: WithdrawalRow) => (
                <tr key={r.id} onClick={() => setOpenId(r.id)} className="cursor-pointer border-b border-slate-50 last:border-0 hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    {r.status === 'pending' && <span className="ml-2 text-xs text-slate-400">{ageOf(r.created_at)} ago</span>}
                  </td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2.5"><Avatar name={r.host_name} size={32} /><div><p className="font-medium text-slate-900">{r.host_name || '—'}</p><p className="text-xs text-slate-400">{r.host_phone}</p></div></div></td>
                  <td className="px-4 py-3"><p className="font-semibold">{inr(r.amount_to_pay)}</p><p className="text-xs text-slate-400">of {inr(r.amount)}</p></td>
                  <td className="px-4 py-3 text-xs text-slate-500">{r.bank_name || '—'}<br /><span className="font-mono">{r.account_number || 'no account'}</span></td>
                  <td className="px-4 py-3"><span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STYLE[r.status]}`}>{r.status === 'processed' ? 'Paid' : r.status === 'pending' ? 'Pending' : 'Failed'}</span></td>
                  <td className="px-4 py-3 text-right text-xs font-medium text-emerald-700">{r.status === 'pending' ? 'Review →' : 'View'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {res && res.pagination.total_pages > 1 && (
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>{res.pagination.total} total</span>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium disabled:opacity-40">Previous</button>
            <span>Page {res.pagination.page} of {res.pagination.total_pages}</span>
            <button disabled={page >= res.pagination.total_pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium disabled:opacity-40">Next</button>
          </div>
        </div>
      )}

      <WithdrawalDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />
    </div>
  );
}
