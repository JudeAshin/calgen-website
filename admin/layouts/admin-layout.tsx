'use client';

import { type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ACCOUNT_ENTRY, ROLE_LABEL, canOpenPath, entryFor, type AdminRole } from '@/admin/lib/roles';
import { AdminSidebar } from '@/admin/components/admin-sidebar';
import { AdminHeader } from '@/admin/components/admin-header';
import { useAdminAuth } from '@/admin/hooks/use-auth';

export function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { isLoading, user } = useAdminAuth();

  const path = pathname.replace(/\/+$/, '') || '/';
  const section = path === ACCOUNT_ENTRY.href ? 'Settings' : entryFor(path)?.group ?? 'Overview';
  const allowed = canOpenPath(user?.role, path);

  if (isLoading) {
    return (
      <div className="admin-themed flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminSidebar />
      <div className="admin-themed min-h-screen bg-slate-50 lg:pl-64">
        <AdminHeader section={section} />
        <main className="p-4 lg:p-8">
          {allowed ? (
            children
          ) : (
            <div className="mx-auto mt-16 max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">You do not have access to this page</h2>
              <p className="mt-2 text-sm text-slate-500">Your role is {ROLE_LABEL[user?.role as AdminRole] ?? user?.role}. Ask a super admin if you need it.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
