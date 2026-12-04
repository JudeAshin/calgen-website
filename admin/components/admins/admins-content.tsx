'use client';

import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Loader2, Plus, RefreshCw, Wand2 } from 'lucide-react';
import { adminsService } from '@/admin/services/ops-service';
import { useAdminAuth } from '@/admin/hooks/use-auth';
import { ALL_ROLES, ROLE_BLURB, ROLE_LABEL, ROLE_STYLE, type AdminRole } from '@/admin/lib/roles';
import { Avatar, ErrorBox, Modal, PageHead, Pill, ago, errMsg, field, fmtDate } from '@/admin/components/shared/bits';
import type { AdminAccount } from '@/admin/types/ops';

// Each role has its own avatar colour, so you can tell roles apart at a glance.
const ROLE_GRADIENT: Record<AdminRole, string> = {
  super_admin: 'linear-gradient(135deg,#a855f7,#6d28d9)',
  finance: 'linear-gradient(135deg,#10b981,#047857)',
  kyc_reviewer: 'linear-gradient(135deg,#0ea5e9,#0369a1)',
  support: 'linear-gradient(135deg,#f59e0b,#c2410c)',
  content: 'linear-gradient(135deg,#ec4899,#9d174d)',
};

function makePassword() {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint32Array(14));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

function RoleSelect({ value, onChange, disabled }: { value: AdminRole; onChange: (r: AdminRole) => void; disabled?: boolean }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as AdminRole)} disabled={disabled} className={`${field} w-full`}>
      {ALL_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
    </select>
  );
}

function CreateModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', role: 'support' as AdminRole, password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await adminsService.create(form); setCreated(true); onDone(); }
    catch (err) { setError(errMsg(err, 'Could not create admin')); }
    finally { setBusy(false); }
  };

  if (created) {
    return (
      <Modal title="Admin created" onClose={onClose}>
        <p className="text-sm text-slate-600">Share these sign-in details with {form.name} privately. The password is not shown again.</p>
        <div className="rounded-lg bg-slate-50 p-3 font-mono text-sm text-slate-800">
          <p>{form.email}</p>
          <p>{form.password}</p>
        </div>
        <button onClick={onClose} className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Done</button>
      </Modal>
    );
  }

  return (
    <Modal title="Add admin" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox message={error} />
        <div>
          <label htmlFor="a-name" className="mb-1 block text-xs text-slate-500">Name</label>
          <input id="a-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${field} w-full`} />
        </div>
        <div>
          <label htmlFor="a-email" className="mb-1 block text-xs text-slate-500">Email</label>
          <input id="a-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`${field} w-full`} />
        </div>
        <div>
          <label htmlFor="a-role" className="mb-1 block text-xs text-slate-500">Role</label>
          <RoleSelect value={form.role} onChange={(role) => setForm({ ...form, role })} />
          <p className="mt-1 text-xs text-slate-500">{ROLE_BLURB[form.role]}</p>
        </div>
        <div>
          <label htmlFor="a-pass" className="mb-1 block text-xs text-slate-500">Temporary password (min 10 characters)</label>
          <div className="flex gap-2">
            <input id="a-pass" required minLength={10} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`${field} w-full font-mono`} />
            <button type="button" onClick={() => setForm({ ...form, password: makePassword() })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50">
              <Wand2 className="h-4 w-4" /> Generate
            </button>
          </div>
        </div>
        <button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Create admin
        </button>
      </form>
    </Modal>
  );
}

