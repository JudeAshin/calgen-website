'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CalendarDays, Check, ChevronRight, Clock, Eye, EyeOff, Gamepad2, KeyRound, Loader2, Lock, Mail, Moon,
  Palette, ShieldCheck, Sun, UserCog, UserRound, type LucideIcon,
} from 'lucide-react';
import { adminsService } from '@/admin/services/ops-service';
import { useAdminAuth } from '@/admin/hooks/use-auth';
import { useAdminTheme } from '@/admin/theme/theme';
import { NAV, ROLE_BLURB, ROLE_LABEL, ROLE_STYLE, canOpen, type AdminRole } from '@/admin/lib/roles';
import { ErrorBox, Pill, ago, errMsg, field, fmtDate } from '@/admin/components/shared/bits';
import type { AdminAccount } from '@/admin/types/ops';

type SectionId = 'account' | 'security' | 'appearance' | 'access' | 'platform';

const SECTIONS: { id: SectionId; label: string; icon: LucideIcon; hint: string; superOnly?: boolean }[] = [
  { id: 'account', label: 'Account', icon: UserRound, hint: 'Your details' },
  { id: 'security', label: 'Security', icon: KeyRound, hint: 'Password' },
  { id: 'appearance', label: 'Appearance', icon: Palette, hint: 'Light or dark' },
  { id: 'access', label: 'Access', icon: ShieldCheck, hint: 'What you can open' },
  { id: 'platform', label: 'Platform', icon: UserCog, hint: 'Team and games', superOnly: true },
];

function Panel({ title, blurb, children }: { title: string; blurb: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-6 py-5">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="mt-0.5 text-sm text-slate-500">{blurb}</p>
      </header>
      <div className="px-6 py-6">{children}</div>
    </section>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
      <Icon className="mt-0.5 h-4 w-4 flex-none text-slate-400" />
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <div className="truncate text-sm font-medium text-slate-900">{value}</div>
      </div>
    </div>
  );
}

/* ───────────── Account ───────────── */

function AccountSection({ me }: { me: AdminAccount | null }) {
  const { user } = useAdminAuth();
  const role = (me?.role ?? user?.role) as AdminRole | undefined;
  return (
    <Panel title="Account" blurb="Your details on the admin panel. Ask a super admin to change your name or role.">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <InfoRow icon={UserRound} label="Name" value={me?.name ?? user?.name ?? '—'} />
        <InfoRow icon={Mail} label="Email" value={me?.email ?? user?.email ?? '—'} />
        <InfoRow icon={ShieldCheck} label="Role" value={role ? <Pill className={ROLE_STYLE[role]}>{ROLE_LABEL[role]}</Pill> : '—'} />
        <InfoRow icon={Clock} label="Last sign-in" value={me?.last_login_at ? `${ago(me.last_login_at)} · ${fmtDate(me.last_login_at)}` : '—'} />
        <InfoRow icon={CalendarDays} label="Member since" value={me?.created_at ? fmtDate(me.created_at, false) : '—'} />
        <InfoRow icon={Check} label="Status" value={me ? (me.is_active ? 'Active' : 'Disabled') : 'Active'} />
      </div>
      {role && <p className="mt-5 text-sm text-slate-600"><span className="font-medium text-slate-900">{ROLE_LABEL[role]}:</span> {ROLE_BLURB[role]}.</p>}
    </Panel>
  );
}

/* ───────────── Security ───────────── */

function strength(pw: string): { score: 0 | 1 | 2 | 3; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'bg-slate-200' };
  let s = 0;
  if (pw.length >= 10) s++;
  if (pw.length >= 14) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw) && /\d/.test(pw)) s++;
  if (pw.length < 10) return { score: 1, label: 'Too short', color: 'bg-red-500' };
  if (s <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
  if (s === 2) return { score: 2, label: 'Good', color: 'bg-amber-500' };
  return { score: 3, label: 'Strong', color: 'bg-emerald-500' };
}

