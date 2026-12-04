'use client';

import { LogoMark } from '@/components/site/logo';
import { getLogoLabel, type LogoType } from '@/admin/types/logos';
import { cn } from '@/lib/utils';

const FESTIVAL_STYLES: Record<
  string,
  { bg: string; emoji: string; label: string }
> = {
  default: { bg: '', emoji: '', label: '' },
  pongal: { bg: 'bg-amber-100 text-amber-700', emoji: '🌾', label: 'Pongal' },
  holi: { bg: 'bg-pink-100 text-pink-700', emoji: '🎨', label: 'Holi' },
  ramzan: { bg: 'bg-emerald-100 text-emerald-700', emoji: '🌙', label: 'Ramzan' },
  deepawali: { bg: 'bg-orange-100 text-orange-700', emoji: '🪔', label: 'Deepawali' },
  christmas: { bg: 'bg-red-100 text-red-700', emoji: '🎄', label: 'Christmas' },
  new_year: { bg: 'bg-blue-100 text-blue-700', emoji: '🎉', label: 'New Year' },
};

interface LogoPreviewProps {
  logoType: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-10 w-10', badge: 'h-5 w-5 text-[0.65rem] -bottom-1 -right-1' },
  md: { box: 'h-14 w-14', badge: 'h-6 w-6 text-xs -bottom-1 -right-1' },
  lg: { box: 'h-20 w-20', badge: 'h-8 w-8 text-base -bottom-1 -right-1' },
  xl: { box: 'h-28 w-28', badge: 'h-10 w-10 text-xl -bottom-1.5 -right-1.5' },
};

/**
 * How the app icon looks for a festival: the Calgen mark with the festival's badge on it.
 * (The real festival artwork ships inside the mobile app; this is a stand-in so admins can tell them apart.)
 */
export function LogoPreview({ logoType, size = 'md', className }: LogoPreviewProps) {
  const style = FESTIVAL_STYLES[logoType] ?? FESTIVAL_STYLES.default;
  const dims = SIZE_MAP[size];
  const festive = logoType !== 'default' && !!style.emoji;

  return (
    <div className={cn('relative inline-flex flex-none', dims.box, className)} title={festive ? `${style.label} logo` : 'Default logo'}>
      <LogoMark className={cn('h-full w-full rounded-full', festive && 'ring-[3px]', festive && RING[logoType])} />
      {festive && (
        <span className={cn('absolute flex items-center justify-center rounded-full border-2 border-white shadow', style.bg, dims.badge)}>
          {style.emoji}
        </span>
      )}
    </div>
  );
}

const RING: Record<string, string> = {
  pongal: 'ring-amber-300',
  holi: 'ring-pink-300',
  ramzan: 'ring-emerald-300',
  deepawali: 'ring-orange-300',
  christmas: 'ring-red-300',
  new_year: 'ring-blue-300',
};

export function getFestivalEmoji(logoType: string): string {
  return FESTIVAL_STYLES[logoType]?.emoji ?? '';
}
