'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle, ArrowRight, BadgeCheck, Eye, EyeOff, Headset, Loader2, Lock, Mail, ShieldCheck, Wallet,
} from 'lucide-react';
import { useAdminAuth } from '@/admin/hooks/use-auth';
import { LogoMark } from '@/components/site/logo';
import { ThemeToggle } from '@/admin/theme/theme';

const EMAIL_KEY = 'calgen_admin_last_email';

const HIGHLIGHTS = [
  { icon: Headset, title: 'Hosts and calls', text: 'See who is online and every call as it happens.' },
  { icon: Wallet, title: 'Payouts and coins', text: 'Pay withdrawals, track purchases and manage coin packs.' },
  { icon: BadgeCheck, title: 'KYC and reports', text: 'Review hosts and act on reports quickly.' },
  { icon: ShieldCheck, title: 'Roles and audit trail', text: 'Everyone sees only their part, and every change is logged.' },
];

export function AdminLoginForm() {
  const router = useRouter();
  const { login } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try { setEmail(window.localStorage.getItem(EMAIL_KEY) ?? ''); } catch { /* storage blocked */ }
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login({ email: email.trim(), password });
      try { window.localStorage.setItem(EMAIL_KEY, email.trim()); } catch { /* storage blocked */ }
      router.replace('/admin');
    } catch (err) {
      const message = (err as { message?: string })?.message;
      setError(message || 'Sign in failed. Please try again.');
      setLoading(false);
    }
  };

  const input =
    'w-full rounded-xl border border-slate-300 bg-white py-3 pl-11 pr-3 text-[0.95rem] text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 disabled:opacity-60';

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Brand panel: tablets and desktops only */}
      <aside className="relative hidden overflow-hidden bg-slate-900 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-emerald-500/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 right-0 h-[28rem] w-[28rem] rounded-full bg-teal-400/15 blur-3xl" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '26px 26px' }}
        />

        <div className="relative flex items-center gap-3">
          <LogoMark className="h-11 w-11 rounded-full shadow-lg" />
          <span className="text-xl font-bold tracking-tight text-white">Calgen</span>
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-medium text-emerald-200">Admin</span>
        </div>

        <div className="relative max-w-lg">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Run Calgen from one place.
          </h2>
          <p className="mt-3 text-base text-slate-300">Everything your team needs to keep calls, hosts and payouts running smoothly.</p>
          <ul className="mt-10 space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-white/10 text-emerald-300 ring-1 ring-white/10">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-white">{title}</p>
                  <p className="text-sm text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">&copy; {new Date().getFullYear()} Calgen Technologies</p>
      </aside>

      {/* Form */}
      <main className="admin-themed relative flex items-center justify-center bg-slate-50 px-5 py-10 sm:px-8">
        <ThemeToggle className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6" />
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark className="h-11 w-11 rounded-full shadow" />
            <span className="text-xl font-bold tracking-tight text-slate-900">Calgen</span>
            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">Admin</span>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h1>
            <p className="mt-1.5 text-sm text-slate-500">Sign in to the admin panel to continue.</p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate={false}>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                  <input
                    id="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false}
                    autoFocus={!email} value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@calgen.tech" required disabled={loading} className={input}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                  <input
                    id="password" type={show ? 'text' : 'password'} autoComplete="current-password"
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={(e) => setCapsOn(e.getModifierState('CapsLock'))} onBlur={() => setCapsOn(false)}
                    placeholder="Enter your password" required disabled={loading} className={`${input} pr-12`}
                  />
                  <button
                    type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
                    className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                </div>
                {capsOn && <p className="mt-1.5 text-xs font-medium text-amber-600">Caps Lock is on.</p>}
              </div>

              <div aria-live="polite">
                {error && (
                  <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              <button
                type="submit" disabled={loading || !email || !password}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-[0.95rem] font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
              >
                {loading ? (<><Loader2 className="h-4 w-4 animate-spin" /> Signing in...</>) : (<>Sign in <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></>)}
              </button>
            </form>
          </div>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Authorized personnel only. Activity is logged.
          </p>
          <p className="mt-2 text-center text-xs text-slate-400">Forgot your password? Ask a super admin to reset it.</p>
        </div>
      </main>
    </div>
  );
}
