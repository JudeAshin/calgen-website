'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Inbox, Loader2, MessageSquare, RefreshCw, Search, UserPlus } from 'lucide-react';
import { submissionsService } from '@/admin/services/submissions-service';
import { STATUS_LABEL, STATUS_STYLE, SUBJECT_LABEL, SubmissionDrawer } from '@/admin/components/submissions/submission-drawer';
import type { Submission, SubmissionsQuery, SubmissionsResponse, SubmissionStatus, SubmissionType } from '@/admin/types/submissions';

const STATUS_TABS: { id: SubmissionStatus | ''; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'done', label: 'Done' },
  { id: '', label: 'All' },
];
const TYPE_TABS: { id: SubmissionType | ''; label: string }[] = [
  { id: '', label: 'All types' },
  { id: 'contact', label: 'Contact' },
  { id: 'host_application', label: 'Host applications' },
];

function ageOf(v: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(v).getTime()) / 60000));
  if (mins < 60) return `${mins}m`;
  if (mins < 1440) return `${Math.round(mins / 60)}h`;
  return `${Math.round(mins / 1440)}d`;
}

function Stat({ label, value, icon: Icon, color }: { label: string; value: number | undefined; icon: typeof Inbox; color: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${color}`}><Icon className="h-4 w-4" /></div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value ?? '—'}</p>
    </div>
  );
}

export function SubmissionsContent() {
  const [status, setStatus] = useState<SubmissionStatus | ''>('new');
  const [type, setType] = useState<SubmissionType | ''>('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<SubmissionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Submission | null>(null);

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const query: SubmissionsQuery = { status, type, search: debounced, page, limit: 20 };
  const key = JSON.stringify(query);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await submissionsService.list(JSON.parse(key));
      setRes(r);
      // keep an open drawer in sync with the refreshed row
      setOpen((cur) => (cur ? r.data.find((x) => x.id === cur.id) ?? cur : cur));
    } catch (e) {
      setError((e as { message?: string })?.message ?? 'Could not load submissions');
    } finally {
      setLoading(false);
    }
  }, [key]);
  useEffect(() => { load(); }, [load]);

  const s = res?.summary;
  const field = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Website Submissions</h2>
          <p className="text-sm text-slate-500">Messages and host applications sent through the website forms.</p>
        </div>
        <button onClick={load} className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="New messages" value={s?.new_contact} icon={MessageSquare} color="bg-amber-50 text-amber-600" />
        <Stat label="New host applications" value={s?.new_host_application} icon={UserPlus} color="bg-purple-50 text-purple-600" />
        <Stat label="In progress" value={s?.in_progress} icon={Clock} color="bg-sky-50 text-sky-600" />
        <Stat label="Done" value={s?.done} icon={CheckCircle2} color="bg-emerald-50 text-emerald-600" />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="inline-flex rounded-lg bg-slate-100 p-1">
          {STATUS_TABS.map((t) => (
            <button key={t.label} onClick={() => { setStatus(t.id); setPage(1); }} className={`rounded-md px-3 py-1.5 text-sm font-medium ${status === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <select value={type} onChange={(e) => { setType(e.target.value as SubmissionType | ''); setPage(1); }} className={field} aria-label="Type">
          {TYPE_TABS.map((t) => <option key={t.label} value={t.id}>{t.label}</option>)}
        </select>
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email or message" className={`${field} w-full pl-9`} />
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {!res ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
        ) : res.data.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">
            {status === 'new' && !debounced && !type ? 'Nothing new. You are all caught up.' : 'No submissions match.'}
          </p>
        ) : (
          <table className={`w-full text-sm ${loading ? 'opacity-60' : ''}`}>
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3">Received</th><th className="px-4 py-3">From</th><th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Preview</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {res.data.map((r) => (
                <tr key={r.id} onClick={() => setOpen(r)} className="cursor-pointer border-b border-slate-50 last:border-0 hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    <span className="ml-2 text-xs text-slate-400">{ageOf(r.created_at)} ago</span>
                  </td>
                  <td className="px-4 py-3"><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-400">{r.email}</p></td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {r.type === 'contact' ? (SUBJECT_LABEL[r.subject ?? ''] ?? 'Contact') : 'Host application'}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-slate-500">{r.message}</td>
                  <td className="px-4 py-3"><span className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span></td>
                  <td className="px-4 py-3 text-right text-xs font-medium text-emerald-700">View</td>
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

      <SubmissionDrawer item={open} onClose={() => setOpen(null)} onChanged={load} />
    </div>
  );
}
