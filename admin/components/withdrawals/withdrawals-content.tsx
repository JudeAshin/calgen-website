'use client';

import { useCallback, useEffect, useState } from 'react';
import { Clock, Download, IndianRupee, Loader2, RefreshCw, Search, Wallet, XCircle } from 'lucide-react';
import { withdrawalsService } from '@/admin/services/withdrawals-service';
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

function Stat({ label, value, hint, icon: Icon, color }: { label: string; value: string; hint?: string; icon: typeof Wallet; color: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${color}`}><Icon className="h-4 w-4" /></div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="To pay now" value={s ? inr(s.pending_to_pay) : '—'} hint={s ? `${s.pending_count} pending request(s)` : undefined} icon={Wallet} color="bg-amber-50 text-amber-600" />
        <Stat label="Oldest waiting" value={s?.oldest_pending ? ageOf(s.oldest_pending) : s ? 'None' : '—'} hint="since the host asked" icon={Clock} color="bg-purple-50 text-purple-600" />
        <Stat label="Paid out" value={s ? inr(s.paid_amount) : '—'} hint={s ? `${s.paid_count} paid · ${inr(s.fees_collected)} fees kept` : undefined} icon={IndianRupee} color="bg-emerald-50 text-emerald-600" />
        <Stat label="Failed / refunded" value={s ? String(s.failed_count) : '—'} hint={s ? `${inr(s.failed_amount)} returned to hosts` : undefined} icon={XCircle} color="bg-rose-50 text-rose-600" />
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
                  <td className="px-4 py-3"><p className="font-medium text-slate-900">{r.host_name || '—'}</p><p className="text-xs text-slate-400">{r.host_phone}</p></td>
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
