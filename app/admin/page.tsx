'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Coins,
  Flag,
  HandCoins,
  IndianRupee,
  PhoneCall,
  RefreshCw,
  Users,
  Wallet,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import { statsService } from '@/admin/services/stats-service';
import type { AdminApiError } from '@/admin/services/adminApi';
import type { DashboardStats, TrendPoint } from '@/admin/types/stats';
import { useAdminAuth } from '@/admin/hooks/use-auth';
import { GlowStat } from '@/admin/components/shared/bits';

const nf = new Intl.NumberFormat('en-IN');
const inr = (n: number) => `₹${nf.format(Math.round(n))}`;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** Change from the day before, from the last two points of a daily trend. */
function dayChange(points: TrendPoint[]) {
  if (points.length < 2) return null;
  const today = points[points.length - 1].value;
  const prev = points[points.length - 2].value;
  if (prev === 0) return today === 0 ? { pct: 0, up: true } : null;
  return { pct: Math.round(((today - prev) / prev) * 100), up: today >= prev };
}

function Change({ points }: { points: TrendPoint[] }) {
  const c = dayChange(points);
  if (!c) return null;
  const Icon = c.up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold ${c.up ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
      <Icon className="h-3.5 w-3.5" />{Math.abs(c.pct)}%
    </span>
  );
}

