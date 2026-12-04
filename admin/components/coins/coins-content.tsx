'use client';

import { useCallback, useEffect, useState } from 'react';
import { Coins, Loader2, Pencil, Plus, Sparkles, Tag, X } from 'lucide-react';
import { coinsService } from '@/admin/services/coins-service';
import type { CoinPack, OfferState, PearlConfig } from '@/admin/types/coins';

const nf = new Intl.NumberFormat('en-IN');
type Tab = 'packs' | 'offer' | 'pearls';

const errMsg = (e: unknown, fallback: string) =>
  (e as { message?: string })?.message ?? fallback;

function fmt(v?: string | null) {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d.getTime())
    ? v
    : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>;
}

function Banner({ error, notice }: { error?: string | null; notice?: string | null }) {
  if (error) return <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>;
  if (notice) return <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>;
  return null;
}

/* ───────────── Packs ───────────── */

function PackForm({
  pack,
  onClose,
  onSaved,
}: {
  pack: CoinPack | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(pack?.pack_name ?? '');
  const [price, setPrice] = useState(pack ? String(pack.price) : '');
  const [coins, setCoins] = useState(pack ? String(pack.coins) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(price);
    const c = Number(coins);
    if (!name.trim()) return setError('Enter a pack name');
    if (!Number.isInteger(p) || p < 1) return setError('Price must be a whole number of rupees (1 or more)');
    if (!Number.isInteger(c) || c < 1) return setError('Coins must be a whole number (1 or more)');
    setSaving(true);
    setError(null);
    try {
      const input = { pack_name: name.trim(), price: p, coins: c };
      if (pack) await coinsService.updatePack(pack.id, { price: p, coins: c });
      else await coinsService.createPack(input);
      onSaved();
    } catch (err) {
      setError(errMsg(err, 'Could not save pack'));
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">{pack ? 'Edit pack' : 'New coin pack'}</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <label className="block text-xs font-medium text-slate-500">Name
          <input className={`${field} mt-1 disabled:bg-slate-50 disabled:text-slate-500`} value={name} onChange={(e) => setName(e.target.value)} maxLength={50} disabled={!!pack} />
          {pack && <span className="mt-1 block font-normal text-slate-400">The name cannot change: past purchases are linked to it. To rename, hide this pack and create a new one.</span>}
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-medium text-slate-500">Price (₹)
            <input className={`${field} mt-1`} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
          <label className="block text-xs font-medium text-slate-500">Coins
            <input className={`${field} mt-1`} inputMode="numeric" value={coins} onChange={(e) => setCoins(e.target.value)} />
          </label>
        </div>
        {pack && (pack.price !== Number(price) || pack.coins !== Number(coins)) && (
          <p className="text-xs text-amber-700">Changes apply to new purchases right away. Past purchases are not affected.</p>
        )}
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">Cancel</button>
          <button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
          </button>
        </div>
      </form>
    </div>
  );
}

function PackCard({
  pack: p,
  share,
  badges,
  busy,
  onEdit,
  onToggle,
}: {
  pack: CoinPack;
  share: number;
  badges: string[];
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
}) {
  const per100 = (p.price / p.coins) * 100;
  return (
    <div className={`flex flex-col rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md ${p.is_active ? 'border-slate-200' : 'border-dashed border-slate-300'}`}>
      <div className={`flex flex-1 flex-col p-5 ${p.is_active ? '' : 'opacity-60'}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-500"><Coins className="h-5 w-5" /></span>
            <div>
              <h3 className="font-semibold text-slate-900">{p.pack_name}</h3>
              <p className="text-xs text-slate-500">{p.is_active ? 'Shown in the app' : 'Hidden from the app'}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            {badges.map((b) => (
              <span key={b} className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ${b === 'Best value' ? 'bg-emerald-50 text-emerald-700' : 'bg-purple-50 text-purple-700'}`}>{b}</span>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-3xl font-bold tracking-tight text-slate-900">{nf.format(p.coins)}</p>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">coins</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-emerald-700">₹{nf.format(p.price)}</p>
            <p className="text-xs text-slate-500">₹{per100.toFixed(1)} per 100 coins</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
          <div><p className="text-[0.7rem] uppercase tracking-wide text-slate-400">Purchases</p><p className="text-sm font-semibold text-slate-900">{nf.format(p.purchases)}</p></div>
          <div><p className="text-[0.7rem] uppercase tracking-wide text-slate-400">Revenue</p><p className="text-sm font-semibold text-slate-900">₹{nf.format(p.revenue)}</p></div>
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-xs text-slate-500"><span>Share of revenue</span><span>{share.toFixed(0)}%</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, share)}%` }} />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
          <button
            type="button"
            role="switch"
            aria-checked={p.is_active}
            aria-label={p.is_active ? `Hide ${p.pack_name} from the app` : `Show ${p.pack_name} in the app`}
            disabled={busy}
            onClick={onToggle}
            className={`relative h-5 w-9 flex-none rounded-full transition-colors disabled:opacity-60 ${p.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`}
          >
            <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${p.is_active ? 'left-[18px]' : 'left-0.5'}`} />
          </button>
          {busy ? 'Saving…' : p.is_active ? 'Live' : 'Hidden'}
        </label>
        <button onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900">
          <Pencil className="h-3.5 w-3.5" /> Edit
        </button>
      </div>
    </div>
  );
}

function PacksTab() {
  const [packs, setPacks] = useState<CoinPack[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<CoinPack | 'new' | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setPacks(await coinsService.listPacks());
      setError(null);
    } catch (e) {
      setError(errMsg(e, 'Could not load packs'));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (p: CoinPack) => {
    setBusyId(p.id);
    try {
      await coinsService.updatePack(p.id, { is_active: !p.is_active });
      await load();
    } catch (e) {
      setError(errMsg(e, 'Could not update pack'));
    } finally {
      setBusyId(null);
    }
  };

  const live = (packs ?? []).filter((p) => p.is_active);
  const totalRevenue = (packs ?? []).reduce((s, p) => s + p.revenue, 0);
  const totalPurchases = (packs ?? []).reduce((s, p) => s + p.purchases, 0);
  // Badges only among packs shown in the app.
  const bestValueId = live.length > 1 ? [...live].sort((a, b) => a.price / a.coins - b.price / b.coins)[0].id : null;
  const mostBoughtId = live.length > 1 ? [...live].sort((a, b) => b.purchases - a.purchases)[0].id : null;
  // Live packs first, then by price.
  const ordered = [...(packs ?? [])].sort((a, b) => Number(b.is_active) - Number(a.is_active) || a.price - b.price);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">Coin packs callers can buy in the app. Hidden packs are not shown to anyone.</p>
        <button onClick={() => setEditing('new')} className="inline-flex items-center gap-1.5 self-start rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
          <Plus className="h-4 w-4" /> New pack
        </button>
      </div>
      <Banner error={error} />

      {packs && packs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            ['Packs live in the app', `${live.length} of ${packs.length}`],
            ['Total purchases', nf.format(totalPurchases)],
            ['Total revenue', `₹${nf.format(totalRevenue)}`],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">{k}</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{v}</p>
            </div>
          ))}
        </div>
      )}

      {!packs ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
      ) : packs.length === 0 ? (
        <Card><p className="py-8 text-center text-sm text-slate-500">No coin packs yet. Create the first one.</p></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {ordered.map((p) => (
            <PackCard
              key={p.id}
              pack={p}
              share={totalRevenue ? (p.revenue / totalRevenue) * 100 : 0}
              badges={[p.id === bestValueId && 'Best value', p.id === mostBoughtId && 'Most bought'].filter(Boolean) as string[]}
              busy={busyId === p.id}
              onEdit={() => setEditing(p)}
              onToggle={() => toggle(p)}
            />
          ))}
          <button
            onClick={() => setEditing('new')}
            className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 text-slate-500 transition-colors hover:border-emerald-400 hover:text-emerald-700"
          >
            <Plus className="h-6 w-6" />
            <span className="text-sm font-semibold">Add a pack</span>
          </button>
        </div>
      )}

      {editing && (
        <PackForm
          pack={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}
    </div>
  );
}

/* ───────────── Offer ───────────── */

function since(v: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(v).getTime()) / 60000));
  if (mins < 60) return `${mins} min`;
  if (mins < 1440) return `${Math.round(mins / 60)} h`;
  return `${Math.round(mins / 1440)} days`;
}
function lasted(from: string, to: string) {
  const mins = Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000));
  if (mins < 60) return `${mins} min`;
  if (mins < 1440) return `${Math.round(mins / 60)} hours`;
  const d = Math.round(mins / 1440);
  return `${d} day${d === 1 ? '' : 's'}`;
}

function OfferTab() {
  const [offer, setOffer] = useState<OfferState | null>(null);
  const [packs, setPacks] = useState<CoinPack[]>([]);
  const [pick, setPick] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [o, p] = await Promise.all([coinsService.getOffer(), coinsService.listPacks().catch(() => [] as CoinPack[])]);
      setOffer(o);
      setPacks(p.filter((x) => x.is_active).sort((x, y) => x.price - y.price));
      setError(null);
    } catch (e) {
      setError(errMsg(e, 'Could not load offer'));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(done);
      setPick(null);
      await load();
    } catch (e) {
      setError(errMsg(e, 'Action failed'));
    } finally {
      setBusy(false);
    }
  };

  if (!offer) return <div className="flex justify-center py-12">{error ? <Banner error={error} /> : <Loader2 className="h-6 w-6 animate-spin text-slate-400" />}</div>;
  const cur = offer.current;
  const running = offer.history.find((h) => !h.ended_at);
  // What callers would get: the picked percentage, otherwise the live one.
  const previewPct = pick ?? (cur.is_active ? cur.discount_percent : null);

  return (
    <div className="space-y-5">
      <Banner error={error} notice={notice} />

      {/* Status */}
      {cur.is_active ? (
        <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#f59e0b_0%,#ea580c_60%,#c2410c_100%)] p-6 text-white shadow-sm">
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 flex-none flex-col items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
                <span className="text-2xl font-extrabold leading-none">{cur.discount_percent}%</span>
                <span className="text-[0.6rem] font-semibold uppercase tracking-wider">bonus</span>
              </div>
              <div>
                <p className="flex items-center gap-2 text-lg font-bold"><span className="h-2 w-2 animate-pulse rounded-full bg-[#fff]" /> Offer is live</p>
                <p className="text-sm text-white/85">Callers get {cur.discount_percent}% extra coins on every pack.</p>
                {running && <p className="mt-0.5 text-xs text-white/75">Running for {since(running.started_at)}{running.activated_by ? ` · started by ${running.activated_by}` : ''}</p>}
              </div>
            </div>
            <button
              disabled={busy}
              onClick={() => { if (confirm('End the live offer now? Callers will see regular pack sizes again.')) run(() => coinsService.deactivateOffer(), 'Offer ended'); }}
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-orange-700 shadow-sm hover:bg-orange-50 disabled:opacity-60"
            >
              End offer
            </button>
          </div>
        </div>
      ) : (
        <Card className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><Tag className="h-6 w-6" /></div>
          <div>
            <p className="font-semibold text-slate-900">No offer running</p>
            <p className="text-sm text-slate-500">Callers see the regular pack sizes. Start one below.</p>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Pick */}
        <Card>
          <h3 className="font-semibold text-slate-900">{cur.is_active ? 'Change the offer' : 'Start an offer'}</h3>
          <p className="mt-1 text-sm text-slate-500">Pick the bonus. Starting or changing an offer sends a push notification to callers.</p>
          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7 xl:grid-cols-4 2xl:grid-cols-7">
            {offer.allowed_percents.map((pc) => {
              const live = cur.is_active && cur.discount_percent === pc;
              const picked = pick === pc;
              return (
                <button
                  key={pc}
                  onClick={() => setPick(live ? null : pc)}
                  className={`relative rounded-xl border-2 py-3 text-center transition-colors ${
                    picked ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : live ? 'border-amber-400 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="block text-lg font-bold">{pc}%</span>
                  <span className="block text-[0.65rem] font-medium uppercase tracking-wide opacity-70">{live ? 'Live' : 'bonus'}</span>
                </button>
              );
            })}
          </div>
          <button
            disabled={busy || pick === null}
            onClick={() => run(() => coinsService.activateOffer(pick as number), `${pick}% offer is live`)}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 sm:w-auto"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {pick ? `${cur.is_active ? 'Switch to' : 'Start'} the ${pick}% offer` : 'Pick a bonus above'}
          </button>
        </Card>

        {/* Preview */}
        <Card>
          <h3 className="font-semibold text-slate-900">What callers get</h3>
          <p className="mt-1 text-sm text-slate-500">
            {previewPct ? `With a ${previewPct}% bonus${pick && cur.is_active ? ' (not live yet)' : ''}.` : 'Regular pack sizes. Pick a bonus to preview it.'}
          </p>
          <ul className="mt-4 divide-y divide-slate-100">
            {packs.map((p) => {
              const extra = previewPct ? Math.round((p.coins * previewPct) / 100) : 0;
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900">{p.pack_name}</span>
                    <span className="block text-xs text-slate-500">₹{nf.format(p.price)}</span>
                  </span>
                  <span className="text-right text-sm">
                    {extra ? (
                      <>
                        <span className="text-slate-400 line-through">{nf.format(p.coins)}</span>{' '}
                        <span className="font-bold text-slate-900">{nf.format(p.coins + extra)}</span>
                        <span className="ml-1.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-xs font-semibold text-emerald-700">+{nf.format(extra)}</span>
                      </>
                    ) : (
                      <span className="font-bold text-slate-900">{nf.format(p.coins)} coins</span>
                    )}
                  </span>
                </li>
              );
            })}
            {packs.length === 0 && <li className="py-4 text-sm text-slate-500">No packs are live in the app.</li>}
          </ul>
        </Card>
      </div>

      {/* History */}
      <Card className="p-0">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-900">Offer history</h3>
        </div>
        {offer.history.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No offers have run yet.</p>
        ) : (
          <ol className="divide-y divide-slate-100">
            {offer.history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
                <span className={`flex h-10 w-14 flex-none items-center justify-center rounded-lg text-sm font-bold ${h.ended_at ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700'}`}>{h.discount_percent}%</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-slate-800">{fmt(h.started_at)} → {h.ended_at ? fmt(h.ended_at) : 'now'}</span>
                  <span className="block text-xs text-slate-500">{h.ended_at ? `Ran for ${lasted(h.started_at, h.ended_at)}` : `Live for ${since(h.started_at)}`}{h.activated_by ? ` · started by ${h.activated_by}` : ''}</span>
                </span>
                {!h.ended_at && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">Live</span>}
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}

/* ───────────── Pearls ───────────── */

const PACK_FIELDS: { key: 'starter_coins' | 'popular_coins' | 'value_coins' | 'premium_coins' | 'ultimate_coins'; label: string }[] = [
  { key: 'starter_coins', label: 'Starter' },
  { key: 'popular_coins', label: 'Popular' },
  { key: 'value_coins', label: 'Value' },
  { key: 'premium_coins', label: 'Premium' },
  { key: 'ultimate_coins', label: 'Ultimate' },
];
const ALL_PEARL_KEYS = [...PACK_FIELDS.map((f) => f.key), 'pearl_per_coin'] as const;

function PearlsTab() {
  const [cfg, setCfg] = useState<PearlConfig | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const apply = (c: PearlConfig) => {
    setCfg(c);
    setForm(Object.fromEntries(ALL_PEARL_KEYS.map((k) => [k, String(c[k])])));
  };

  useEffect(() => {
    coinsService.getPearlConfig().then(apply).catch((e) => setError(errMsg(e, 'Could not load settings')));
  }, []);

  const num = (k: string) => Number(form[k]);
  const valid = (k: string) => Number.isInteger(num(k)) && num(k) >= 1;
  const changed = cfg ? ALL_PEARL_KEYS.filter((k) => String(cfg[k]) !== form[k]) : [];
  const rate = valid('pearl_per_coin') ? num('pearl_per_coin') : 0;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const bad = ALL_PEARL_KEYS.find((k) => !valid(k));
    if (bad) return setError(`${bad === 'pearl_per_coin' ? 'Pearls per coin' : PACK_FIELDS.find((f) => f.key === bad)?.label + ' amount'} must be a whole number, 1 or more`);
    if (changed.length === 0) return setNotice('Nothing changed');
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      apply(await coinsService.updatePearlConfig(Object.fromEntries(changed.map((k) => [k, num(k)]))));
      setNotice('Pearl settings saved. They apply to new conversions right away.');
    } catch (err) {
      setError(errMsg(err, 'Could not save'));
    } finally {
      setSaving(false);
    }
  };

  if (!cfg) return <div className="flex justify-center py-12">{error ? <Banner error={error} /> : <Loader2 className="h-6 w-6 animate-spin text-slate-400" />}</div>;

  const input = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-lg font-semibold text-slate-900 outline-none focus:border-emerald-400';
  return (
    <form onSubmit={save} className="space-y-5">
      <Banner error={error} notice={notice} />

      {/* Rate */}
      <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#6366f1_0%,#7c3aed_55%,#a21caf_100%)] p-6 text-white shadow-sm">
        <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-medium text-white/80">Conversion rate</p>
            <p className="mt-1 flex items-center gap-3 text-3xl font-extrabold">
              <span className="flex items-center gap-2"><Coins className="h-7 w-7 text-amber-300" /> 1 coin</span>
              <span className="text-white/60">=</span>
              <span className="flex items-center gap-2"><Sparkles className="h-7 w-7 text-pink-200" /> {rate ? nf.format(rate) : '—'} pearls</span>
            </p>
            <p className="mt-2 text-xs text-white/75">Last changed {fmt(cfg.updated_at)}{cfg.updated_by ? ` by ${cfg.updated_by}` : ''}</p>
          </div>
          <label className="block w-40 text-sm font-medium text-white/90">
            Pearls per coin
            <input
              inputMode="numeric"
              value={form.pearl_per_coin ?? ''}
              onChange={(e) => setForm((s) => ({ ...s, pearl_per_coin: e.target.value.replace(/\D/g, '') }))}
              className="mt-1 w-full rounded-lg border border-white/30 bg-white/15 px-3 py-2 text-lg font-bold text-white outline-none placeholder:text-white/50 focus:border-white"
            />
          </label>
        </div>
      </div>

      {/* Amounts */}
      <div>
        <h3 className="font-semibold text-slate-900">Amounts users can convert</h3>
        <p className="mt-1 text-sm text-slate-500">The five coin amounts offered for conversion, and what each turns into at the rate above.</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {PACK_FIELDS.map((f) => {
            const dirty = String(cfg[f.key]) !== form[f.key];
            const pearls = valid(f.key) && rate ? num(f.key) * rate : null;
            return (
              <div key={f.key} className={`rounded-2xl border bg-white p-4 shadow-sm ${dirty ? 'border-amber-300' : 'border-slate-200'}`}>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">{f.label}</p>
                  {dirty && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[0.65rem] font-semibold text-amber-700">Changed</span>}
                </div>
                <label className="mt-3 block text-xs text-slate-500">
                  Coins
                  <input
                    inputMode="numeric"
                    aria-label={`${f.label} coins`}
                    value={form[f.key] ?? ''}
                    onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value.replace(/\D/g, '') }))}
                    className={`${input} mt-1`}
                  />
                </label>
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-violet-700">
                  <Sparkles className="h-4 w-4 flex-none" />
                  <span className="text-sm font-semibold">{pearls !== null ? `${nf.format(pearls)} pearls` : 'Enter a whole number'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
        <p className="flex-1 text-sm text-slate-500">{changed.length ? `${changed.length} unsaved change${changed.length > 1 ? 's' : ''}` : 'All changes saved'}</p>
        <button type="button" disabled={!changed.length || saving} onClick={() => { apply(cfg); setError(null); setNotice(null); }} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50">
          Reset
        </button>
        <button disabled={saving || !changed.length} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
        </button>
      </div>
    </form>
  );
}

/* ───────────── Page ───────────── */

const TABS: { id: Tab; label: string; icon: typeof Coins }[] = [
  { id: 'packs', label: 'Coin packs', icon: Coins },
  { id: 'offer', label: 'Offers', icon: Tag },
  { id: 'pearls', label: 'Pearl conversion', icon: Sparkles },
];

export function CoinsContent() {
  const [tab, setTab] = useState<Tab>('packs');
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Coins</h2>
        <p className="text-sm text-slate-500">Manage coin packages, pricing, offers and pearl conversion.</p>
      </div>
      <div className="inline-flex rounded-lg bg-slate-100 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${
              tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>
      {tab === 'packs' && <PacksTab />}
      {tab === 'offer' && <OfferTab />}
      {tab === 'pearls' && <PearlsTab />}
    </div>
  );
}