function EditModal({ admin, isSelf, onClose, onDone }: { admin: AdminAccount; isSelf: boolean; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(admin.name);
  const [role, setRole] = useState<AdminRole>(admin.role);
  const [active, setActive] = useState(admin.is_active);
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const save = async () => {
    setBusy(true); setError(null); setNote(null);
    try {
      await adminsService.update(admin.id, { name, role, is_active: active });
      onDone(); onClose();
    } catch (err) { setError(errMsg(err, 'Could not save')); }
    finally { setBusy(false); }
  };

  const reset = async () => {
    setBusy(true); setError(null); setNote(null);
    try { await adminsService.resetPassword(admin.id, pass); setNote('Password changed. Share it privately.'); setPass(''); }
    catch (err) { setError(errMsg(err, 'Could not reset password')); }
    finally { setBusy(false); }
  };

  return (
    <Modal title={admin.email} onClose={onClose}>
      <ErrorBox message={error} />
      {note && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{note}</div>}
      <div>
        <label htmlFor="e-name" className="mb-1 block text-xs text-slate-500">Name</label>
        <input id="e-name" value={name} onChange={(e) => setName(e.target.value)} className={`${field} w-full`} />
      </div>
      <div>
        <label className="mb-1 block text-xs text-slate-500">Role</label>
        <RoleSelect value={role} onChange={setRole} disabled={isSelf} />
        <p className="mt-1 text-xs text-slate-500">{isSelf ? 'You cannot change your own role.' : ROLE_BLURB[role]}</p>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={active} disabled={isSelf} onChange={(e) => setActive(e.target.checked)} />
        Active (can sign in)
      </label>
      <button onClick={save} disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
        {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
      </button>

      <div className="border-t border-slate-200 pt-4">
        <label htmlFor="e-pass" className="mb-1 flex items-center gap-1.5 text-xs text-slate-500"><KeyRound className="h-3.5 w-3.5" /> Reset password</label>
        <div className="flex gap-2">
          <input id="e-pass" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="New password (min 10)" className={`${field} w-full font-mono`} />
          <button type="button" onClick={() => setPass(makePassword())} className="rounded-lg border border-slate-200 px-3 text-sm text-slate-600 hover:bg-slate-50" aria-label="Generate"><Wand2 className="h-4 w-4" /></button>
        </div>
        <button onClick={reset} disabled={busy || pass.length < 10} className="mt-2 w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          Set new password
        </button>
      </div>
    </Modal>
  );
}

export function AdminsContent() {
  const { user } = useAdminAuth();
  const [rows, setRows] = useState<AdminAccount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminAccount | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setRows((await adminsService.list()).data); }
    catch (e) { setError(errMsg(e, 'Could not load admins')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-5">
      <PageHead
        title="Team Members"
        blurb="Your staff who sign in to this admin panel, and what each person can open. App users (callers and hosts) are under Users."
        actions={
          <>
            <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button onClick={() => setCreating(true)} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
              <Plus className="h-4 w-4" /> Add admin
            </button>
          </>
        }
      />
      <ErrorBox message={error} />

      {!rows ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
      ) : (
        <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
          {rows.map((a) => (
            <div key={a.id} className={`flex flex-col rounded-2xl border bg-white shadow-sm ${a.is_active ? 'border-slate-200' : 'border-dashed border-slate-300'}`}>
              <div className={`flex items-start gap-3 p-5 ${a.is_active ? '' : 'opacity-60'}`}>
                <Avatar name={a.name} size={52} gradient={ROLE_GRADIENT[a.role]} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">
                    {a.name}{a.id === user?.id && <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[0.65rem] font-medium text-slate-500">You</span>}
                  </p>
                  <p className="truncate text-sm text-slate-500">{a.email}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Pill className={ROLE_STYLE[a.role]}>{ROLE_LABEL[a.role]}</Pill>
                    <Pill className={a.is_active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-100 text-slate-500'}>{a.is_active ? 'Active' : 'Disabled'}</Pill>
                  </div>
                </div>
              </div>
              <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                <span title={fmtDate(a.last_login_at)}>Last sign-in: <span className="font-medium text-slate-700">{ago(a.last_login_at)}</span></span>
                <button onClick={() => setEditing(a)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900">Manage</button>
              </div>
            </div>
          ))}
          <button onClick={() => setCreating(true)} className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 text-slate-500 hover:border-emerald-400 hover:text-emerald-700">
            <Plus className="h-6 w-6" /><span className="text-sm font-semibold">Add a team member</span>
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900">What each role can open</h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ALL_ROLES.map((r) => (
            <div key={r} className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: ROLE_GRADIENT[r] }} /><Pill className={ROLE_STYLE[r]}>{ROLE_LABEL[r]}</Pill></div>
              <p className="mt-2 text-sm text-slate-600">{ROLE_BLURB[r]}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">Everyone can open the Dashboard and Settings. A super admin can open everything.</p>
      </div>

      {creating && <CreateModal onClose={() => setCreating(false)} onDone={load} />}
      {editing && <EditModal admin={editing} isSelf={editing.id === user?.id} onClose={() => setEditing(null)} onDone={load} />}
    </div>
  );
}
