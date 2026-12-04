'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Megaphone, Loader2, AlertCircle, RefreshCw, Users, User, PowerOff } from 'lucide-react';
import { adsService } from '@/admin/services/ads-service';
import { useToast } from '@/hooks/use-toast';
import { useAdminAuth } from '@/admin/hooks/use-auth';
import type { Advertisement } from '@/admin/types/ads';
import { AdCard } from '@/admin/components/ads/ad-card';
import { CreateAdForm } from '@/admin/components/ads/create-ad-form';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Pager } from '@/admin/components/shared/bits';

type DeleteTarget = string | null;


type AdGroup = 'running' | 'scheduled' | 'off' | 'ended';

/** How the ad looks inside the Calgen app, in a phone frame. */
function PhonePreview({ ad, onClose }: { ad: Advertisement; onClose: () => void }) {
  const forHosts = (ad.roles ?? []).includes('host') && !(ad.roles ?? []).includes('caller');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="flex flex-col items-center gap-3">
        <div className="relative h-[620px] w-[300px] rounded-[2.75rem] bg-[#0f172a] p-3 shadow-2xl ring-1 ring-[#334155]">
          <div className="absolute left-1/2 top-3 z-10 h-6 w-28 -translate-x-1/2 rounded-b-2xl bg-[#0f172a]" />
          <div className="flex h-full flex-col overflow-hidden rounded-[2.2rem] bg-[#f8fafc] text-[#0f172a]">
            <div className="flex items-center justify-between px-5 pb-2 pt-8 text-[0.65rem] font-semibold text-[#64748b]"><span>9:41</span><span>●●● 100%</span></div>
            <div className="flex items-center gap-2 px-5 pb-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-mark.png" alt="" className="h-7 w-7 rounded-full" />
              <span className="text-base font-bold">Calgen</span>
              <span className="ml-auto rounded-full bg-[#fef3c7] px-2 py-0.5 text-[0.65rem] font-bold text-[#b45309]">🪙 340</span>
            </div>
            <div className="flex-1 space-y-3 overflow-hidden px-4">
              <div className="overflow-hidden rounded-2xl bg-[#ffffff] shadow-md">
                {ad.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={ad.image} alt="" className="h-32 w-full object-cover" />
                )}
                <div className="p-3">
                  <p className="text-sm font-bold">{ad.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-[#64748b]">{ad.description}</p>
                  <span className="mt-2 inline-block rounded-full bg-[#059669] px-3 py-1 text-xs font-semibold text-[#fff]">Open</span>
                </div>
              </div>
              <p className="pt-1 text-xs font-semibold text-[#64748b]">{forHosts ? 'Your calls today' : 'Hosts online now'}</p>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 rounded-2xl bg-[#ffffff] p-3 shadow-sm">
                  <span className="h-9 w-9 rounded-full bg-[#e2e8f0]" />
                  <span className="flex-1 space-y-1.5"><span className="block h-2 w-2/3 rounded bg-[#e2e8f0]" /><span className="block h-2 w-1/3 rounded bg-[#f1f5f9]" /></span>
                  <span className="h-7 w-14 rounded-full bg-[#d1fae5]" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="text-sm text-[#fff]/80">Preview for {forHosts ? 'hosts' : (ad.roles ?? []).includes('host') ? 'callers and hosts' : 'callers'} · tap outside to close</p>
      </div>
    </div>
  );
}

export function AdvertisementsContent() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAdminAuth();

  const [runningCallerAds, setRunningCallerAds] = useState<Advertisement[]>([]);
  const [runningHostAds, setRunningHostAds] = useState<Advertisement[]>([]);
  const [inactiveAds, setInactiveAds] = useState<Advertisement[]>([]);
  const [allAds, setAllAds] = useState<Advertisement[]>([]);
  const [group, setGroup] = useState<AdGroup>('running');
  const [audience, setAudience] = useState<'all' | 'caller' | 'host'>('all');
  const [preview, setPreview] = useState<Advertisement | null>(null);
  const [adPage, setAdPage] = useState(1);
  const [adPg, setAdPg] = useState<{ page: number; total: number; total_pages: number } | null>(null);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Grouped and paged on the server: only the visible page is loaded.
      const res = await adsService.getAdsPage({ group, role: audience === 'all' ? undefined : audience, page: adPage, limit: 12 });
      setAllAds(res.data ?? []);
      setCounts(res.counts ?? null);
      setAdPg(res.pagination ?? null);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? (err as { message: string }).message
          : 'Failed to load advertisements.',
      );
    } finally {
      setLoading(false);
    }
  }, [group, audience, adPage]);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    fetchAll();
  }, [authLoading, isAuthenticated, fetchAll]);

  const handleToggle = async (id: string) => {
    try {
      await adsService.toggleAd(id);
      toast({ title: 'Advertisement status updated.' });
      await fetchAll();
    } catch (err) {
      toast({
        title: 'Failed to toggle advertisement',
        description:
          err && typeof err === 'object' && 'message' in err
            ? (err as { message: string }).message
            : undefined,
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adsService.deleteAd(deleteTarget);
      toast({ title: 'Advertisement deleted.' });
      setDeleteTarget(null);
      await fetchAll();
    } catch (err) {
      toast({
        title: 'Failed to delete advertisement',
        description:
          err && typeof err === 'object' && 'message' in err
            ? (err as { message: string }).message
            : undefined,
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateSuccess = () => {
    setCreateOpen(false);
    toast({ title: 'Advertisement created successfully.' });
    fetchAll();
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Advertisement Management</h2>
            <p className="text-sm text-slate-500">Manage caller and host advertisements</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchAll}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Create Advertisement
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <div>
            <p>{error}</p>
            <button
              onClick={fetchAll}
              className="mt-1 text-xs font-medium text-red-600 underline hover:text-red-700"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        </div>
      )}

      {/* Content */}
      {!loading && !error && (() => {
        const list = allAds;
        const count = (g: AdGroup) => counts?.[g] ?? 0;
        const GROUPS: { id: AdGroup; label: string; hint: string; dot: string }[] = [
          { id: 'running', label: 'Running', hint: 'Showing in the app right now', dot: 'bg-emerald-500' },
          { id: 'scheduled', label: 'Scheduled', hint: 'Turned on, starts later', dot: 'bg-sky-500' },
          { id: 'off', label: 'Off', hint: 'Turned off by an admin', dot: 'bg-slate-400' },
          { id: 'ended', label: 'Ended', hint: 'Past their end date', dot: 'bg-red-400' },
        ];
        return (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {GROUPS.map((g) => (
                <button key={g.id} onClick={() => { setGroup(g.id); setAdPage(1); }}
                  className={`rounded-2xl border p-4 text-left shadow-sm transition-colors ${group === g.id ? 'border-emerald-400 bg-white ring-4 ring-emerald-500/10' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                  <span className="flex items-center gap-2 text-sm font-medium text-slate-600"><span className={`h-2.5 w-2.5 rounded-full ${g.dot}`} />{g.label}</span>
                  <span className="mt-1 block text-2xl font-bold text-slate-900">{count(g.id)}</span>
                  <span className="block text-xs text-slate-500">{g.hint}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-slate-500">Shown to:</span>
              {(['all', 'caller', 'host'] as const).map((a) => (
                <button key={a} onClick={() => { setAudience(a); setAdPage(1); }}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium ${audience === a ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  {a === 'all' ? 'Everyone' : a === 'caller' ? 'Callers' : 'Hosts'}
                </button>
              ))}
            </div>

            {list.length === 0 ? (
              <EmptyState icon={group === 'off' ? PowerOff : Megaphone} title={`No ${GROUPS.find((g) => g.id === group)!.label.toLowerCase()} ads`} description="Nothing here for this audience." />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((ad) => (
                  <AdCard key={ad.id} ad={ad} onToggle={handleToggle} onDelete={(id) => setDeleteTarget(id)} onPreview={setPreview} />
                ))}
              </div>
            )}
            {adPg && <Pager page={adPg.page} totalPages={adPg.total_pages} total={adPg.total} onPage={setAdPage} />}
          </>
        );
      })()}

      {preview && <PhonePreview ad={preview} onClose={() => setPreview(null)} />}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Advertisement</DialogTitle>
          </DialogHeader>
          <CreateAdForm
            onSuccess={handleCreateSuccess}
            onCancel={() => setCreateOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete advertisement?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will remove the advertisement. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" /> Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Megaphone;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Icon className="h-6 w-6" />
      </div>
      <h4 className="text-sm font-semibold text-slate-700">{title}</h4>
      <p className="mt-1 max-w-sm text-xs text-slate-400">{description}</p>
    </div>
  );
}
