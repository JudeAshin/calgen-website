'use client';

import { type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { AdminAuthProvider } from '@/admin/hooks/use-auth';
import { AdminLayout } from '@/admin/layouts/admin-layout';
import { useAuthGuard } from '@/admin/hooks/use-auth-guard';
import { AdminThemeProvider, THEME_BOOT_SCRIPT } from '@/admin/theme/theme';

function AdminGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // trailingSlash is on, so the pathname arrives as '/admin/login/'.
  const isLogin = pathname.replace(/\/+$/, '') === '/admin/login';
  const { isLoading } = useAuthGuard();

  if (isLogin) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="admin-themed flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600" />
      </div>
    );
  }

  return <AdminLayout>{children}</AdminLayout>;
}

export default function AdminRouteLayout({ children }: { children: ReactNode }) {
  return (
    <AdminThemeProvider>
      <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      <AdminAuthProvider>
        <AdminGuard>{children}</AdminGuard>
      </AdminAuthProvider>
    </AdminThemeProvider>
  );
}