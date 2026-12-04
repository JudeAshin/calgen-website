'use client';

import { useCallback, useEffect, useState } from 'react';
import { History, Loader2, RefreshCw } from 'lucide-react';
import { gameSettingsService } from '@/admin/services/ops-service';
import { ErrorBox, PageHead, errMsg, field, fmtDate } from '@/admin/components/shared/bits';
import type { GameSetting, GameSettingHistory } from '@/admin/types/ops';
import { labelOf } from '@/admin/lib/labels';
import { GAME_TAGLINE, GameArt } from '@/admin/components/game-settings/game-art';

// Games that exist in the backend but are not live in the app yet. Not shown here until they launch.
const NOT_LIVE = new Set(['chess']);


function GameCard({ g, onSaved }: { g: GameSetting; onSaved: () => void }) {
  const [mins, setMins] = useState(String(g.expected_minutes));
  const [full, setFull] = useState(String(g.full_bonus));
  const [half, setHalf] = useState(String(g.half_bonus));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<GameSettingHistory[] | null>(null);

  useEffect(() => { setMins(String(g.expected_minutes)); setFull(String(g.full_bonus)); setHalf(String(g.half_bonus)); }, [g]);

  const changed = mins !== String(g.expected_minutes) || full !== String(g.full_bonus) || half !== String(g.half_bonus);

  const save = async () => {
    setBusy(true); setError(null); setSaved(false);
    try {
      await gameSettingsService.update(g.game_type, { expectedMinutes: Number(mins), fullBonus: Number(full), halfBonus: Number(half) });
      setSaved(true); onSaved();
      if (history) setHistory((await gameSettingsService.history(g.game_type)).data);
    } catch (e) { setError(errMsg(e, 'Could not save')); }
    finally { setBusy(false); }
  };

  const toggleHistory = async () => {
    if (history) { setHistory(null); return; }
    try { setHistory((await gameSettingsService.history(g.game_type)).data); } catch (e) { setError(errMsg(e, 'Could not load history')); }
  };

  const num = (v: string, set: (s: string) => void, id: string, text: string, hint: string) => (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-slate-500">{text}</label>
      <input id={id} inputMode="numeric" value={v} onChange={(e) => { set(e.target.value.replace(/\D/g, '')); setSaved(false); }} className={`${field} w-full`} />
      <p className="mt-1 text-[0.7rem] text-slate-400">{hint}</p>
    </div>
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="relative h-36">
        <GameArt type={g.game_type} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
          <div>
            <h3 className="text-xl font-bold text-white drop-shadow">{labelOf(g.game_type)}</h3>
            {GAME_TAGLINE[g.game_type] && <p className="text-xs text-white/85">{GAME_TAGLINE[g.game_type]}</p>}
          </div>
          <span className="whitespace-nowrap rounded-full bg-black/40 px-2.5 py-1 text-[0.7rem] font-medium text-white backdrop-blur">
            {g.updated_by ? `Edited ${fmtDate(g.updated_at)}` : 'Starting values'}
          </span>
        </div>
      </div>
      <div className="p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {num(mins, setMins, `${g.game_type}-m`, 'Expected minutes', 'Time the game should last (1–240)')}
        {num(full, setFull, `${g.game_type}-f`, 'Full bonus', 'Paid when finished on time (0–10000)')}
        {num(half, setHalf, `${g.game_type}-h`, 'Half bonus', 'Paid for a partial finish; at most the full bonus')}
      </div>
      <p className="mt-3 text-xs text-slate-500">These affect host pay. A change applies to games invited after you save it.</p>
      <div className="mt-3"><ErrorBox message={error} /></div>
      <div className="mt-3 flex items-center gap-3">
        <button onClick={save} disabled={busy || !changed || !mins || !full || !half} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save
        </button>
        {saved && <span className="text-sm text-emerald-700">Saved</span>}
        <button onClick={toggleHistory} className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"><History className="h-3.5 w-3.5" /> {history ? 'Hide history' : 'History'}</button>
      </div>
      {history && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          {history.length === 0 ? <p className="text-sm text-slate-500">No changes yet.</p> : (
            <ul className="space-y-2 text-xs text-slate-600">
              {history.map((h) => (
                <li key={h.id} className="rounded-lg bg-slate-50 px-3 py-2">
                  <span className="text-slate-400">{fmtDate(h.changed_at)}</span>
                  <p>{h.old_values.expectedMinutes}→{h.new_values.expectedMinutes} min · full {h.old_values.fullBonus}→{h.new_values.fullBonus} · half {h.old_values.halfBonus}→{h.new_values.halfBonus}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      </div>
    </div>
  );
}

export function GameSettingsContent() {
  const [rows, setRows] = useState<GameSetting[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setRows((await gameSettingsService.list()).data.filter((g) => !NOT_LIVE.has(g.game_type))); }
    catch (e) { setError(errMsg(e, 'Could not load game settings')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-5">
      <PageHead
        title="Game Settings"
        blurb="For each game played on a call: how long it should last and the bonus the host earns."
        actions={<button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>}
      />
      <ErrorBox message={error} />
      {!rows ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
        : rows.length === 0 ? <p className="py-16 text-center text-sm text-slate-500">No games configured.</p>
        : <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">{rows.map((g) => <GameCard key={g.game_type} g={g} onSaved={load} />)}</div>}
    </div>
  );
}
