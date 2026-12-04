import {
  BadgeCheck, CalendarClock, Coins, Flag, History, Image, Inbox, LayoutDashboard, Megaphone, PhoneCall,
  Scale, ShieldCheck, ShoppingBag, Gamepad2, Headset, Users, UserCog, Wallet, type LucideIcon,
} from 'lucide-react';

export type AdminRole = 'super_admin' | 'finance' | 'kyc_reviewer' | 'support' | 'content';

export const ROLE_LABEL: Record<AdminRole, string> = {
  super_admin: 'Super admin',
  finance: 'Finance',
  kyc_reviewer: 'KYC reviewer',
  support: 'Support',
  content: 'Content',
};

export const ROLE_STYLE: Record<AdminRole, string> = {
  super_admin: 'border-purple-200 bg-purple-50 text-purple-700',
  finance: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  kyc_reviewer: 'border-sky-200 bg-sky-50 text-sky-700',
  support: 'border-amber-200 bg-amber-50 text-amber-700',
  content: 'border-pink-200 bg-pink-50 text-pink-700',
};

export const ROLE_BLURB: Record<AdminRole, string> = {
  super_admin: 'Everything, including team members and the activity log',
  finance: 'Withdrawals, coin purchases, coin packs, callers, hosts and calls',
  kyc_reviewer: 'Host KYC review',
  support: 'Callers, hosts, calls, reports and website messages',
  content: 'Advertisements, logos and game settings',
};

export const ALL_ROLES = Object.keys(ROLE_LABEL) as AdminRole[];

export interface NavEntry {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Roles that can open this page. super_admin can always open everything. */
  roles?: AdminRole[];
  group: 'Overview' | 'People' | 'Activity' | 'Money' | 'App content' | 'Administration';
  /** A page that exists (and keeps its access rule) but is not listed in the sidebar. */
  hidden?: boolean;
}

export const NAV: NavEntry[] = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, group: 'Overview' },

  // Who uses the app
  { label: 'Callers', href: '/admin/callers', icon: Users, roles: ['support', 'finance'], group: 'People' },
  { label: 'Hosts', href: '/admin/hosts', icon: Headset, roles: ['support', 'finance'], group: 'People' },
  { label: 'Host KYC', href: '/admin/kyc', icon: BadgeCheck, roles: ['kyc_reviewer'], group: 'People' },
  { label: 'All app users', href: '/admin/users', icon: Users, roles: ['support'], group: 'People', hidden: true },

  // What happens in the app
  { label: 'Calls', href: '/admin/calls', icon: PhoneCall, roles: ['support', 'finance'], group: 'Activity' },
  { label: 'Reports', href: '/admin/reports', icon: Flag, roles: ['support'], group: 'Activity' },
  { label: 'Website Messages', href: '/admin/web-submissions', icon: Inbox, roles: ['support'], group: 'Activity' },

  // Money in and out
  { label: 'Withdrawals', href: '/admin/withdrawals', icon: Wallet, roles: ['finance'], group: 'Money' },
  { label: 'Coin Purchases', href: '/admin/coins-purchased', icon: ShoppingBag, roles: ['finance'], group: 'Money' },
  { label: 'Coin Packs & Offers', href: '/admin/coins', icon: Coins, roles: ['finance'], group: 'Money' },
  { label: 'Reconciliation', href: '/admin/reconciliation', icon: Scale, roles: ['finance'], group: 'Money' },

  // What the app shows
  { label: 'Advertisements', href: '/admin/advertisements', icon: Megaphone, roles: ['content'], group: 'App content' },
  { label: 'Logos', href: '/admin/logos', icon: Image, roles: ['content'], group: 'App content' },
  { label: 'Game Settings', href: '/admin/game-settings', icon: Gamepad2, roles: ['content'], group: 'App content' },

  // The panel itself
  { label: 'Team Members', href: '/admin/admins', icon: UserCog, roles: [], group: 'Administration' },
  { label: 'Activity Log', href: '/admin/audit-log', icon: History, roles: [], group: 'Administration' },
];

// Settings: every admin can open it (profile, password, appearance).
export const ACCOUNT_ENTRY = { label: 'Settings', href: '/admin/settings', icon: ShieldCheck };
export const GROUP_ICON = CalendarClock;

const normalize = (p: string) => p.replace(/\/+$/, '') || '/';

export function entryFor(path: string): NavEntry | undefined {
  const p = normalize(path);
  return NAV.filter((n) => (n.href === '/admin' ? p === '/admin' : p === n.href || p.startsWith(`${n.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

export function canOpen(role: string | undefined, entry: Pick<NavEntry, 'roles'>): boolean {
  if (role === 'super_admin') return true;
  if (!entry.roles) return true; // open to every admin
  return !!role && entry.roles.includes(role as AdminRole);
}

export function canOpenPath(role: string | undefined, path: string): boolean {
  if (normalize(path) === ACCOUNT_ENTRY.href) return true;
  const e = entryFor(path);
  return e ? canOpen(role, e) : true;
}
