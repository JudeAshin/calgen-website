'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Coins,
  Flag,
  IndianRupee,
  PhoneCall,
  RefreshCw,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { statsService } from '@/admin/services/stats-service';
import type { AdminApiError } from '@/admin/services/adminApi';
import type { DashboardStats, TrendPoint } from '@/admin/types/stats';

const nf = new Intl.NumberFormat('en-IN');
const inr = (n: number) => `₹${nf.format(Math.round(n))}`;

function StatCard(props: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  color: string;
}) {
  const { label, value, hint, icon: Icon, color } = props;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${color}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function TrendBars({ title, points, format }: { title: string; points: TrendPoint[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  const total = points.reduce((s, p) => s + p.value, 0);
  const fmt = format ?? ((n: number) => nf.format(n));
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <span className="text-xs text-slate-500">7 days: {fmt(total)}</span>
      </div>
      <div className="mt-4 flex h-28 items-end gap-2">
        {points.map((p) => (
          <div key={p.date} className="flex h-full flex-1 flex-col items-center gap-1" title={`${p.date}: ${fmt(p.value)}`}>
            <div className="flex w-full flex-1 items-end">
              <div
                className="w-full rounded-t bg-emerald-500/80"
                style={{ height: `${Math.max(p.value > 0 ? 6 : 2, (p.value / max) * 100)}%` }}
              />
            </div>
            <span className="text-[0.6rem] text-slate-400">{p.date.slice(8)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function QueueLink({ href, label, count, icon: Icon }: { href: string; label: string; count: number; icon: LucideIcon }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3 transition hover:border-emerald-200 hover:bg-emerald-50"
    >
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm">
        <Icon className="h-4 w-4" />
      </div>
      <span className="flex-1 text-sm font-medium text-slate-700">{label}</span>
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
          count > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
        }`}
      >
        {count}
      </span>
    </Link>
  );
}

export default function AdminDashboardPage() {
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

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Welcome back</h2>
          <p className="text-sm text-slate-500">
            Here is an overview of your platform.
            {s && ` Updated ${new Date(s.generated_at).toLocaleTimeString()}.`}
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Users"
          value={s ? nf.format(s.users.total) : dash}
          hint={s ? `${s.users.callers} callers · ${s.users.hosts} hosts · +${s.users.new_7d} this week` : undefined}
          icon={Users}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Hosts Online"
          value={s ? nf.format(s.hosts.online) : dash}
          hint={s ? `${s.hosts.verified} verified of ${s.hosts.total}` : undefined}
          icon={BadgeCheck}
          color="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Calls"
          value={s ? nf.format(s.calls.completed) : dash}
          hint={s ? `${s.calls.active_now} live now · ${s.calls.last_24h} in 24h · ${nf.format(s.calls.talk_minutes)} min` : undefined}
          icon={PhoneCall}
          color="bg-sky-50 text-sky-600"
        />
        <StatCard
          label="Coin Sales"
          value={s ? inr(s.revenue.total_inr) : dash}
          hint={s ? `${nf.format(s.revenue.total_coins)} coins · ${s.revenue.purchases} purchases` : undefined}
          icon={Coins}
          color="bg-amber-50 text-amber-600"
        />
        <StatCard
          label="Sales (30 days)"
          value={s ? inr(s.revenue.last_30d_inr) : dash}
          hint={s ? `${inr(s.revenue.last_24h_inr)} in last 24h` : undefined}
          icon={IndianRupee}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          label="Platform Commission"
          value={s ? nf.format(s.revenue.platform_commission) : dash}
          hint={s ? `Hosts earned ${nf.format(s.revenue.host_earnings)}` : undefined}
          icon={Coins}
          color="bg-rose-50 text-rose-600"
        />
        <StatCard
          label="Pending Withdrawals"
          value={s ? inr(s.withdrawals.pending_amount) : dash}
          hint={s ? `${s.withdrawals.pending_count} requests` : undefined}
          icon={Wallet}
          color="bg-purple-50 text-purple-600"
        />
        <StatCard
          label="Paid Out"
          value={s ? inr(s.withdrawals.paid_amount) : dash}
          hint={s ? `${s.withdrawals.paid_count} withdrawals` : undefined}
          icon={Wallet}
          color="bg-violet-50 text-violet-600"
        />
      </div>

      {s && (
        <div className="grid gap-4 lg:grid-cols-3">
          <TrendBars title="Calls per day" points={s.trends.calls} />
          <TrendBars title="Coin sales per day" points={s.trends.sales_inr} format={inr} />
          <TrendBars title="New users per day" points={s.trends.new_users} />
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900">Needs attention</h3>
        <p className="mt-1 text-sm text-slate-500">Queues waiting on an admin.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <QueueLink href="/admin/kyc" label="KYC pending review" count={s?.queues.kyc_pending ?? 0} icon={BadgeCheck} />
          <QueueLink href="/admin/reports" label="Open reports" count={s?.queues.reports_open ?? 0} icon={Flag} />
          <QueueLink href="/admin/withdrawals" label="Pending withdrawals" count={s?.queues.withdrawals_pending ?? 0} icon={Wallet} />
        </div>
      </div>
    </div>
  );
}
