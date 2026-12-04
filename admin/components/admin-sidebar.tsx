'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, X } from 'lucide-react';
import { useAdminAuth } from '@/admin/hooks/use-auth';
import { LogoMark } from '@/components/site/logo';
import { NAV, ROLE_LABEL, canOpen, type AdminRole } from '@/admin/lib/roles';

export function AdminSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAdminAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Compare whole path segments: '/admin/coins' must not light up for '/admin/coins-purchased'.
  const path = pathname.replace(/\/+$/, '') || '/';
  const isActive = (href: string) =>
    href === '/admin' ? path === '/admin' : path === href || path.startsWith(`${href}/`);

  const visible = NAV.filter((n) => !n.hidden && canOpen(user?.role, n));
  const groups = Array.from(new Set(visible.map((n) => n.group)));

  const link = (item: { href: string; label: string; icon: typeof LogOut }) => {
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          active ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
        }`}
      >
        <item.icon className="h-4 w-4 flex-shrink-0" />
        {item.label}
      </Link>
    );
  };

  return (
    <>
      <button
        onClick={() => setMobileOpen((v) => !v)}
        className="fixed left-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm lg:hidden"
        aria-label="Toggle sidebar"
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {mobileOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)} />}

      <aside
        className={`fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-slate-200 bg-slate-900 transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-6">
          <LogoMark className="h-9 w-9 rounded-full shadow" />
          <span className="text-lg font-bold text-white">Calgen</span>
          <span className="ml-1 rounded bg-slate-800 px-1.5 py-0.5 text-[0.65rem] font-medium text-slate-400">Admin</span>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
          {groups.map((g) => (
            <div key={g}>
              {g !== 'Overview' && (
                <p className="mb-1 px-3 text-[0.65rem] font-semibold uppercase tracking-wider text-slate-500">{g}</p>
              )}
              <div className="space-y-0.5">{visible.filter((n) => n.group === g).map(link)}</div>
            </div>
          ))}
        </nav>

        <div className="space-y-1 border-t border-slate-800 p-3">
          {user && (
            <div className="flex items-center gap-3 rounded-lg px-3 py-2">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-emerald-600/20 text-sm font-semibold text-emerald-300">{user.name?.charAt(0).toUpperCase()}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-white">{user.name}</span>
                <span className="block truncate text-xs text-slate-400">{ROLE_LABEL[user.role as AdminRole] ?? user.role} · {user.email}</span>
              </span>
            </div>
          )}
          <button
            onClick={() => logout()}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut className="h-4 w-4 flex-shrink-0" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
