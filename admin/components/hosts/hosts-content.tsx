'use client';

import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Clock, Headset, LayoutGrid, List, Loader2, RefreshCw, Search, Star, Wifi } from 'lucide-react';
import { hostsService } from '@/admin/services/ops-service';
import { Avatar, Drawer, ErrorBox, GlowStat, PageHead, Pager, Pill, ViewToggle, duration, errMsg, field, fmtDate, inr } from '@/admin/components/shared/bits';
import { CallChip } from '@/admin/components/calls/calls-content';
import type { HostDetail, HostRow, Pagination } from '@/admin/types/ops';
import { labelOf } from '@/admin/lib/labels';

const VERIFY_STYLE: Record<string, string> = {
  verified: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  pending: 'border-amber-200 bg-amber-50 text-amber-700',
  failed: 'border-red-200 bg-red-50 text-red-600',
};

function HostDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const [h, setH] = useState<HostDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setH(null); setError(null);
    hostsService.detail(id).then((r) => setH(r.data)).catch((e) => setError(errMsg(e, 'Could not load host')));
  }, [id]);

  return (
    <Drawer title="Host" onClose={onClose}>
      <ErrorBox message={error} />
      {!h && !error && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>}
      {h && (
        <>
          <div className="flex items-center gap-3">
            <span className="relative">
              <Avatar name={h.name} src={h.photo_url} size={56} />
              {h.is_online && <span className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />}
            </span>
            <div>
              <p className="text-lg font-semibold text-slate-900">{h.name ?? 'Unnamed'}</p>
              <p className="text-sm text-slate-500">@{h.username ?? '—'} · {h.phone ?? 'no phone'}</p>
              <div className="mt-1 flex gap-1.5">
                <Pill className={VERIFY_STYLE[h.verification_status]}>{labelOf(h.verification_status)}</Pill>
                <Pill className={h.is_online ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-100 text-slate-500'}>{h.is_online ? 'Online' : 'Offline'}</Pill>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              ['Calls', String(h.stats.calls)],
              ['Completed', String(h.stats.completed)],
              ['Talk time', `${h.stats.minutes} min`],
              ['Earned', inr(h.stats.earned)],
              ['Rating', `${h.avg_rating.toFixed(1)} ★`],
              ['Rate', `${inr(h.rate_per_min)}/min`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-400">{k}</p><p className="text-sm font-semibold text-slate-900">{v}</p></div>
            ))}
          </div>

          <div><p className="text-xs text-slate-400">Languages</p>
            <div className="mt-1 flex flex-wrap gap-1.5">{h.languages.map((l) => <span key={l} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">{l}</span>)}</div>
          </div>
          {h.bio && <div><p className="text-xs text-slate-400">Bio</p><p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-800">{h.bio}</p></div>}
          <div className="text-xs text-slate-500">{h.email ?? 'No email'} · {labelOf(h.gender)}{h.age ? `, ${h.age}` : ''} · joined {fmtDate(h.created_at, false)}</div>

          <div>
            <p className="mb-2 text-xs text-slate-400">Recent calls</p>
            {h.recent_calls.length === 0 ? <p className="text-sm text-slate-500">No calls yet.</p> : (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                {h.recent_calls.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <div><p className="font-medium text-slate-800">{c.caller_name ?? 'Caller'}</p><p className="text-xs text-slate-400">{fmtDate(c.created_at)}</p></div>
                    <div className="text-right"><CallChip status={c.status} /><p className="mt-0.5 text-xs text-slate-500">{duration(c.duration_seconds)} · {inr(c.host_earned)}</p></div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Drawer>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`h-3.5 w-3.5 ${value >= i - 0.25 ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
      ))}
      <span className="ml-1 text-xs font-semibold text-slate-700">{value.toFixed(1)}</span>
    </span>
  );
}

function HostCard({ h, onOpen }: { h: HostRow; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="group flex flex-col rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start gap-3 p-4">
        <span className="relative">
          <Avatar name={h.name} src={h.photo_url} size={52} />
          <span className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white ${h.is_online ? 'bg-emerald-500' : 'bg-slate-300'}`} title={h.is_online ? 'Online' : 'Offline'} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{h.name ?? 'Unnamed'}</p>
          <p className="truncate text-xs text-slate-500">@{h.username ?? '—'}</p>
          <div className="mt-1.5"><Stars value={h.avg_rating} /></div>
        </div>
        <Pill className={VERIFY_STYLE[h.verification_status]}>{labelOf(h.verification_status)}</Pill>
      </div>
      <div className="flex flex-wrap gap-1.5 px-4">
        {h.languages.slice(0, 3).map((l) => <span key={l} className="rounded-full bg-slate-100 px-2 py-0.5 text-[0.7rem] font-medium text-slate-600">{l}</span>)}
        {h.languages.length > 3 && <span className="text-[0.7rem] text-slate-400">+{h.languages.length - 3}</span>}
      </div>
      <div className="mt-4 grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 text-center">
        <div className="px-2 py-3"><p className="text-sm font-bold text-slate-900">{h.total_calls}</p><p className="text-[0.65rem] uppercase tracking-wide text-slate-400">Calls</p></div>
        <div className="px-2 py-3"><p className="text-sm font-bold text-slate-900">{inr(h.rate_per_min)}</p><p className="text-[0.65rem] uppercase tracking-wide text-slate-400">Per min</p></div>
        <div className="px-2 py-3"><p className="text-sm font-bold text-emerald-700">{inr(h.total_earnings)}</p><p className="text-[0.65rem] uppercase tracking-wide text-slate-400">Earned</p></div>
      </div>
    </button>
  );
}

export function HostsContent() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [verification, setVerification] = useState('');
  const [online, setOnline] = useState('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<Awaited<ReturnType<typeof hostsService.list>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [view, setView] = useState<'grid' | 'table'>('grid');

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setRes(await hostsService.list({ search: debounced, verification, online, page, limit: 20 })); }
    catch (e) { setError(errMsg(e, 'Could not load hosts')); }
    finally { setLoading(false); }
  }, [debounced, verification, online, page]);
  useEffect(() => { load(); }, [load]);

  const s = res?.summary;
  const pg: Pagination | undefined = res?.pagination;

  return (
    <div className="space-y-5">
      <PageHead
        title="Hosts"
        blurb="Everyone who takes calls: status, rating and earnings."
        actions={<button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlowStat label="Total hosts" value={s?.total ?? '—'} icon={Headset} tone="slate" />
        <GlowStat label="Online now" value={s?.online_now ?? '—'} icon={Wifi} tone="emerald" />
        <GlowStat label="Voice verified" value={s?.verified ?? '—'} icon={BadgeCheck} tone="sky" />
        <GlowStat label="Awaiting verification" value={s?.pending ?? '—'} icon={Clock} tone="amber" />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, username, phone or email" className={`${field} w-full pl-9`} />
        </div>
        <select aria-label="Verification" value={verification} onChange={(e) => { setVerification(e.target.value); setPage(1); }} className={field}>
          <option value="">Any verification</option><option value="verified">Verified</option><option value="pending">Pending</option><option value="failed">Failed</option>
        </select>
        <select aria-label="Online" value={online} onChange={(e) => { setOnline(e.target.value); setPage(1); }} className={field}>
          <option value="">Online or offline</option><option value="true">Online</option><option value="false">Offline</option>
        </select>
        <ViewToggle value={view} onChange={setView} options={[{ id: 'grid', label: 'Cards', icon: LayoutGrid }, { id: 'table', label: 'Table', icon: List }]} />
      </div>
      <ErrorBox message={error} />

      {res && res.data.length > 0 && view === 'grid' ? (
        <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 ${loading ? 'opacity-60' : ''}`}>
          {res.data.map((h) => <HostCard key={h.id} h={h} onOpen={() => setOpenId(h.id)} />)}
        </div>
      ) : (
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {!res ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
          : res.data.length === 0 ? <p className="py-16 text-center text-sm text-slate-500">No hosts match.</p> : (
          <table className={`w-full text-sm ${loading ? 'opacity-60' : ''}`}>
            <thead><tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="px-4 py-3">Host</th><th className="px-4 py-3">Languages</th><th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Rating</th><th className="px-4 py-3">Calls</th><th className="px-4 py-3">Earned</th><th className="px-4 py-3" />
            </tr></thead>
            <tbody>
              {res.data.map((h: HostRow) => (
                <tr key={h.id} onClick={() => setOpenId(h.id)} className="cursor-pointer border-b border-slate-50 last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar name={h.name} src={h.photo_url} size={34} /><div><p className="font-medium text-slate-900">{h.name ?? 'Unnamed'}</p><p className="text-xs text-slate-400">{h.phone ?? h.username ?? '—'}</p></div></div></td>
                  <td className="px-4 py-3 text-xs text-slate-500">{h.languages.join(', ') || '—'}</td>
                  <td className="space-x-1.5 whitespace-nowrap px-4 py-3">
                    <Pill className={VERIFY_STYLE[h.verification_status]}>{labelOf(h.verification_status)}</Pill>
                    {h.is_online && <Pill className="border-emerald-200 bg-emerald-50 text-emerald-700">Online</Pill>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-700"><Star className="mr-1 inline h-3.5 w-3.5 text-amber-400" />{h.avg_rating.toFixed(1)}</td>
                  <td className="px-4 py-3 text-slate-700">{h.total_calls}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{inr(h.total_earnings)}</td>
                  <td className="px-4 py-3 text-right text-xs font-medium text-emerald-700">View</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      )}
      {pg && <Pager page={pg.page} totalPages={pg.total_pages} total={pg.total} onPage={setPage} />}
      {openId && <HostDrawer id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