function TrendCard({ title, points, format, color }: { title: string; points: TrendPoint[]; format?: (n: number) => string; color: string }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  const total = points.reduce((s, p) => s + p.value, 0);
  const fmt = format ?? ((n: number) => nf.format(n));
  const today = points[points.length - 1];
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="mt-1 text-2xl font-bold text-slate-900">{today ? fmt(today.value) : '—'} <span className="text-xs font-medium text-slate-400">today</span></p>
        </div>
        <div className="text-right">
          <Change points={points} />
          <p className="mt-1 text-xs text-slate-500">vs yesterday</p>
        </div>
      </div>
      <div className="mt-4 flex h-28 items-end gap-1 sm:gap-2">
        {points.map((p, i) => {
          const last = i === points.length - 1;
          return (
            <div key={p.date} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1" title={`${p.date}: ${fmt(p.value)}`}>
              <div className="flex w-full flex-1 items-end">
                <div className="w-full rounded-t-md" style={{ height: `${Math.max(p.value > 0 ? 6 : 2, (p.value / max) * 100)}%`, background: color, opacity: last ? 1 : 0.45 }} />
              </div>
              <span className={`text-[0.6rem] ${last ? 'font-semibold text-slate-700' : 'text-slate-400'}`}>{p.date.slice(8)}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">Last {points.length} days: <span className="font-semibold text-slate-700">{fmt(total)}</span></p>
    </div>
  );
}

function AttentionCard({ href, label, count, icon: Icon, action }: { href: string; label: string; count: number; icon: LucideIcon; action: string }) {
  const waiting = count > 0;
  return (
    <Link
      href={href}
      className={`group relative overflow-hidden rounded-2xl border p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
        waiting ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-start justify-between">
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${waiting ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-400'}`}>
          <Icon className="h-5 w-5" />
        </span>
        <span className={`text-3xl font-extrabold ${waiting ? 'text-amber-700' : 'text-slate-300'}`}>{count}</span>
      </div>
      <p className="mt-4 font-semibold text-slate-900">{label}</p>
      <p className={`mt-1 flex items-center gap-1 text-sm font-medium ${waiting ? 'text-amber-700' : 'text-slate-400'}`}>
        {waiting ? action : 'All clear'} {waiting && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
      </p>
    </Link>
  );
}

export default function AdminDashboardPage() {
  const { user } = useAdminAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await statsService.getDashboardStats());
    } catch (e) {
      setError((e as AdminApiError)?.message ?? 'Could not load stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const dash = '—';
  const s = stats;
  const waiting = s ? s.queues.kyc_pending + s.queues.reports_open + s.queues.withdrawals_pending : 0;

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#059669_0%,#047857_50%,#115e59_100%)] p-6 text-[#fff] shadow-sm sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#fff]/10" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-[#fff]/5" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-[#fff]/80">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{greeting()}, {user?.name?.split(' ')[0] ?? 'there'}</h2>
            <p className="mt-1 text-sm text-[#fff]/85">
              {s ? (waiting > 0 ? `${waiting} item${waiting === 1 ? '' : 's'} waiting on the team.` : 'Nothing is waiting on the team. All clear.') : 'Loading the latest numbers…'}
            </p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#fff]/15 px-3 py-2 text-sm font-medium text-[#fff] ring-1 ring-[#fff]/25 hover:bg-[#fff]/25 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: 'Calls live now', value: s ? nf.format(s.calls.active_now) : dash, icon: PhoneCall },
            { label: 'Hosts online', value: s ? nf.format(s.hosts.online) : dash, icon: Wifi },
            { label: 'Sales in last 24h', value: s ? inr(s.revenue.last_24h_inr) : dash, icon: IndianRupee },
            { label: 'New users this week', value: s ? nf.format(s.users.new_7d) : dash, icon: Users },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-xl bg-[#fff]/10 px-4 py-3 ring-1 ring-[#fff]/15 backdrop-blur-sm">
              <p className="flex items-center gap-1.5 text-xs text-[#fff]/80"><Icon className="h-3.5 w-3.5" /> {label}</p>
              <p className="mt-1 text-xl font-bold">{value}</p>
            </div>
          ))}
        </div>
        {s && <p className="relative mt-4 text-xs text-[#fff]/70">Updated {new Date(s.generated_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>}
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {/* Needs attention */}
      <section>
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Needs attention</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <AttentionCard href="/admin/kyc" label="KYC waiting for review" count={s?.queues.kyc_pending ?? 0} icon={BadgeCheck} action="Review KYC" />
          <AttentionCard href="/admin/reports" label="Open reports" count={s?.queues.reports_open ?? 0} icon={Flag} action="Review reports" />
          <AttentionCard href="/admin/withdrawals" label="Withdrawals to pay" count={s?.queues.withdrawals_pending ?? 0} icon={Wallet} action="Pay hosts" />
        </div>
      </section>

      {/* Key numbers */}
      <section>
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Platform totals</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <GlowStat label="Users" value={s ? nf.format(s.users.total) : dash} hint={s ? `${nf.format(s.users.callers)} callers · ${nf.format(s.users.hosts)} hosts` : undefined} icon={Users} tone="sky" />
          <GlowStat label="Hosts" value={s ? nf.format(s.hosts.total) : dash} hint={s ? `${nf.format(s.hosts.verified)} voice verified` : undefined} icon={BadgeCheck} tone="emerald" />
          <GlowStat label="Completed calls" value={s ? nf.format(s.calls.completed) : dash} hint={s ? `${nf.format(s.calls.talk_minutes)} min talk time · ${nf.format(s.calls.last_24h)} in 24h` : undefined} icon={PhoneCall} tone="violet" />
          <GlowStat label="Coin sales" value={s ? inr(s.revenue.total_inr) : dash} hint={s ? `${nf.format(s.revenue.purchases)} purchases · ${nf.format(s.revenue.total_coins)} coins` : undefined} icon={Coins} tone="amber" />
          <GlowStat label="Sales (30 days)" value={s ? inr(s.revenue.last_30d_inr) : dash} hint={s ? `${inr(s.revenue.last_24h_inr)} in the last 24h` : undefined} icon={IndianRupee} tone="emerald" />
          <GlowStat label="Platform commission" value={s ? inr(s.revenue.platform_commission) : dash} hint={s ? `Hosts earned ${inr(s.revenue.host_earnings)}` : undefined} icon={HandCoins} tone="rose" />
          <GlowStat label="Waiting to be paid" value={s ? inr(s.withdrawals.pending_amount) : dash} hint={s ? `${s.withdrawals.pending_count} withdrawal request${s.withdrawals.pending_count === 1 ? '' : 's'}` : undefined} icon={Wallet} tone="amber" />
          <GlowStat label="Paid to hosts" value={s ? inr(s.withdrawals.paid_amount) : dash} hint={s ? `${s.withdrawals.paid_count} withdrawal${s.withdrawals.paid_count === 1 ? '' : 's'} paid` : undefined} icon={Wallet} tone="slate" />
        </div>
      </section>

      {/* Trends */}
      {s && (
        <section>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Trends</h3>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <TrendCard title="Calls per day" points={s.trends.calls} color="#8b5cf6" />
            <TrendCard title="Coin sales per day" points={s.trends.sales_inr} format={inr} color="#f59e0b" />
            <TrendCard title="New users per day" points={s.trends.new_users} color="#0ea5e9" />
          </div>
        </section>
      )}
    </div>
  );
}
