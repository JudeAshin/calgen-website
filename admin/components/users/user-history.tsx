'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { usersService } from '@/admin/services/users-service';
import { labelOf } from '@/admin/lib/labels';
import type { UserCallRow, UserWalletTx } from '@/admin/types/users';

const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const when = (v: string) => new Date(v).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function amountText(t: UserWalletTx) {
  const n = Math.abs(t.amount);
  const sign = t.amount < 0 ? '−' : '+';
  if (t.unit === 'inr') return `${sign}₹${nf.format(n)}`;
  if (t.unit === 'coins') return `${sign}${nf.format(n)} coins`;
  if (t.unit === 'pearls') return `${sign}${nf.format(n)} pearls`;
  return nf.format(n); // information only (e.g. platform commission)
}

function MiniPager({ page, pages, total, onPage, busy }: { page: number; pages: number; total: number; onPage: (p: number) => void; busy: boolean }) {
  return (
    <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
      <span>{nf.format(total)} in total</span>
      <span className="flex items-center gap-1">
        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        <button disabled={page <= 1 || busy} onClick={() => onPage(page - 1)} aria-label="Previous page" className="rounded p-1 hover:bg-slate-100 disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
        <span>Page {page} of {Math.max(1, pages)}</span>
        <button disabled={page >= pages || busy} onClick={() => onPage(page + 1)} aria-label="Next page" className="rounded p-1 hover:bg-slate-100 disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
      </span>
    </div>
  );
}

/** Every money movement for this user (coins, pearls, earnings), paged on the server. */
export function MoneyHistory({ userId }: { userId: string }) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<UserWalletTx[] | null>(null);
  const [pg, setPg] = useState({ total: 0, pages: 1 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true); setError(null);
    try {
      const r = await usersService.getUserWalletTransactions(userId, page, 10);
      setRows(r.data); setPg({ total: r.pagination.total, pages: r.pagination.total_pages });
    } catch (e) { setError((e as { message?: string })?.message ?? 'Could not load the history'); }
    finally { setBusy(false); }
  }, [userId, page]);
  useEffect(() => { load(); }, [load]);

  if (error) return <p className="text-xs text-red-600">{error}</p>;
  if (!rows) return <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-slate-400" /></div>;
  if (!rows.length) return <p className="text-center text-xs text-slate-400">No money movements yet</p>;
  return (
    <>
      <ul className={`divide-y divide-slate-100 rounded-lg bg-white ${busy ? 'opacity-60' : ''}`}>
        {rows.map((t) => (
          <li key={t.id} className="flex items-start justify-between gap-3 px-3 py-2 text-xs">
            <div className="min-w-0">
              <p className="font-medium text-slate-700">{labelOf(t.type)}</p>
              {t.note && <p className="truncate text-slate-500" title={t.note}>{t.note}</p>}
              <p className="text-slate-400">{when(t.created_at)}</p>
            </div>
            <span className={`whitespace-nowrap font-semibold ${t.unit === null ? 'text-slate-400' : t.amount < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
              {amountText(t)}
            </span>
          </li>
        ))}
      </ul>
      <MiniPager page={page} pages={pg.pages} total={pg.total} onPage={setPage} busy={busy} />
    </>
  );
}

/** Every call this user made (caller) or took (host), paged on the server. */
export function CallHistory({ userId, isHost }: { userId: string; isHost: boolean }) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<UserCallRow[] | null>(null);
  const [pg, setPg] = useState({ total: 0, pages: 1 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true); setError(null);
    try {
      const r = await usersService.getUserCalls(userId, page, 10);
      setRows(r.data); setPg({ total: r.pagination.total, pages: r.pagination.total_pages });
    } catch (e) { setError((e as { message?: string })?.message ?? 'Could not load calls'); }
    finally { setBusy(false); }
  }, [userId, page]);
  useEffect(() => { load(); }, [load]);

  if (error) return <p className="text-xs text-red-600">{error}</p>;
  if (!rows) return <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-slate-400" /></div>;
  if (!rows.length) return <p className="mt-3 text-center text-xs text-slate-400">No calls yet</p>;
  return (
    <>
      <ul className={`mt-3 divide-y divide-slate-100 rounded-lg bg-white ${busy ? 'opacity-60' : ''}`}>
        {rows.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
            <div className="min-w-0">
              <p className="truncate font-medium text-slate-700">{isHost ? `With ${c.caller_name || 'a caller'}` : `With ${c.host_name || 'a host'}`}</p>
              <p className="text-slate-400">{when(c.created_at)}</p>
            </div>
            <div className="text-right">
              <p className="font-medium text-slate-700">{labelOf(c.status)}</p>
              <p className="text-slate-400">
                {Math.floor(c.duration_seconds / 60)}m {String(c.duration_seconds % 60).padStart(2, '0')}s
                {isHost ? ` · ₹${nf.format(c.host_earned)}` : ` · ${nf.format(c.coins_deducted)} coins`}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <MiniPager page={page} pages={pg.pages} total={pg.total} onPage={setPage} busy={busy} />
    </>
  );
}
