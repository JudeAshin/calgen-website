/**
 * One place that turns stored values (completed, in_progress, pending_review, no_answer, ...) into
 * labels people read: "Completed", "In progress", "Pending review", "No answer".
 * Sentence case: only the first letter is capital, except names that are always capitalised.
 */
const LABELS: Record<string, string> = {
  // calls
  initiated: 'Started', ringing: 'Ringing', accepted: 'Connecting', ongoing: 'On call', completed: 'Completed',
  rejected: 'Rejected', missed: 'Missed', failed: 'Failed',
  no_answer: 'No answer', host_rejected: 'Declined by host', caller_cancelled: 'Cancelled by caller',
  network_error: 'Network problem', insufficient_balance: 'Not enough coins', low_balance: 'Ran out of coins',
  // verification and KYC
  pending: 'Pending', pending_review: 'Pending review', verified: 'Verified', approved: 'Approved', none: 'Not submitted',
  // money
  processed: 'Paid', success: 'Successful', refunded: 'Refunded',
  // wallet ledger
  call_charge: 'Call charge', call_earning: 'Call earnings', purchase: 'Coin purchase', withdrawal: 'Withdrawal',
  withdrawal_hold: 'Withdrawal on hold', withdrawal_refund: 'Withdrawal refunded', bonus: 'Bonus', game_bonus: 'Game bonus', referral_bonus: 'Referral bonus',
  // general
  active: 'Active', inactive: 'Inactive', expired: 'Expired', upcoming: 'Upcoming', past: 'Finished', currently_active: 'Live now',
  new: 'New', in_progress: 'In progress', done: 'Done', open: 'Open', warned: 'Warned', banned: 'Banned', resolved: 'Resolved',
  caller: 'Caller', host: 'Host', male: 'Male', female: 'Female', other: 'Other', 'non-binary': 'Non-binary', 'prefer-not': 'Prefer not to say',
  // ad campaigns
  festival: 'Festival', promotion: 'Promotion', referral: 'Referral', feature: 'New feature', host_incentive: 'Host incentive',
  // games
  carrom: 'Carrom', chess: 'Chess', ludo: 'Ludo', truth_or_dare: 'Truth or Dare',
};

export function labelOf(value?: string | null, fallback = '—'): string {
  if (value === null || value === undefined || value === '') return fallback;
  const key = String(value).trim();
  const known = LABELS[key] ?? LABELS[key.toLowerCase()];
  if (known) return known;
  const words = key.replace(/[_-]+/g, ' ').trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
