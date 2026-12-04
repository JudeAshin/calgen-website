'use client';

import { useEffect, useState } from 'react';
import { Loader2, Mail, X } from 'lucide-react';
import { submissionsService } from '@/admin/services/submissions-service';
import type { Submission, SubmissionStatus } from '@/admin/types/submissions';

export const STATUS_LABEL: Record<SubmissionStatus, string> = { new: 'New', in_progress: 'In progress', done: 'Done' };
export const STATUS_STYLE: Record<SubmissionStatus, string> = {
  new: 'border-amber-200 bg-amber-50 text-amber-700',
  in_progress: 'border-sky-200 bg-sky-50 text-sky-700',
  done: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};
export const SUBJECT_LABEL: Record<string, string> = {
  general: 'General inquiry',
  support: 'Technical support',
  billing: 'Billing or payments',
  host: 'Host application',
  report: 'Report a user or content',
  feedback: 'Feedback or feature request',
};
const fmt = (v: string) =>
  new Date(v).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function SubmissionDrawer({ item, onClose, onChanged }: { item: Submission | null; onClose: () => void; onChanged: () => void }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<Submission | null>(item);

  useEffect(() => { setCurrent(item); setNote(item?.admin_note ?? ''); setError(null); }, [item]);

  if (!current) return null;
  const s = current;

  const save = async (body: { status?: SubmissionStatus; admin_note?: string }) => {
    setBusy(true);
    setError(null);
    try {
      const r = await submissionsService.update(s.id, body);
      setCurrent(r.data);
      onChanged();
    } catch (e) {
      setError((e as { message?: string })?.message ?? 'Could not save');
    } finally {
      setBusy(false);
    }
  };

  const noteChanged = note.trim() !== (s.admin_note ?? '');

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">{s.type === 'contact' ? 'Contact message' : 'Host application'}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}

          <div>
            <p className="text-lg font-semibold text-slate-900">{s.name}</p>
            <a href={`mailto:${s.email}`} className="inline-flex items-center gap-1.5 text-sm text-emerald-700 hover:underline">
              <Mail className="h-3.5 w-3.5" /> {s.email}
            </a>
            <p className="mt-1 text-xs text-slate-400">Received {fmt(s.created_at)}</p>
          </div>

          {s.subject && (
            <div>
              <p className="text-xs text-slate-400">Topic</p>
              <p className="text-sm font-medium text-slate-900">{SUBJECT_LABEL[s.subject] ?? s.subject}</p>
            </div>
          )}

          {s.extra?.gender && (
            <div>
              <p className="text-xs text-slate-400">Gender</p>
              <p className="text-sm font-medium capitalize text-slate-900">{s.extra.gender.replace('-', ' ')}</p>
            </div>
          )}
          {s.extra?.languages && (
            <div>
              <p className="text-xs text-slate-400">Languages</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {s.extra.languages.map((l) => (
                  <span key={l} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">{l}</span>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs text-slate-400">{s.type === 'contact' ? 'Message' : 'Bio'}</p>
            <p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-800">{s.message}</p>
          </div>

          <div>
            <p className="text-xs text-slate-400">Status</p>
            <div className="mt-1 inline-flex rounded-lg bg-slate-100 p-1">
              {(['new', 'in_progress', 'done'] as SubmissionStatus[]).map((st) => (
                <button
                  key={st}
                  disabled={busy}
                  onClick={() => st !== s.status && save({ status: st })}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${s.status === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {STATUS_LABEL[st]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="note" className="text-xs text-slate-400">Internal note</label>
            <textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Only admins see this"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
            <button
              disabled={busy || !noteChanged}
              onClick={() => save({ admin_note: note })}
              className="mt-2 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save note
            </button>
          </div>
        </div>

        <div className="border-t border-slate-200 px-5 py-4">
          <a
            href={`mailto:${s.email}?subject=${encodeURIComponent(`Re: ${s.type === 'contact' ? SUBJECT_LABEL[s.subject ?? ''] ?? 'your message' : 'your Calgen host application'}`)}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Mail className="h-4 w-4" /> Reply by email
          </a>
        </div>
      </div>
    </div>
  );
}
