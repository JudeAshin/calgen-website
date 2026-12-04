'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';

export type AdminTheme = 'light' | 'dark';

const STORAGE_KEY = 'calgen_admin_theme';
const DARK_CLASS = 'admin-dark';
const NO_TRANSITION_CLASS = 'admin-theme-switching';

/**
 * Runs before React hydrates (rendered as an inline <script>), so a dark-mode admin never sees a flash
 * of the light theme on load. Uses the saved choice, otherwise the device setting.
 */
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem('${STORAGE_KEY}');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('${DARK_CLASS}')}}catch(e){}`;

interface ThemeContextValue {
  theme: AdminTheme;
  /** Switches between light and dark, instantly. */
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function AdminThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<AdminTheme>('light');

  useEffect(() => {
    const root = document.documentElement;
    setTheme(root.classList.contains(DARK_CLASS) ? 'dark' : 'light');
    // Leaving the admin panel (e.g. to the public site) must not leave it dark.
    return () => root.classList.remove(DARK_CLASS);
  }, []);

  /** Switches instantly. Hover/colour transitions are paused for one frame so nothing fades. */
  const toggle = useCallback(() => {
    const root = document.documentElement;
    const next: AdminTheme = root.classList.contains(DARK_CLASS) ? 'light' : 'dark';
    root.classList.add(NO_TRANSITION_CLASS);
    root.classList.toggle(DARK_CLASS, next === 'dark');
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* storage blocked */ }
    setTheme(next);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove(NO_TRANSITION_CLASS)));
  }, []);

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export function useAdminTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAdminTheme must be used within AdminThemeProvider');
  return ctx;
}

/** Sun/moon button. `className` positions it. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggle } = useAdminTheme();
  const dark = theme === 'dark';
  return (
    <span className={className}>
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      className={`flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500`}
    >
      {dark ? <Moon className="h-[18px] w-[18px] text-sky-400" /> : <Sun className="h-[18px] w-[18px] text-amber-500" />}
    </button>
    </span>
  );
}
