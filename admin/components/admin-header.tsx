'use client';

import Link from 'next/link';
import { ChevronRight, Settings } from 'lucide-react';
import { ThemeToggle } from '@/admin/theme/theme';

interface AdminHeaderProps {
  /** Which part of the panel the page belongs to (Operations, Money, ...). The page shows its own title. */
  section: string;
}

/** Section breadcrumb on the left; theme and settings on the right. Profile and logout live in the sidebar footer. */
export function AdminHeader({ section }: AdminHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 pl-16 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
        <Link href="/admin" className="font-medium text-slate-500 hover:text-slate-900">Calgen Admin</Link>
        <ChevronRight className="h-4 w-4 flex-none text-slate-400" />
        <span className="truncate font-medium text-slate-900">{section}</span>
      </nav>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Link
          href="/admin/settings"
          aria-label="Settings"
          title="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <Settings className="h-[18px] w-[18px]" />
        </Link>
      </div>
    </header>
  );
}
