'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BellRing, CheckCircle2, Coins, Loader2, PhoneCall, PhoneIncoming, PhoneMissed, PhoneOff, RefreshCw, Search, Timer, type LucideIcon } from 'lucide-react';
import { callsService } from '@/admin/services/ops-service';
import { Avatar, ErrorBox, GlowStat, PageHead, Pager, duration, errMsg, field, fmtDate, nf } from '@/admin/components/shared/bits';
import type { CallRow, CallStatus, Pagination } from '@/admin/types/ops';
import { labelOf } from '@/admin/lib/labels';

export const CALL_STYLE: Record<CallStatus, string> = {
  initiated: 'border-slate-200 bg-slate-50 text-slate-600',
  ringing: 'border-amber-200 bg-amber-50 text-amber-700',
  accepted: 'border-sky-200 bg-sky-50 text-sky-700',
  ongoing: 'border-sky-200 bg-sky-50 text-sky-700',
  completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  rejected: 'border-red-200 bg-red-50 text-red-600',
  missed: 'border-orange-200 bg-orange-50 text-orange-700',
  failed: 'border-red-200 bg-red-50 text-red-600',
};
const STATUSES: CallStatus[] = ['completed', 'ongoing', 'ringing', 'missed', 'rejected', 'failed'];
const CALL_ICON: Record<CallStatus, LucideIcon> = {
  initiated: PhoneIncoming, ringing: BellRing, accepted: PhoneCall, ongoing: PhoneCall, completed: CheckCircle2,
  rejected: PhoneOff, missed: PhoneMissed, failed: AlertTriangle,
};

export function CallChip({ status }: { status: CallStatus }) {
  const Icon = CALL_ICON[status] ?? PhoneCall;
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${CALL_STYLE[status]}`}>
      <Icon className="h-3.5 w-3.5" /> {labelOf(status)}
    </span>
  );
}

function LiveCall({ c }: { c: CallRow }) {
  const secs = Math.max(0, Math.round((Date.now() - new Date(c.created_at).getTime()) / 1000));
  return (
    <div className="relative min-w-[260px] flex-none overflow-hidden rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
      <span className="absolute right-3 top-3 flex items-center gap-1.5 text-[0.7rem] font-semibold text-emerald-700">
        <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" /></span>
        LIVE · {duration(secs)}
      </span>
      <div className="mt-4 flex items-center gap-2">
        <Avatar name={c.caller_name} size={36} />
        <span className="flex-1 border-t-2 border-dashed border-emerald-300" />
        <PhoneCall className="h-4 w-4 text-emerald-600" />
        <span className="flex-1 border-t-2 border-dashed border-emerald-300" />
        <Avatar name={c.host_name} size={36} />
      </div>
      <div className="mt-2 flex justify-between gap-3 text-xs">
        <span className="min-w-0"><span className="block truncate font-semibold text-slate-900">{c.caller_name ?? 'Caller'}</span><span className="text-slate-400">Caller</span></span>
        <span className="min-w-0 text-right"><span className="block truncate font-semibold text-slate-900">{c.host_name ?? 'Host'}</span><span className="text-slate-400">Host</span></span>
      </div>
    </div>
  );
}

export function CallsContent() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<Awaited<ReturnType<typeof callsService.list>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState<CallRow[]>([]);

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [r, l] = await Promise.all([
        callsService.list({ status, search: debounced, from, to, page, limit: 20 }),
        callsService.list({ status: 'ongoing', limit: 12 }).catch(() => null),
      ]);
      setRes(r);
      setLive(l?.data ?? []);
    }
    catch (e) { setError(errMsg(e, 'Could not load calls')); }
    finally { setLoading(false); }
  }, [status, debounced, from, to, page]);
  useEffect(() => { load(); }, [load]);

  const s = res?.summary;
  const pg: Pagination | undefined = res?.pagination;
  const reset = (fn: () => void) => { fn(); setPage(1); };

  return (
    <div className="space-y-5">
      <PageHead
        title="Calls"
        blurb="Every call on the platform. Today's numbers use the Indian day."
        actions={<button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <GlowStat label="Live now" value={s?.live_now ?? '—'} icon={PhoneCall} tone="emerald" />
        <GlowStat label="Calls today" value={s?.today_calls ?? '—'} hint={s ? `${s.today_completed} completed` : undefined} icon={CheckCircle2} tone="sky" />
        <GlowStat label="Unanswered today" value={s?.today_unanswered ?? '—'} hint="Missed, rejected or failed" icon={PhoneOff} tone="rose" />
        <GlowStat label="Talk time today" value={s ? `${nf.format(s.today_minutes)} min` : '—'} icon={Timer} tone="violet" />
        <GlowStat label="Coins spent today" value={s ? nf.format(s.today_coins) : '—'} icon={Coins} tone="amber" />
      </div>

      <section>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" /></span>
          Happening now
        </h3>
        {live.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">No calls in progress right now.</p>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2">{live.map((c) => <LiveCall key={c.id} c={c} />)}</div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Caller or host name, phone, or channel" className={`${field} w-full pl-9`} />
        </div>
        <select aria-label="Status" value={status} onChange={(e) => reset(() => setStatus(e.target.value))} className={field}>
          <option value="">Any status</option>{STATUSES.map((x) => <option key={x} value={x}>{labelOf(x)}</option>)}
        </select>
        <label className="flex items-center gap-2 text-xs text-slate-500">From <input type="date" value={from} onChange={(e) => reset(() => setFrom(e.target.value))} className={field} /></label>
        <label className="flex items-center gap-2 text-xs text-slate-500">To <input type="date" value={to} onChange={(e) => reset(() => setTo(e.target.value))} className={field} /></label>
      </div>
      <ErrorBox message={error} />

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {!res ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
          : res.data.length === 0 ? <p className="py-16 text-center text-sm text-slate-500">No calls match.</p> : (
          <table className={`w-full text-sm ${loading ? 'opacity-60' : ''}`}>
            <thead><tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="px-4 py-3">Started</th><th className="px-4 py-3">Caller</th><th className="px-4 py-3">Host</th>
              <th className="px-4 py-3">Status</th><th className="px-4 py-3">Length</th><th className="px-4 py-3">Coins</th><th className="px-4 py-3">Host earned</th>
            </tr></thead>
            <tbody>
              {res.data.map((c: CallRow) => (
                <tr key={c.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{fmtDate(c.created_at)}</td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2.5"><Avatar name={c.caller_name} size={32} /><div><p className="font-medium text-slate-900">{c.caller_name ?? '—'}</p><p className="text-xs text-slate-400">{c.caller_phone}</p></div></div></td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2.5"><Avatar name={c.host_name} size={32} /><div><p className="font-medium text-slate-900">{c.host_name ?? '—'}</p><p className="text-xs text-slate-400">{c.host_phone}</p></div></div></td>
                  <td className="px-4 py-3"><CallChip status={c.status} />{c.ended_reason && <p className="mt-0.5 text-xs text-slate-400">{labelOf(c.ended_reason)}</p>}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700">{duration(c.duration_seconds)}</td>
                  <td className="px-4 py-3 text-slate-700">{nf.format(c.coins_deducted)}</td>
                  <td className="px-4 py-3 text-slate-700">₹{nf.format(c.host_earned)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {pg && <Pager page={pg.page} totalPages={pg.total_pages} total={pg.total} onPage={setPage} />}
    </div>
  );
}
