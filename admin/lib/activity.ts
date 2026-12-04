import { ROLE_LABEL, type AdminRole } from '@/admin/lib/roles';
import type { AuditEntry } from '@/admin/types/ops';

export interface Activity {
  /** Plain sentence, e.g. "Marked a withdrawal as paid". */
  text: string;
  /** Extra context worth seeing, e.g. "UTR 4455667702". Never raw request data. */
  detail?: string;
  /** Which part of the panel it happened in. */
  area: string;
}

const GAME: Record<string, string> = { carrom: 'Carrom', chess: 'Chess', ludo: 'Ludo', truth_or_dare: 'Truth or Dare' };
const LOGO: Record<string, string> = { default: 'the default logo', pongal: 'Pongal', holi: 'Holi', ramzan: 'Ramzan', deepawali: 'Deepawali', christmas: 'Christmas', new_year: 'New Year' };
const STATUS: Record<string, string> = { new: 'new', in_progress: 'in progress', done: 'done' };

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const short = (v: string | undefined, n = 90) => (v && v.length > n ? `${v.slice(0, n)}…` : v);

/** Turns a recorded admin change into a sentence a non-developer can read. */
const SECTION: [RegExp, string, string][] = [
  [/^\/withdrawals/, 'Withdrawals', 'withdrawals'], [/^\/coins\/purchases/, 'Coins', 'coin purchases'], [/^\/coins/, 'Coins', 'coin settings'],
  [/^\/users/, 'Users', 'users'], [/^\/hosts/, 'Users', 'hosts'], [/^\/calls/, 'Users', 'calls'], [/^\/kyc/, 'Host KYC', 'host KYC'],
  [/^\/reports/, 'Reports', 'reports'], [/^\/admins/, 'Team', 'team members'], [/^\/audit-log/, 'Team', 'the activity log'],
  [/^\/game-settings/, 'Games', 'game settings'], [/^\/ads/, 'Advertisements', 'advertisements'], [/^\/festival-logo/, 'Logos', 'logos'],
  [/^\/web-submissions/, 'Website', 'website submissions'], [/^\/stats/, 'Dashboard', 'the dashboard'], [/^\/login/, 'Account', 'sign-in'],
];

function sectionOf(path: string): [string, string] {
  const hit = SECTION.find(([re]) => re.test(path));
  return hit ? [hit[1], hit[2]] : ['Panel', 'the panel'];
}

