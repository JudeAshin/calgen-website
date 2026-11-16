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
      if (pack) await coinsService.updatePack(pack.id, input);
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
          <input className={`${field} mt-1`} value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">Packs shown to callers in the app. Inactive packs are hidden.</p>
        <button onClick={() => setEditing('new')} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
          <Plus className="h-4 w-4" /> New pack
        </button>
      </div>
      <Banner error={error} />
      <Card className="overflow-x-auto p-0">
        {!packs ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
        ) : packs.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No coin packs yet. Create the first one.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3">Pack</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Coins</th>
                <th className="px-4 py-3">₹ per 100 coins</th>
                <th className="px-4 py-3">Purchases</th>
                <th className="px-4 py-3">Revenue</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {packs.map((p) => (
                <tr key={p.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-4 py-3 font-medium text-slate-900">{p.pack_name}</td>
                  <td className="px-4 py-3">₹{nf.format(p.price)}</td>
                  <td className="px-4 py-3">{nf.format(p.coins)}</td>
                  <td className="px-4 py-3 text-slate-500">₹{((p.price / p.coins) * 100).toFixed(1)}</td>
                  <td className="px-4 py-3">{nf.format(p.purchases)}</td>
                  <td className="px-4 py-3">₹{nf.format(p.revenue)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggle(p)}
                      disabled={busyId === p.id}
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        p.is_active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-100 text-slate-500'
                      }`}
                      title="Click to toggle"
                    >
                      {busyId === p.id ? '…' : p.is_active ? 'Active' : 'Hidden'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setEditing(p)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit pack">
                      <Pencil className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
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

function OfferTab() {
  const [offer, setOffer] = useState<OfferState | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setOffer(await coinsService.getOffer());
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

  return (
    <div className="space-y-4">
      <Banner error={error} notice={notice} />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${cur.is_active ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-400'}`}>
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {cur.is_active ? `${cur.discount_percent}% bonus coins offer is live` : 'No offer running'}
              </p>
              <p className="text-xs text-slate-500">
                {cur.is_active ? 'Callers get extra coins on every pack.' : 'Callers see regular pack sizes.'}
              </p>
            </div>
          </div>
          {cur.is_active && (
            <button
              disabled={busy}
              onClick={() => { if (confirm('End the live offer now?')) run(() => coinsService.deactivateOffer(), 'Offer ended'); }}
              className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              End offer
            </button>
          )}
        </div>
      </Card>

      <Card>
        <h3 className="text-sm font-semibold text-slate-900">{cur.is_active ? 'Change the offer' : 'Start an offer'}</h3>
        <p className="mt-1 text-xs text-slate-500">Starting or changing an offer sends a push notification to callers.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {offer.allowed_percents.map((pc) => (
            <button
              key={pc}
              onClick={() => setPick(pc)}
              className={`rounded-lg border px-4 py-2 text-sm font-semibold ${
                pick === pc ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {pc}%
            </button>
          ))}
        </div>
        <button
          disabled={busy || pick === null || (cur.is_active && pick === cur.discount_percent)}
          onClick={() => run(() => coinsService.activateOffer(pick as number), `${pick}% offer is live`)}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {pick ? `${cur.is_active ? 'Switch to' : 'Start'} ${pick}% offer` : 'Pick a percentage'}
        </button>
      </Card>

      <Card className="overflow-x-auto p-0">
        <div className="border-b border-slate-100 px-5 py-3 text-sm font-semibold text-slate-900">Offer history</div>
        {offer.history.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No offers have run yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-5 py-2">Bonus</th><th className="px-5 py-2">Started</th><th className="px-5 py-2">Ended</th>
              </tr>
            </thead>
            <tbody>
              {offer.history.map((h) => (
                <tr key={h.id} className="border-t border-slate-50">
                  <td className="px-5 py-2.5 font-medium">{h.discount_percent}%</td>
                  <td className="px-5 py-2.5 text-slate-600">{fmt(h.started_at)}</td>
                  <td className="px-5 py-2.5">
                    {h.ended_at ? <span className="text-slate-600">{fmt(h.ended_at)}</span> : <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">Running</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

/* ───────────── Pearls ───────────── */

const PEARL_FIELDS: { key: keyof Omit<PearlConfig, 'updated_by' | 'updated_at'>; label: string; hint?: string }[] = [
  { key: 'starter_coins', label: 'Starter pack (coins)' },
  { key: 'popular_coins', label: 'Popular pack (coins)' },
  { key: 'value_coins', label: 'Value pack (coins)' },
  { key: 'premium_coins', label: 'Premium pack (coins)' },
  { key: 'ultimate_coins', label: 'Ultimate pack (coins)' },
  { key: 'pearl_per_coin', label: 'Pearls per coin', hint: 'How many pearls one coin converts to.' },
];

function PearlsTab() {
  const [cfg, setCfg] = useState<PearlConfig | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const apply = (c: PearlConfig) => {
    setCfg(c);
    setForm(Object.fromEntries(PEARL_FIELDS.map((f) => [f.key, String(c[f.key])])));
  };

  useEffect(() => {
    coinsService.getPearlConfig().then(apply).catch((e) => setError(errMsg(e, 'Could not load settings')));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const patch: Record<string, number> = {};
    for (const f of PEARL_FIELDS) {
      const n = Number(form[f.key]);
      if (!Number.isInteger(n) || n < 1) return setError(`${f.label} must be a whole number, 1 or more`);
      if (cfg && n !== cfg[f.key]) patch[f.key] = n;
    }
    if (Object.keys(patch).length === 0) return setNotice('Nothing changed');
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      apply(await coinsService.updatePearlConfig(patch));
      setNotice('Pearl settings saved');
    } catch (err) {
      setError(errMsg(err, 'Could not save'));
    } finally {
      setSaving(false);
    }
  };

  if (!cfg) return <div className="flex justify-center py-12">{error ? <Banner error={error} /> : <Loader2 className="h-6 w-6 animate-spin text-slate-400" />}</div>;

  return (
    <form onSubmit={save} className="space-y-4">
      <Banner error={error} notice={notice} />
      <Card>
        <h3 className="text-sm font-semibold text-slate-900">Coin → pearl conversion</h3>
        <p className="mt-1 text-xs text-slate-500">The five pack sizes users can convert, and the pearl rate. Applies to new conversions right away.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {PEARL_FIELDS.map((f) => (
            <label key={f.key} className="block text-xs font-medium text-slate-500">
              {f.label}
              <input
                inputMode="numeric"
                value={form[f.key] ?? ''}
                onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-400"
              />
              {f.hint && <span className="mt-1 block font-normal text-slate-400">{f.hint}</span>}
            </label>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-400">Last updated {fmt(cfg.updated_at)}</p>
        <button disabled={saving} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save settings
        </button>
      </Card>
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
