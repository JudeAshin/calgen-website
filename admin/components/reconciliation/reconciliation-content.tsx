'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Coins, IndianRupee, Loader2, Mail, RefreshCw, Scale, Sparkles, TriangleAlert } from 'lucide-react';
import { adminApi } from '@/admin/services/adminApi';
import { ErrorBox, GlowStat, PageHead, Pager, errMsg, fmtDate } from '@/admin/components/shared/bits';

type Unit = 'coins' | 'pearls' | 'inr';
interface Row { user_id: string; name: string | null; phone: string | null; user_type: string; unit: Unit; balance: number; history_total: number; difference: number }
interface Res {
  summary: { users_checked: number; mismatched: Record<Unit, number>; net_difference: Record<Unit, number>; checked_at: string };
  data: Row[];
  pagination: { page: number; total: number; total_pages: number };
}

const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const fmt = (unit: Unit, n: number) => (unit === 'inr' ? `₹${nf.format(n)}` : `${nf.format(n)} ${unit}`);
const UNIT_LABEL: Record<Unit, string> = { coins: 'Coins', pearls: 'Pearls', inr: 'Earnings (₹)' };

export function ReconciliationContent() {
  const [unit, setUnit] = useState<'' | Unit>('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<Res | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sentNote, setSentNote] = useState<string | null>(null);

  const sendTest = async () => {
    setSending(true); setSentNote(null); setError(null);
    try {
      const r = await adminApi<{ sent: boolean; recipients: string[]; reason: string }>('/reconciliation/send-alert', 'POST');
      setSentNote(r.sent ? `Sent to ${r.recipients.join(', ')}.` : `Not sent: ${r.reason}.`);
    } catch (e) { setError(errMsg(e, 'Could not send the email')); }
    finally { setSending(false); }
  };

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const q = new URLSearchParams({ page: String(page), limit: '25' });
      if (unit) q.set('unit', unit);
      setRes(await adminApi<Res>(`/reconciliation?${q}`));
    } catch (e) { setError(errMsg(e, 'Could not run the check')); }
    finally { setLoading(false); }
  }, [unit, page]);
  useEffect(() => { load(); }, [load]);

  const s = res?.summary;
  const totalOff = s ? s.mismatched.coins + s.mismatched.pearls + s.mismatched.inr : 0;

  return (
    <div className="space-y-5">
      <PageHead
        title="Reconciliation"
        blurb="Every user's balances checked against their full money history. A match means every coin, pearl and rupee is accounted for."
        actions={
          <>
            <button onClick={sendTest} disabled={sending} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-60">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Send test email
            </button>
            <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Run check again</button>
          </>
        }
      />
      <p className="-mt-2 text-sm text-slate-500">
        This check also runs every morning at 8:00 IST and emails Finance and super admins when a balance does not match (and once when everything matches again).
      </p>
      {sentNote && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{sentNote}</div>}

      {s && (
        totalOff === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <CheckCircle2 className="h-7 w-7 flex-none text-emerald-600" />
            <div>
              <p className="font-semibold text-emerald-800">All {nf.format(s.users_checked)} users match their history.</p>
              <p className="text-sm text-emerald-700">Checked {fmtDate(s.checked_at)}.</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <TriangleAlert className="h-7 w-7 flex-none text-amber-600" />
            <div>
              <p className="font-semibold text-amber-900">{nf.format(totalOff)} balance{totalOff === 1 ? '' : 's'} do not match their history.</p>
              <p className="text-sm text-amber-800">A balance changed without a history entry, for example a direct database edit. Open the user to see their history.</p>
            </div>
          </div>
        )
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlowStat label="Users checked" value={s ? nf.format(s.users_checked) : '—'} icon={Scale} tone="slate" />
        <GlowStat label="Coins off" value={s ? nf.format(s.mismatched.coins) : '—'} hint={s ? `Net ${nf.format(s.net_difference.coins)} coins` : undefined} icon={Coins} tone={s?.mismatched.coins ? 'amber' : 'emerald'} />
        <GlowStat label="Pearls off" value={s ? nf.format(s.mismatched.pearls) : '—'} hint={s ? `Net ${nf.format(s.net_difference.pearls)} pearls` : undefined} icon={Sparkles} tone={s?.mismatched.pearls ? 'amber' : 'emerald'} />
        <GlowStat label="Earnings off" value={s ? nf.format(s.mismatched.inr) : '—'} hint={s ? `Net ₹${nf.format(s.net_difference.inr)}` : undefined} icon={IndianRupee} tone={s?.mismatched.inr ? 'amber' : 'emerald'} />
      </div>

      <div className="inline-flex rounded-lg bg-slate-100 p-1">
        {(['', 'coins', 'pearls', 'inr'] as const).map((u) => (
          <button key={u || 'all'} onClick={() => { setUnit(u); setPage(1); }}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${unit === u ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
            {u ? UNIT_LABEL[u] : 'All balances'}
          </button>
        ))}
      </div>
      <ErrorBox message={error} />

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {!res ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
          : res.data.length === 0 ? <p className="py-16 text-center text-sm text-slate-500">Nothing to show: every balance matches.</p> : (
          <table className={`w-full text-sm ${loading ? 'opacity-60' : ''}`}>
            <thead><tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="px-4 py-3">User</th><th className="px-4 py-3">Balance</th><th className="px-4 py-3 text-right">In wallet</th>
              <th className="px-4 py-3 text-right">History says</th><th className="px-4 py-3 text-right">Difference</th><th className="px-4 py-3" />
            </tr></thead>
            <tbody>
              {res.data.map((r) => (
                <tr key={`${r.user_id}-${r.unit}`} className="border-b border-slate-50 last:border-0">
                  <td className="px-4 py-3"><p className="font-medium text-slate-900">{r.name ?? '—'}</p><p className="text-xs text-slate-400">{r.user_type === 'host' ? 'Host' : 'Caller'} · {r.phone ?? '—'}</p></td>
                  <td className="px-4 py-3 text-slate-600">{UNIT_LABEL[r.unit]}</td>
                  <td className="px-4 py-3 text-right font-medium text-slate-900">{fmt(r.unit, r.balance)}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{fmt(r.unit, r.history_total)}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${r.difference > 0 ? 'text-amber-700' : 'text-red-600'}`}>{r.difference > 0 ? '+' : '−'}{fmt(r.unit, Math.abs(r.difference))}</td>
                  <td className="px-4 py-3 text-right"><Link href={`/admin/${r.user_type === 'host' ? 'users' : 'callers'}/?search=${encodeURIComponent(r.phone ?? r.name ?? '')}`} className="text-xs font-medium text-emerald-700 hover:underline">Open user</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {res && <Pager page={res.pagination.page} totalPages={res.pagination.total_pages} total={res.pagination.total} onPage={setPage} />}
      <p className="text-xs text-slate-500">A positive difference means the wallet holds more than its history explains; negative means less.</p>
    </div>
  );
}
