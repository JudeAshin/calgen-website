'use client';

import { useCallback, useEffect, useState } from 'react';
import { X, Ban, ShieldOff, Loader2, Wallet, PhoneCall, Receipt, Star, Phone, Mail, Calendar, Globe, Award, Zap, TrendingUp, Wifi, BadgeCheck, ShieldCheck, IndianRupee, Clock } from 'lucide-react';
import type { User, UserDetailResponse } from '@/admin/types/users';
import { usersService } from '@/admin/services/users-service';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { labelOf } from '@/admin/lib/labels';
import { CallHistory, MoneyHistory } from '@/admin/components/users/user-history';

interface UserDetailDrawerProps {
  user: User | null;
  open: boolean;
  onClose: () => void;
  /** Called after a ban/unban so the list can refresh. */
  onChanged?: () => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

// Same curve as the backend (src/common/constants/level.constants.ts): XP needed to go from level L-1 to L.
function gapForLevel(level: number): number {
  const slow = level > 9 && (level - 10) % 5 < 2;
  return 100 * (level - 1) * (slow ? 3 : 1);
}
function thresholdForLevel(level: number): number {
  let t = 0;
  for (let l = 2; l <= level; l++) t += gapForLevel(l);
  return t;
}
function levelProgress(level: number, xp: number) {
  const start = thresholdForLevel(level);
  const next = thresholdForLevel(level + 1);
  const pct = next > start ? Math.min(100, Math.max(0, ((xp - start) / (next - start)) * 100)) : 0;
  return { pct, toNext: Math.max(0, next - xp) };
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Phone;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="truncate text-sm font-medium text-slate-800">{value || '—'}</p>
      </div>
    </div>
  );
}

function StatusPill({ label, active }: { label: string; active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        active
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-slate-200 bg-slate-100 text-slate-500'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      {label}
    </span>
  );
}