function PasswordInput({ id, label, value, onChange, autoComplete }: { id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input id={id} type={show ? 'text' : 'password'} autoComplete={autoComplete} required value={value} onChange={(e) => onChange(e.target.value)} className={`${field} w-full py-2.5 pl-9 pr-10`} />
        <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

function SecuritySection() {
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const st = strength(next);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setDone(false);
    if (next.length < 10) { setError('The new password must be at least 10 characters.'); return; }
    if (next !== again) { setError('The two new passwords do not match.'); return; }
    if (next === cur) { setError('The new password must be different from the current one.'); return; }
    setBusy(true);
    try { await adminsService.changeOwnPassword(cur, next); setDone(true); setCur(''); setNext(''); setAgain(''); }
    catch (err) { setError(errMsg(err, 'Could not change the password')); }
    finally { setBusy(false); }
  };

  return (
    <Panel title="Security" blurb="Change the password you sign in with.">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <form onSubmit={submit} className="max-w-md space-y-4">
          <ErrorBox message={error} />
          {done && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Your password was changed.</div>}
          <PasswordInput id="p-cur" label="Current password" value={cur} onChange={setCur} autoComplete="current-password" />
          <div>
            <PasswordInput id="p-new" label="New password" value={next} onChange={setNext} autoComplete="new-password" />
            {next && (
              <div className="mt-2">
                <div className="flex gap-1">
                  {[1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${st.score >= i ? st.color : 'bg-slate-200'}`} />)}
                </div>
                <p className="mt-1 text-xs text-slate-500">{st.label}</p>
              </div>
            )}
          </div>
          <PasswordInput id="p-again" label="Confirm new password" value={again} onChange={setAgain} autoComplete="new-password" />
          {again && next !== again && <p className="text-xs text-red-600">The passwords do not match yet.</p>}
          <button disabled={busy || !cur || !next || !again} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Update password
          </button>
        </form>
        <aside className="h-fit rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600">
          <p className="font-medium text-slate-900">A good password</p>
          <ul className="mt-2 space-y-1.5">
            {['At least 10 characters', 'Mix of upper and lower case and numbers', 'Not used on any other site'].map((t) => (
              <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 flex-none text-emerald-600" /> {t}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">Forgot it? A super admin can reset it from Team Members.</p>
        </aside>
      </div>
    </Panel>
  );
}

/* ───────────── Appearance ───────────── */

function MiniPanel({ dark }: { dark: boolean }) {
  const c = dark
    ? { page: '#0b1220', side: '#0f172a', card: '#121b2e', line: '#263249', text: '#cbd5e1' }
    : { page: '#f8fafc', side: '#0f172a', card: '#ffffff', line: '#e2e8f0', text: '#cbd5e1' };
  return (
    <div className="flex h-28 overflow-hidden rounded-lg border" style={{ background: c.page, borderColor: c.line }}>
      <div className="w-1/4 space-y-1.5 p-2" style={{ background: c.side }}>
        <div className="h-2 w-3/4 rounded bg-emerald-500" />
        {[0, 1, 2].map((i) => <div key={i} className="h-1.5 w-2/3 rounded" style={{ background: '#334155' }} />)}
      </div>
      <div className="flex-1 space-y-2 p-2.5">
        <div className="h-2 w-1/3 rounded" style={{ background: dark ? '#e2e8f0' : '#0f172a' }} />
        <div className="grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((i) => <div key={i} className="h-8 rounded border" style={{ background: c.card, borderColor: c.line }} />)}
        </div>
        <div className="h-9 rounded border" style={{ background: c.card, borderColor: c.line }} />
      </div>
    </div>
  );
}

function AppearanceSection() {
  const { theme, toggle } = useAdminTheme();
  const option = (value: 'light' | 'dark', label: string, Icon: LucideIcon) => {
    const active = theme === value;
    return (
      <button
        type="button"
        onClick={() => { if (!active) toggle(); }}
        aria-pressed={active}
        className={`rounded-2xl border-2 p-3 text-left ${active ? 'border-emerald-500 ring-4 ring-emerald-500/15' : 'border-slate-200 hover:border-slate-300'}`}
      >
        <MiniPanel dark={value === 'dark'} />
        <div className="mt-3 flex items-center justify-between px-1">
          <span className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Icon className="h-4 w-4" /> {label}</span>
          {active
            ? <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="h-3.5 w-3.5" /></span>
            : <span className="h-5 w-5 rounded-full border-2 border-slate-300" />}
        </div>
      </button>
    );
  };
  return (
    <Panel title="Appearance" blurb="Choose how the panel looks. Saved on this device only.">
      <div className="grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
        {option('light', 'Light', Sun)}
        {option('dark', 'Dark', Moon)}
      </div>
      <p className="mt-4 text-xs text-slate-500">You can also switch any time with the sun/moon button at the top of every page.</p>
    </Panel>
  );
}

/* ───────────── Access ───────────── */

function AccessSection() {
  const { user } = useAdminAuth();
  const groups = Array.from(new Set(NAV.map((n) => n.group)));
  return (
    <Panel title="Access" blurb="The pages your role can open. A super admin can change your role.">
      <div className="space-y-5">
        {groups.map((g) => (
          <div key={g}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{g}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {NAV.filter((n) => n.group === g && !n.hidden).map((n) => {
                const ok = canOpen(user?.role, n);
                return (
                  <div key={n.href} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${ok ? 'border-slate-200' : 'border-dashed border-slate-200 opacity-60'}`}>
                    <n.icon className={`h-4 w-4 flex-none ${ok ? 'text-emerald-600' : 'text-slate-400'}`} />
                    <span className="flex-1 text-sm text-slate-800">{n.label}</span>
                    {ok ? <Check className="h-4 w-4 text-emerald-600" /> : <Lock className="h-4 w-4 text-slate-400" />}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ───────────── Platform (super admin) ───────────── */

function PlatformSection() {
  const items = [
    { href: '/admin/admins', icon: UserCog, label: 'Team members and roles', text: 'Add people to the panel, change roles, reset passwords.' },
    { href: '/admin/game-settings', icon: Gamepad2, label: 'Game settings', text: 'Game length and host bonus for each live game.' },
    { href: '/admin/audit-log', icon: Clock, label: 'Activity log', text: 'Who changed what, and when.' },
  ];
  return (
    <Panel title="Platform" blurb="Settings that affect everyone. Only super admins see this.">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {items.map(({ href, icon: Icon, label, text }) => (
          <Link key={href} href={href} className="group rounded-xl border border-slate-200 p-4 transition-colors hover:border-emerald-400">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Icon className="h-5 w-5" /></span>
            <p className="mt-3 flex items-center justify-between text-sm font-semibold text-slate-900">{label}<ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-600" /></p>
            <p className="mt-1 text-xs text-slate-500">{text}</p>
          </Link>
        ))}
      </div>
    </Panel>
  );
}

/* ───────────── Page ───────────── */

export function SettingsContent() {
  const { user } = useAdminAuth();
  const [me, setMe] = useState<AdminAccount | null>(null);
  const [section, setSection] = useState<SectionId>('account');
  const role = (me?.role ?? user?.role) as AdminRole | undefined;
  const isSuper = role === 'super_admin';
  const sections = SECTIONS.filter((s) => !s.superOnly || isSuper);

  useEffect(() => { adminsService.me().then((r) => setMe(r.data)).catch(() => undefined); }, []);

  return (
    <div className="space-y-6">
      {/* Profile banner */}
      <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#059669_0%,#047857_55%,#115e59_100%)] p-6 text-white shadow-sm sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/5" />
        <div className="relative flex flex-wrap items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-2xl font-bold ring-4 ring-white/20">
            {(me?.name ?? user?.name ?? 'A').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold">{me?.name ?? user?.name}</h1>
            <p className="truncate text-sm text-white/80">{me?.email ?? user?.email}</p>
          </div>
          <div className="flex flex-col items-start gap-1 sm:items-end">
            {role && <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">{ROLE_LABEL[role]}</span>}
            {me?.last_login_at && <span className="text-xs text-white/75">Signed in {ago(me.last_login_at)}</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Section menu: a column on desktop, a scrollable row on phones */}
        <nav aria-label="Settings sections" className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
          {sections.map(({ id, label, icon: Icon, hint }) => {
            const active = section === id;
            return (
              <button
                key={id}
                onClick={() => setSection(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-none items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors lg:w-full ${
                  active ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:bg-white/60 hover:text-slate-800'
                }`}
              >
                <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-lg ${active ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block whitespace-nowrap text-sm font-semibold">{label}</span>
                  <span className="hidden text-xs text-slate-500 lg:block">{hint}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          {section === 'account' && <AccountSection me={me} />}
          {section === 'security' && <SecuritySection />}
          {section === 'appearance' && <AppearanceSection />}
          {section === 'access' && <AccessSection />}
          {section === 'platform' && isSuper && <PlatformSection />}
        </div>
      </div>
    </div>
  );
}
