'use client';

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
export const inr = (n: number) => `₹${nf.format(n)}`;
export const errMsg = (e: unknown, fallback: string) => (e as { message?: string })?.message ?? fallback;

export function fmtDate(v?: string | null, withTime = true) {
  if (!v) return '—';
  const d = new Date(v);
  if (isNaN(d.getTime())) return v;
  return d.toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function ago(v?: string | null) {
  if (!v) return 'never';
  const mins = Math.max(0, Math.round((Date.now() - new Date(v).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
  return `${Math.round(mins / 1440)}d ago`;
}

export function duration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h) return `${h}h ${String(m).padStart(2, '0')}m`;
  return m ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export const field =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400 disabled:bg-slate-50';

export function Stat({ label, value, hint, icon: Icon, color }: { label: string; value: ReactNode; hint?: string; icon: LucideIcon; color: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${color}`}><Icon className="h-4 w-4" /></div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Pill({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

export function Pager({ page, totalPages, total, onPage }: { page: number; totalPages: number; total: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
      <span>{total} total</span>
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium disabled:opacity-40">Previous</button>
        <span>Page {page} of {totalPages}</span>
        <button disabled={page >= totalPages} onClick={() => onPage(page + 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}

export function ErrorBox({ message }: { message: string | null }) {
  if (!message) return null;
  return <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</div>;
}

export function Drawer({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100" aria-label="Close">✕</button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="border-t border-slate-200 px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative flex max-h-[90dvh] w-full max-w-md flex-col rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100" aria-label="Close">✕</button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  );
}

export function PageHead({ title, blurb, actions }: { title: string; blurb: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-500">{blurb}</p>
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

/* ── Shared visual pieces for the card layouts ─────────────────────────── */

// Fixed colours (not palette classes) so avatars look the same in light and dark mode.
const AVATAR_GRADIENTS = [
  'linear-gradient(135deg,#10b981,#047857)', 'linear-gradient(135deg,#6366f1,#4338ca)', 'linear-gradient(135deg,#f59e0b,#c2410c)',
  'linear-gradient(135deg,#ec4899,#9d174d)', 'linear-gradient(135deg,#0ea5e9,#0369a1)', 'linear-gradient(135deg,#8b5cf6,#6d28d9)',
  'linear-gradient(135deg,#14b8a6,#0f766e)', 'linear-gradient(135deg,#f43f5e,#be123c)',
];

export function initials(name?: string | null) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
}

export function Avatar({ name, src, size = 44, ring, gradient }: { name?: string | null; src?: string | null; size?: number; ring?: string; gradient?: string }) {
  let h = 0;
  for (const c of name ?? '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const style = { width: size, height: size, background: gradient ?? AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length], fontSize: size * 0.36 };
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" style={{ width: size, height: size }} className={`flex-none rounded-full object-cover ${ring ?? ''}`} />
  ) : (
    <span style={style} className={`flex flex-none items-center justify-center rounded-full font-bold text-[#fff] ${ring ?? ''}`}>{initials(name)}</span>
  );
}

export function ViewToggle<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string; icon: LucideIcon }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="View">
      {options.map((o) => (
        <button key={o.id} type="button" onClick={() => onChange(o.id)} aria-pressed={value === o.id} title={o.label}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium ${value === o.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
          <o.icon className="h-4 w-4" /><span className="hidden sm:inline">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Coloured stat tile with a soft tinted icon, used on the card-style pages. */
export function GlowStat({ label, value, hint, icon: Icon, tone }: { label: string; value: ReactNode; hint?: string; icon: LucideIcon; tone: 'emerald' | 'sky' | 'amber' | 'rose' | 'violet' | 'slate' }) {
  const t = {
    emerald: 'from-emerald-500/15 text-emerald-600', sky: 'from-sky-500/15 text-sky-600', amber: 'from-amber-500/15 text-amber-600',
    rose: 'from-rose-500/15 text-rose-600', violet: 'from-violet-500/15 text-violet-600', slate: 'from-slate-500/10 text-slate-600',
  }[tone];
  return (
    <div className={`relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm`}>
      <div aria-hidden className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${t} to-transparent`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200 ${t.split(' ')[1]}`}><Icon className="h-5 w-5" /></span>
      </div>
    </div>
  );
}
