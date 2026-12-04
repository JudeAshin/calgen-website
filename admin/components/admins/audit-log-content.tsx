'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BadgeCheck, CheckCircle2, Coins, Flag, Gamepad2, Globe, Image as ImageIcon, Inbox, Loader2, Megaphone, RefreshCw, ShieldCheck, UserCog, Users, Wallet, XCircle, type LucideIcon } from 'lucide-react';
import { adminsService } from '@/admin/services/ops-service';
import { describeActivity } from '@/admin/lib/activity';
import { Avatar, ErrorBox, PageHead, Pager, errMsg, field } from '@/admin/components/shared/bits';
import { ROLE_LABEL, type AdminRole } from '@/admin/lib/roles';
import type { AdminAccount, AuditEntry, Pagination } from '@/admin/types/ops';

const AREA: Record<string, { icon: LucideIcon; tone: string }> = {
  Withdrawals: { icon: Wallet, tone: 'bg-emerald-50 text-emerald-600 ring-emerald-200' },
  Coins: { icon: Coins, tone: 'bg-amber-50 text-amber-600 ring-amber-200' },
  Reports: { icon: Flag, tone: 'bg-rose-50 text-rose-600 ring-rose-200' },
  Users: { icon: Users, tone: 'bg-sky-50 text-sky-600 ring-sky-200' },
  'Host KYC': { icon: BadgeCheck, tone: 'bg-indigo-50 text-indigo-600 ring-indigo-200' },
  Team: { icon: UserCog, tone: 'bg-purple-50 text-purple-600 ring-purple-200' },
  Account: { icon: ShieldCheck, tone: 'bg-slate-100 text-slate-600 ring-slate-200' },
  Games: { icon: Gamepad2, tone: 'bg-pink-50 text-pink-600 ring-pink-200' },
  Advertisements: { icon: Megaphone, tone: 'bg-orange-50 text-orange-600 ring-orange-200' },
  Logos: { icon: ImageIcon, tone: 'bg-teal-50 text-teal-600 ring-teal-200' },
  Website: { icon: Inbox, tone: 'bg-cyan-50 text-cyan-600 ring-cyan-200' },
};
const FALLBACK_AREA = { icon: Globe, tone: 'bg-slate-100 text-slate-600 ring-slate-200' };

function dayLabel(iso: string) {
  const d = new Date(iso); const today = new Date(); const y = new Date(); y.setDate(today.getDate() - 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return 'Today';
  if (same(d, y)) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

export function AuditLogContent() {
  const [adminId, setAdminId] = useState('');
  const [kind, setKind] = useState<'' | 'all' | 'denied'>('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<AuditEntry[] | null>(null);
  const [pg, setPg] = useState<Pagination | null>(null);
  const [team, setTeam] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { adminsService.list().then((r) => setTeam(r.data)).catch(() => undefined); }, []);
  const nameOf = useMemo(() => new Map(team.map((a) => [a.id, a.name])), [team]);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const r = await adminsService.auditLog({ admin_id: adminId || undefined, kind: kind || undefined, page, limit: 25 });
      setRows(r.data); setPg(r.pagination);
    } catch (e) { setError(errMsg(e, 'Could not load the activity log')); }
    finally { setLoading(false); }
  }, [adminId, kind, page]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-5">
      <PageHead
        title="Activity Log"
        blurb="Every request to the admin panel: who did what, and when. Refused attempts are recorded too."
        actions={
          <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label htmlFor="who" className="text-sm font-medium text-slate-600">Team member</label>
        <select id="who" value={adminId} onChange={(e) => { setAdminId(e.target.value); setPage(1); }} className={`${field} min-w-[220px]`}>
          <option value="">Everyone</option>
          {team.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <div className="inline-flex rounded-lg bg-slate-100 p-1">
          {([['', 'Changes'], ['denied', 'Refused attempts'], ['all', 'Everything (incl. views)']] as const).map(([k, label]) => (
            <button key={k} onClick={() => { setKind(k); setPage(1); }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${kind === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>{label}</button>
          ))}
        </div>
      </div>
      <ErrorBox message={error} />

      {!rows ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 py-16 text-center text-sm text-slate-500">No activity yet.</p>
      ) : (
        <div className={`space-y-6 ${loading ? 'opacity-60' : ''}`}>
          {Array.from(new Set(rows.map((r) => dayLabel(r.created_at)))).map((day) => (
            <section key={day}>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">{day}</h3>
              <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-5 before:top-2 before:w-px before:bg-slate-200">
                {rows.filter((r) => dayLabel(r.created_at) === day).map((r) => {
                  const a = describeActivity(r);
                  const area = AREA[a.area] ?? FALLBACK_AREA;
                  const done = r.status_code < 400;
                  const refused = r.status_code === 401 || r.status_code === 403;
                  const who = (r.admin_id && nameOf.get(r.admin_id)) || r.admin_email || 'Not signed in';
                  return (
                    <li key={r.id} className="relative flex gap-4">
                      <span className={`relative z-10 flex h-10 w-10 flex-none items-center justify-center rounded-full ring-4 ring-offset-0 ${area.tone}`}><area.icon className="h-[18px] w-[18px]" /></span>
                      <div className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                          <p className="font-medium text-slate-900">{a.text}</p>
                          <span className="whitespace-nowrap text-xs text-slate-400">{timeOf(r.created_at)}</span>
                        </div>
                        {a.detail && <p className="mt-0.5 text-sm text-slate-500">{a.detail}</p>}
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <span className="flex items-center gap-1.5 text-slate-600"><Avatar name={who} size={20} /> {who}{r.admin_role ? ` · ${ROLE_LABEL[r.admin_role as AdminRole] ?? r.admin_role}` : ''}</span>
                          <span className="text-slate-300">•</span>
                          <span className="text-slate-500">{a.area}</span>
                          <span className="ml-auto">
                            {done
                              ? <span className="inline-flex items-center gap-1 font-medium text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Done</span>
                              : <span className="inline-flex items-center gap-1 font-medium text-red-600" title={refused ? 'Their role does not allow this change' : 'The change did not go through'}><XCircle className="h-3.5 w-3.5" /> {refused ? 'Not allowed' : 'Failed'}</span>}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}
      {pg && <Pager page={pg.page} totalPages={pg.total_pages} total={pg.total} onPage={setPage} />}
    </div>
  );
}
