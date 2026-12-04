'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, IndianRupee, Loader2, RefreshCw, Search, ShoppingBag, Users, Gift } from 'lucide-react';
import { purchasesService } from '@/admin/services/purchases-service';
import type { PurchaseQuery, PurchaseRow, PurchasesResponse, PurchaseStatus } from '@/admin/types/purchases';
import { labelOf } from '@/admin/lib/labels';

const nf = new Intl.NumberFormat('en-IN');
const PRESETS = ['all', 'today', 'last_7_days', 'last_30_days', 'custom'] as const;
type Preset = (typeof PRESETS)[number];
const PRESET_LABEL: Record<Preset, string> = {
  all: 'All time',
  today: 'Today',
  last_7_days: 'Last 7 days',
  last_30_days: 'Last 30 days',
  custom: 'Custom range',
};

/** Local calendar date as YYYY-MM-DD (what the API expects). */
const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function presetRange(p: Preset): { from?: string; to?: string } {
  const now = new Date();
  if (p === 'today') return { from: ymd(now), to: ymd(now) };
  if (p === 'last_7_days') return { from: ymd(new Date(now.getTime() - 6 * 864e5)), to: ymd(now) };
  if (p === 'last_30_days') return { from: ymd(new Date(now.getTime() - 29 * 864e5)), to: ymd(now) };
  return {};
}

const STATUS_STYLE: Record<PurchaseStatus, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  refunded: 'border-amber-200 bg-amber-50 text-amber-700',
  failed: 'border-red-200 bg-red-50 text-red-600',
};

function fmtDate(v: string) {
  const d = new Date(v);
  return isNaN(d.getTime())
    ? v
    : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function SummaryCard({ label, value, hint, icon: Icon, color }: { label: string; value: string; hint?: string; icon: typeof Users; color: string }) {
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

export function PurchasesContent() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [status, setStatus] = useState<PurchaseStatus | ''>('');
  const [pack, setPack] = useState('');
  const [preset, setPreset] = useState<Preset>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [res, setRes] = useState<PurchasesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const range = preset === 'custom' ? { from, to } : presetRange(preset);
  const query: PurchaseQuery = {
    status,
    search: debounced,
    pack,
    from_date: range.from,
    to_date: range.to,
    page,
    limit,
  };
  const queryKey = JSON.stringify(query);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRes(await purchasesService.list(JSON.parse(queryKey)));
    } catch (e) {
      setError((e as { message?: string })?.message ?? 'Could not load purchases');
    } finally {
      setLoading(false);
    }
  }, [queryKey]);
  useEffect(() => { load(); }, [load]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const csv = await purchasesService.exportCsv(query);
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `calgen-coin-purchases-${ymd(new Date())}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as { message?: string })?.message ?? 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const reset = (fn: () => void) => { fn(); setPage(1); };
  const hasFilters = !!(status || pack || debounced || preset !== 'all');
  const s = res?.summary;
  const field = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-400';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Coins Purchased</h2>
          <p className="text-sm text-slate-500">Every coin pack payment, with revenue totals for the filters below.</p>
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
        <SummaryCard label="Revenue" value={s ? `₹${nf.format(s.revenue)}` : '—'} hint={s ? `${s.successful} successful orders` : undefined} icon={IndianRupee} color="bg-green-50 text-green-600" />
        <SummaryCard label="Coins sold" value={s ? nf.format(s.coins) : '—'} hint={s ? `incl. ${nf.format(s.bonus_coins)} offer bonus` : undefined} icon={ShoppingBag} color="bg-amber-50 text-amber-600" />
        <SummaryCard label="Buyers" value={s ? nf.format(s.buyers) : '—'} hint="unique paying users" icon={Users} color="bg-blue-50 text-blue-600" />
        <SummaryCard label="Refunded / failed" value={s ? `${s.refunded} / ${s.failed}` : '—'} hint="not counted in revenue" icon={Gift} color="bg-rose-50 text-rose-600" />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, phone, payment or order ID" className={`${field} w-full pl-9`} />
        </div>
        <select value={status} onChange={(e) => reset(() => setStatus(e.target.value as PurchaseStatus | ''))} className={field}>
          <option value="">All statuses</option>
          <option value="success">Successful</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
        </select>
        <select value={pack} onChange={(e) => reset(() => setPack(e.target.value))} className={field}>
          <option value="">All packs</option>
          {res?.packs.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={preset} onChange={(e) => reset(() => setPreset(e.target.value as Preset))} className={field}>
          {PRESETS.map((p) => <option key={p} value={p}>{PRESET_LABEL[p]}</option>)}
        </select>
        {preset === 'custom' && (
          <>
            <input type="date" value={from} max={to || undefined} onChange={(e) => reset(() => setFrom(e.target.value))} className={field} aria-label="From date" />
            <input type="date" value={to} min={from || undefined} onChange={(e) => reset(() => setTo(e.target.value))} className={field} aria-label="To date" />
          </>
        )}
        {hasFilters && (
          <button
            onClick={() => { setSearch(''); setDebounced(''); setStatus(''); setPack(''); setPreset('all'); setFrom(''); setTo(''); setPage(1); }}
            className="text-sm font-medium text-slate-500 underline-offset-2 hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {!res ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
        ) : res.data.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">{hasFilters ? 'No purchases match these filters.' : 'No coin purchases yet.'}</p>
        ) : (
          <table className={`w-full text-sm ${loading ? 'opacity-60' : ''}`}>
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Pack</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Coins</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment ID</th>
              </tr>
            </thead>
            <tbody>
              {res.data.map((r: PurchaseRow) => (
                <tr key={r.id} className="border-b border-slate-50 last:border-0">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{fmtDate(r.created_at)}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{r.user_name || '—'}</p>
                    <p className="text-xs text-slate-400">{r.user_phone || ''}</p>
                  </td>
                  <td className="px-4 py-3">{r.pack_name || '—'}</td>
                  <td className="px-4 py-3 font-medium">₹{nf.format(r.amount)}</td>
                  <td className="px-4 py-3">
                    {nf.format(r.coins)}
                    {r.offer_percent ? <span className="ml-1.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[0.65rem] font-semibold text-amber-700">+{r.offer_percent}%</span> : null}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[r.status] ?? ''}`}>{labelOf(r.status)}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{r.payment_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {res && res.pagination.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
          <span>
            Showing {(res.pagination.page - 1) * res.pagination.limit + 1}–{Math.min(res.pagination.page * res.pagination.limit, res.pagination.total)} of {nf.format(res.pagination.total)}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className={field} aria-label="Rows per page">
              {[20, 50, 100].map((n) => <option key={n} value={n}>{n} / page</option>)}
            </select>
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium disabled:opacity-40">Previous</button>
            <span>Page {res.pagination.page} of {res.pagination.total_pages}</span>
            <button disabled={page >= res.pagination.total_pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