function VerificationBadge({ status }: { status?: string }) {
  if (!status) return <span className="text-sm text-slate-400">—</span>;
  const s = status.toLowerCase();
  const styles: Record<string, string> = {
    approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    verified: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    failed: 'border-red-200 bg-red-50 text-red-600',
    pending: 'border-amber-200 bg-amber-50 text-amber-700',
    rejected: 'border-red-200 bg-red-50 text-red-600',
  };
  const icons: Record<string, typeof ShieldCheck> = {
    approved: BadgeCheck,
    verified: BadgeCheck,
    failed: X,
    pending: Clock,
    rejected: X,
  };
  const Icon = icons[s] ?? ShieldCheck;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[s] ?? 'border-slate-200 bg-slate-100 text-slate-600'}`}>
      <Icon className="h-3 w-3" />
      {labelOf(status)}
    </span>
  );
}

const nf = new Intl.NumberFormat('en-IN');

function fmtDateTime(v?: string | null) {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d.getTime())
    ? v
    : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

const CREDIT_TYPES = new Set([
  'HOST_EARNING',
  'STICKER_HOST_EARNING',
  'COIN_PURCHASE',
  'REFUND',
  'REFERRAL_WELCOME_BONUS',
  'REFERRAL_REWARD',
]);

function Section({ title, icon: Icon, children }: { title: string; icon: typeof Phone; children: React.ReactNode }) {
  return (
    <div className="mb-1 mt-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
      <div className="mb-3 flex items-center gap-2">
        <Icon className="h-4 w-4 text-slate-400" />
        <p className="text-xs font-medium text-slate-400">{title}</p>
      </div>
      {children}
    </div>
  );
}

export function UserDetailDrawer({ user, open, onClose, onChanged }: UserDetailDrawerProps) {
  const [detail, setDetail] = useState<UserDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [banOpen, setBanOpen] = useState(false);
  const [banReason, setBanReason] = useState('');
  const [acting, setActing] = useState(false);

  const userId = user?.id;

  const loadDetail = useCallback(async () => {
    if (!userId) return;
    setDetailLoading(true);
    setDetailError(null);
    try {
      setDetail(await usersService.getUserDetail(userId));
    } catch (e) {
      setDetailError((e as { message?: string })?.message ?? 'Could not load details');
    } finally {
      setDetailLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setDetail(null);
    setBanOpen(false);
    setBanReason('');
    if (open && userId) loadDetail();
  }, [open, userId, loadDetail]);

  const applyBan = async (ban: boolean) => {
    if (!userId) return;
    setActing(true);
    setDetailError(null);
    try {
      if (ban) await usersService.banUser(userId, banReason);
      else await usersService.unbanUser(userId);
      setBanOpen(false);
      setBanReason('');
      await loadDetail();
      onChanged?.();
    } catch (e) {
      setDetailError((e as { message?: string })?.message ?? 'Action failed');
    } finally {
      setActing(false);
    }
  };

  if (!user) return null;

  const isHost = user.user_type === 'host';
  const isCaller = user.user_type === 'caller';
  const host = user.host;

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`}>
      {/* Overlay */}
      <div
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Profile banner */}
        <div className={`relative overflow-hidden px-5 pb-5 pt-4 text-[#fff] ${isHost ? 'bg-[linear-gradient(135deg,#0ea5e9_0%,#0369a1_55%,#1e3a8a_100%)]' : 'bg-[linear-gradient(135deg,#8b5cf6_0%,#6d28d9_55%,#4c1d95_100%)]'}`}>
          <div aria-hidden className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-[#fff]/10" />
          <div className="relative flex items-center justify-between">
            <span className="rounded-full bg-[#fff]/20 px-2.5 py-0.5 text-xs font-semibold">{isHost ? 'Host' : 'Caller'}</span>
            <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-[#fff]/80 hover:bg-[#fff]/15 hover:text-[#fff]"><X className="h-5 w-5" /></button>
          </div>
          <div className="relative mt-3 flex items-center gap-4">
            <Avatar className="h-16 w-16 border-2 border-[#fff]/40">
              {user.photo_url ? <AvatarImage src={user.photo_url} alt={user.name} /> : null}
              <AvatarFallback className="bg-[#fff]/20 text-lg font-bold text-[#fff]">{getInitials(user.name || '?')}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h4 className="truncate text-xl font-bold">{user.name}</h4>
              <p className="truncate text-sm text-[#fff]/80">{user.username ? `@${user.username}` : user.phone ?? ''}</p>
              <p className="mt-1 text-xs text-[#fff]/75">
                {user.is_profile_complete ? 'Profile complete' : 'Profile incomplete'}{user.created_at ? ` · joined ${formatDate(user.created_at)}` : ''}
              </p>
            </div>
          </div>
          {!isHost && (() => {
            const lp = levelProgress(user.level ?? 1, user.xp ?? 0);
            return (
              <div className="relative mt-4">
                <div className="flex justify-between text-xs font-medium"><span>Level {user.level ?? 1}</span><span className="text-[#fff]/75">{nf.format(user.xp ?? 0)} XP · {nf.format(lp.toNext)} to level {(user.level ?? 1) + 1}</span></div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#fff]/20"><div className="h-full rounded-full bg-[#fde68a]" style={{ width: `${lp.pct}%` }} /></div>
              </div>
            );
          })()}
          {detail && (
            <div className="relative mt-4 grid grid-cols-3 gap-2">
              {[
                { label: 'Coins', value: nf.format(detail.wallet.coins) },
                { label: 'Pearls', value: nf.format(detail.wallet.pearls) },
                { label: 'Earnings', value: `₹${nf.format(detail.wallet.earnings)}` },
              ].map((t) => (
                <div key={t.label} className="rounded-xl bg-[#fff]/12 px-3 py-2 text-center ring-1 ring-[#fff]/20">
                  <p className="text-base font-bold">{t.value}</p>
                  <p className="text-[0.7rem] text-[#fff]/75">{t.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {detailError && (
            <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{detailError}</div>
          )}

          {/* Ban status + action */}
          <div
            className={`mb-1 rounded-xl border px-4 py-3 ${
              detail?.ban.is_banned ? 'border-red-200 bg-red-50' : 'border-slate-100 bg-slate-50/50'
            }`}
          >
            {detailLoading && !detail ? (
              <Loader2 className="mx-auto h-4 w-4 animate-spin text-slate-400" />
            ) : detail ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold ${detail.ban.is_banned ? 'text-red-700' : 'text-emerald-700'}`}>
                      {detail.ban.is_banned ? 'Account banned' : 'Account in good standing'}
                    </p>
                    {detail.ban.is_banned && detail.ban.ban_message && (
                      <p className="mt-0.5 text-xs text-red-600">{detail.ban.ban_message}</p>
                    )}
                    {detail.stats.reports_received > 0 && (
                      <p className="mt-0.5 text-xs text-slate-500">{detail.stats.reports_received} report(s) received</p>
                    )}
                  </div>
                  {detail.ban.is_banned ? (
                    <button
                      onClick={() => applyBan(false)}
                      disabled={acting}
                      className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                    >
                      {acting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldOff className="h-3.5 w-3.5" />}
                      Unban
                    </button>
                  ) : (
                    <button
                      onClick={() => setBanOpen((v) => !v)}
                      className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Ban
                    </button>
                  )}
                </div>
                {banOpen && !detail.ban.is_banned && (
                  <div className="mt-3 space-y-2">
                    <textarea
                      value={banReason}
                      onChange={(e) => setBanReason(e.target.value)}
                      maxLength={500}
                      rows={2}
                      placeholder="Message shown to the user (optional)"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-300"
                    />
                    <p className="text-xs text-slate-500">The user is signed out of the app immediately and sees this message on login.</p>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setBanOpen(false)}
                        className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-white"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => applyBan(true)}
                        disabled={acting}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                      >
                        {acting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Confirm ban
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>

          {detail && (
            <>
              <Section title="Call activity" icon={PhoneCall}>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg bg-white p-3">
                    <p className="text-lg font-bold text-slate-900">{detail.stats.calls_total}</p>
                    <p className="text-xs text-slate-400">Calls</p>
                  </div>
                  <div className="rounded-lg bg-white p-3">
                    <p className="text-lg font-bold text-slate-900">{nf.format(detail.stats.talk_minutes)}</p>
                    <p className="text-xs text-slate-400">Minutes</p>
                  </div>
                  <div className="rounded-lg bg-white p-3">
                    <p className="text-lg font-bold text-slate-900">
                      {nf.format(isHost ? detail.stats.host_earned : detail.stats.coins_spent)}
                    </p>
                    <p className="text-xs text-slate-400">{isHost ? 'Earned' : 'Coins spent'}</p>
                  </div>
                </div>
                <CallHistory userId={user.id} isHost={isHost} />
              </Section>

              <Section title="Money history" icon={Receipt}>
                <MoneyHistory userId={user.id} />
              </Section>
            </>
          )}

          {/* Contact info */}
          <div className="mb-1 divide-y divide-slate-50 rounded-xl border border-slate-100 bg-slate-50/50 px-4">
            <DetailRow icon={Phone} label="Phone" value={user.phone} />
            <DetailRow icon={Mail} label="Email" value={user.email} />
            <DetailRow icon={Calendar} label="Registered" value={formatDate(user.created_at)} />
            {user.age !== undefined && user.age !== null && (
              <DetailRow icon={Clock} label="Age" value={`${user.age} years`} />
            )}
            {user.gender && (
              <DetailRow icon={ShieldCheck} label="Gender" value={String(user.gender)} />
            )}
          </div>

          {/* Languages */}
          <div className="mb-1 mt-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
            <div className="mb-2 flex items-center gap-2">
              <Globe className="h-4 w-4 text-slate-400" />
              <p className="text-xs font-medium text-slate-400">Languages</p>
            </div>
            {user.preferred_languages && user.preferred_languages.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {user.preferred_languages.map((lang, i) => (
                  <span
                    key={`${lang}-${i}`}
                    className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No languages set</p>
            )}
          </div>

          {/* Verification */}
          <div className="mb-1 mt-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
            <p className="mb-2 text-xs font-medium text-slate-400">Verification</p>
            <div className="flex flex-wrap gap-2">
              {user.is_voice_verified !== undefined && (
                <StatusPill label={user.is_voice_verified ? 'Voice Verified' : 'Voice Not Verified'} active={user.is_voice_verified} />
              )}
              {isHost && host?.verification_status && (
                <VerificationBadge status={host.verification_status} />
              )}
            </div>
          </div>

          {/* Caller-specific */}
          {isCaller && (
            <div className="mb-1 mt-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
              <p className="mb-3 text-xs font-medium text-slate-400">Caller Stats</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-white p-3 text-center">
                  <Zap className="mx-auto mb-1 h-4 w-4 text-amber-500" />
                  <p className="text-lg font-bold text-slate-900">{user.xp ?? 0}</p>
                  <p className="text-xs text-slate-400">XP</p>
                </div>
                <div className="rounded-lg bg-white p-3 text-center">
                  <Award className="mx-auto mb-1 h-4 w-4 text-blue-500" />
                  <p className="text-lg font-bold text-slate-900">Level {user.level ?? 1}</p>
                  <p className="text-xs text-slate-400">Level</p>
                </div>
                <div className="rounded-lg bg-white p-3 text-center">
                  <Star className="mx-auto mb-1 h-4 w-4 text-yellow-500" />
                  <p className="text-lg font-bold text-slate-900">{user.rating != null ? Number(user.rating).toFixed(1) : '—'}</p>
                  <p className="text-xs text-slate-400">Rating</p>
                </div>
                <div className="rounded-lg bg-white p-3 text-center">
                  <TrendingUp className="mx-auto mb-1 h-4 w-4 text-emerald-500" />
                  <p className="text-lg font-bold text-slate-900">{user.total_ratings ?? 0}</p>
                  <p className="text-xs text-slate-400">Total Ratings</p>
                </div>
              </div>
            </div>
          )}

          {/* Host-specific */}
          {isHost && host && (
            <div className="mb-1 mt-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
              <p className="mb-3 text-xs font-medium text-slate-400">Host Stats</p>
              <div className="space-y-2.5">
                {host.is_online !== undefined && (
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span className="text-sm text-slate-500">Online Status</span>
                    <StatusPill label={host.is_online ? 'Online' : 'Offline'} active={host.is_online} />
                  </div>
                )}
                {host.base_caller_rate !== undefined && (
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span className="flex items-center gap-1.5 text-sm text-slate-500">
                      <IndianRupee className="h-3.5 w-3.5" /> Base Caller Rate
                    </span>
                    <span className="text-sm font-semibold text-slate-900">₹{host.base_caller_rate}</span>
                  </div>
                )}
                {host.base_host_rate !== undefined && (
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span className="flex items-center gap-1.5 text-sm text-slate-500">
                      <IndianRupee className="h-3.5 w-3.5" /> Base Host Rate
                    </span>
                    <span className="text-sm font-semibold text-slate-900">₹{host.base_host_rate}</span>
                  </div>
                )}
                {host.coin_per_minute !== undefined && (
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span className="flex items-center gap-1.5 text-sm text-slate-500">
                      <Zap className="h-3.5 w-3.5" /> Coin Per Minute
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{host.coin_per_minute}</span>
                  </div>
                )}
                {host.avg_rating !== undefined && (
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span className="flex items-center gap-1.5 text-sm text-slate-500">
                      <Star className="h-3.5 w-3.5" /> Avg Rating
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{host.avg_rating?.toFixed(1) ?? '—'}</span>
                  </div>
                )}
                {host.total_calls !== undefined && (
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span className="flex items-center gap-1.5 text-sm text-slate-500">
                      <Phone className="h-3.5 w-3.5" /> Total Calls
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{host.total_calls}</span>
                  </div>
                )}
                {host.total_earnings !== undefined && (
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span className="flex items-center gap-1.5 text-sm text-slate-500">
                      <TrendingUp className="h-3.5 w-3.5" /> Total Earnings
                    </span>
                    <span className="text-sm font-semibold text-slate-900">₹{host.total_earnings}</span>
                  </div>
                )}
                {host.verification_status && (
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span className="flex items-center gap-1.5 text-sm text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verification
                    </span>
                    <VerificationBadge status={host.verification_status} />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