export function describeActivity(e: AuditEntry): Activity {
  const path = e.path.replace(/^\/admin(?=\/)/, '');
  const kind = e.kind ?? (e.method === 'GET' ? 'view' : 'change');
  if (kind === 'view') {
    const [area, what] = sectionOf(path);
    const one = /\/[0-9a-f-]{36}(\/|$)/.test(path);
    if (/\/proof$/.test(path)) return { area, text: 'Opened a payment screenshot' };
    if (/\/export$/.test(path)) return { area, text: `Downloaded ${what} as CSV` };
    return { area, text: one ? `Opened one record in ${what}` : `Viewed ${what}` };
  }
  if (kind === 'webhook') return { area: 'Payments', text: 'Payment provider sent an update' };
  if (kind === 'denied') {
    const [area, what] = sectionOf(path.replace(/^\/withdrawals\/dev/, '/withdrawals'));
    if (path === '/login') return { area: 'Account', text: 'Failed sign-in attempt', detail: e.admin_email ?? undefined };
    const inner = describeActivity({ ...e, kind: 'change' });
    return { area, text: `Refused: ${inner.text.charAt(0).toLowerCase()}${inner.text.slice(1)}`, detail: e.admin_id ? 'Their role does not allow this' : `No valid admin sign-in · ${what}` };
  }
  const d = (e.details ?? {}) as Record<string, unknown>;
  const m = (re: RegExp) => path.match(re);
  let r: RegExpMatchArray | null;

  if ((r = m(/^\/withdrawals\/[^/]+\/mark-paid$/))) return { area: 'Withdrawals', text: 'Recorded a payout as paid', detail: [str(d.payout_reference) && `UTR ${d.payout_reference}`, d.confirm_amount !== undefined && `₹${d.confirm_amount}`, d.file && 'payment screenshot attached'].filter(Boolean).join(' · ') || undefined };
  if (path === '/withdrawals/dev/set-earnings') return { area: 'Withdrawals', text: "Changed a host's earnings by hand", detail: d.earnings !== undefined ? `Set to ₹${d.earnings}${str(d.reason) ? ` · ${d.reason}` : ''}` : undefined };
  if (path === '/withdrawals/dev/withdrawal-status') return { area: 'Withdrawals', text: `Set a withdrawal to ${String(d.status ?? '')}`.trim() };
  if (path === '/withdrawals/dev/kyc-status' || path === '/withdrawals/dev/penny-drop-status') return { area: 'Host KYC', text: path.includes('penny') ? 'Changed a bank verification status' : 'Changed a KYC status', detail: str(d.status) };
  if ((r = m(/^\/withdrawals\/[^/]+\/mark-failed$/))) return { area: 'Withdrawals', text: 'Marked a withdrawal as failed and refunded the host', detail: short(str(d.reason)) };

  if ((r = m(/^\/reports\/[^/]+\/review$/))) {
    const s = str(d.status);
    const text = s === 'banned' ? 'Banned a user from a report' : s === 'warned' ? 'Warned a user from a report' : 'Closed a report with no action';
    return { area: 'Reports', text, detail: short(str(d.admin_note)) };
  }

  if (path === '/admins' && e.method === 'POST') {
    const role = ROLE_LABEL[d.role as AdminRole] ?? str(d.role);
    return { area: 'Team', text: `Added ${str(d.name) ?? 'a team member'} to the team`, detail: [str(d.email), role].filter(Boolean).join(' · ') };
  }
  if ((r = m(/^\/admins\/[^/]+\/reset-password$/))) return { area: 'Team', text: "Reset a team member's password" };
  if ((r = m(/^\/admins\/[^/]+$/))) {
    if (d.is_active === false) return { area: 'Team', text: 'Disabled a team member' };
    if (d.is_active === true && d.role === undefined) return { area: 'Team', text: 'Re-enabled a team member' };
    if (d.role !== undefined) return { area: 'Team', text: `Changed a team member's role to ${ROLE_LABEL[d.role as AdminRole] ?? d.role}` };
    return { area: 'Team', text: 'Updated a team member' };
  }
  if (path === '/me/password') return { area: 'Account', text: 'Changed their own password' };

  if ((r = m(/^\/game-settings\/([^/]+)$/))) {
    const parts = [
      d.expectedMinutes !== undefined && `game length ${d.expectedMinutes} min`,
      d.fullBonus !== undefined && `full bonus ${d.fullBonus}`,
      d.halfBonus !== undefined && `half bonus ${d.halfBonus}`,
    ].filter(Boolean) as string[];
    return { area: 'Games', text: `Changed ${GAME[r[1]] ?? r[1]} settings`, detail: parts.join(' · ') || undefined };
  }

  if ((r = m(/^\/users\/[^/]+\/ban$/))) return { area: 'Users', text: 'Banned an app user', detail: short(str(d.reason)) };
  if ((r = m(/^\/users\/[^/]+\/unban$/))) return { area: 'Users', text: 'Unbanned an app user' };

  if ((r = m(/^\/kyc\/[^/]+\/documents$/))) {
    return d.status === 'verified'
      ? { area: 'Host KYC', text: "Approved a host's KYC documents" }
      : { area: 'Host KYC', text: "Rejected a host's KYC documents", detail: short(str(d.rejection_reason)) };
  }
  if ((r = m(/^\/kyc\/[^/]+\/bank$/))) {
    return d.status === 'verified'
      ? { area: 'Host KYC', text: "Verified a host's bank details" }
      : { area: 'Host KYC', text: "Rejected a host's bank details", detail: short(str(d.rejection_reason)) };
  }

  if (path === '/coins/offer/activate') return { area: 'Coins', text: `Started a ${d.discount_percent ?? ''}% coin offer`.replace(' % ', ' ') };
  if (path === '/coins/offer/deactivate') return { area: 'Coins', text: 'Ended the coin offer' };
  if (path === '/coins/packs' && e.method === 'POST') return { area: 'Coins', text: `Added the coin pack ${str(d.pack_name) ?? ''}`.trim(), detail: d.price !== undefined ? `₹${d.price} for ${d.coins} coins` : undefined };
  if ((r = m(/^\/coins\/packs\/[^/]+$/))) {
    if (d.is_active === false) return { area: 'Coins', text: 'Hid a coin pack from the app' };
    if (d.is_active === true) return { area: 'Coins', text: 'Showed a coin pack in the app again' };
    return { area: 'Coins', text: 'Edited a coin pack', detail: d.price !== undefined ? `₹${d.price} for ${d.coins} coins` : undefined };
  }
  if (path === '/coins/pearl-config') return { area: 'Coins', text: 'Changed pearl conversion settings' };
  if (path === '/reconciliation/send-alert') return { area: 'Withdrawals', text: 'Sent the reconciliation email' };

  if (path === '/ads' && e.method === 'POST') return { area: 'Advertisements', text: 'Created an advertisement', detail: str(d.title) };
  if ((r = m(/^\/ads\/[^/]+\/toggle$/))) return { area: 'Advertisements', text: 'Turned an advertisement on or off' };
  if ((r = m(/^\/ads\/[^/]+\/delete$/))) return { area: 'Advertisements', text: 'Removed an advertisement' };

  if (path === '/festival-logo/schedules' && e.method === 'POST') return { area: 'Logos', text: `Scheduled the ${LOGO[str(d.logo_type) ?? ''] ?? 'festival'} logo`, detail: str(d.name) };
  if ((r = m(/^\/festival-logo\/schedules\/[^/]+$/))) return { area: 'Logos', text: e.method === 'DELETE' ? 'Deleted a festival logo schedule' : 'Edited a festival logo schedule', detail: str(d.name) };
  if ((r = m(/^\/festival-logo\/trigger\/([^/]+)$/))) return { area: 'Logos', text: `Switched the app logo to ${LOGO[r[1]] ?? r[1]}` };
  if (path.startsWith('/festival-logo/run-check')) return { area: 'Logos', text: 'Ran the festival logo check' };
  if (path === '/festival-logo/seed') return { area: 'Logos', text: 'Added the default festival schedules' };

  if ((r = m(/^\/web-submissions\/[^/]+$/))) {
    if (d.status !== undefined) return { area: 'Website', text: `Marked a website message as ${STATUS[String(d.status)] ?? d.status}` };
    return { area: 'Website', text: 'Added a note to a website message' };
  }

  // Anything not listed above still reads as a sentence.
  const section = path.split('/').filter(Boolean)[0]?.replace(/-/g, ' ') ?? 'the panel';
  return { area: section.charAt(0).toUpperCase() + section.slice(1), text: `Made a change in ${section}` };
}
