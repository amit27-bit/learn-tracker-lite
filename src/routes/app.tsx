import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Cloud, Link2, Link2Off, LogOut, Plus, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { BarChart } from "@/components/attendance/BarChart";
import { RingChart } from "@/components/attendance/RingChart";
import { SubjectCard } from "@/components/attendance/SubjectCard";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserBadge } from "@/components/attendance/UserBadge";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";
import {
  getShareToken,
  loadAttendance,
  saveAttendance,
  setSharing,
} from "@/lib/attendance-cloud.functions";
import { isVerified } from "@/lib/verification";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SEMESTERS, aggregate, totals, useAttendance } from "@/lib/attendance";

const TITLE = "Attendance Tracker — Subject-wise Class Attendance";
const DESCRIPTION =
  "Track present and absent classes for each subject, with live totals, attendance percentage and geometric charts.";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Tracker,
});

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="border border-border bg-surface/70 p-4">
      <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums" style={{ color }}>
        {value}
      </p>
    </div>
  );
}

function Tracker() {
  const {
    subjects,
    semester,
    setSemester,
    exportBundles,
    importBundles,
    loaded,
    adjust,
    setCount,
    rename,
    resetSubject,
    addSubject,
    removeSubject,
    removeLog,
    setLogDate,
    setLogCategory,
    resetAll,
  } = useAttendance();

  const { user, ready } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && user && !isVerified(user.id)) navigate({ to: "/auth", replace: true });
  }, [ready, user, navigate]);
  const queryClient = useQueryClient();
  const load = useServerFn(loadAttendance);
  const save = useServerFn(saveAttendance);
  const readShareToken = useServerFn(getShareToken);
  const toggleSharing = useServerFn(setSharing);
  const [saving, setSaving] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [sharingBusy, setSharingBusy] = useState(false);
  const pulledFor = useRef<string | null>(null);

  useEffect(() => {
    if (!user || !loaded || pulledFor.current === user.id) return;
    pulledFor.current = user.id;
    load()
      .then((res) => {
        if (res?.bundles && res.bundles.length > 0) {
          importBundles(res.bundles);
          toast.success("Loaded your saved attendance.");
        }
      })
      .catch(() => toast.error("Could not load your saved attendance."));
  }, [user, loaded, load, importBundles]);

  async function onSave() {
    setSaving(true);
    try {
      await save({ data: { bundles: exportBundles() } });
      toast.success("Attendance saved to your account.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!user) {
      setShareToken(null);
      return;
    }
    readShareToken()
      .then((res) => setShareToken(res?.token ?? null))
      .catch(() => setShareToken(null));
  }, [user, readShareToken]);

  async function onToggleShare() {
    setSharingBusy(true);
    try {
      // Make sure the shared snapshot reflects what is on screen.
      if (!shareToken) await save({ data: { bundles: exportBundles() } });
      const res = await toggleSharing({ data: { enabled: !shareToken } });
      setShareToken(res?.token ?? null);
      if (res?.token) {
        const url = `${window.location.origin}/share/${res.token}`;
        try {
          await navigator.clipboard.writeText(url);
          toast.success("Read-only link copied to clipboard.");
        } catch {
          toast.success(`Read-only link: ${url}`);
        }
      } else {
        toast.success("Sharing turned off. The old link no longer works.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update sharing");
    } finally {
      setSharingBusy(false);
    }
  }

  async function onCopyShare() {
    if (!shareToken) return;
    const url = `${window.location.origin}/share/${shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Read-only link copied to clipboard.");
    } catch {
      toast.success(`Read-only link: ${url}`);
    }
  }

  async function onSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    pulledFor.current = null;
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  const overall = aggregate(subjects);
  const { held, percentage } = totals(overall);

  return (
    <main className="relative min-h-screen">
      <div className="absolute right-4 top-4 z-20 sm:right-6 lg:right-8">
        <UserBadge />
      </div>
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="pr-16 sm:pr-0">
            <p className="text-[11px] tracking-[0.24em] text-muted-foreground uppercase">
              Personal semester log
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Attendance Tracker
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Log every class as present or absent. Each semester keeps its own subjects and logs.
              Saved to this device, and to your account when you press Save.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <label
                htmlFor="semester"
                className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase"
              >
                Semester
              </label>
              <Select value={String(semester)} onValueChange={(v) => setSemester(Number(v))}>
                <SelectTrigger id="semester" className="w-[170px] rounded-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-none">
                  {SEMESTERS.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      Semester {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <ThemeToggle />
            {user ? (
              <>
                <Button className="rounded-none" onClick={onSave} disabled={saving}>
                  <Cloud className="size-4" /> {saving ? "Saving…" : "Save to cloud"}
                </Button>
                <Button
                  variant={shareToken ? "secondary" : "outline"}
                  className="rounded-none"
                  onClick={onToggleShare}
                  disabled={sharingBusy}
                >
                  {shareToken ? <Link2Off className="size-4" /> : <Link2 className="size-4" />}
                  {sharingBusy ? "Working…" : shareToken ? "Stop sharing" : "Share read-only link"}
                </Button>
                {shareToken && (
                  <Button variant="outline" className="rounded-none" onClick={onCopyShare}>
                    <Link2 className="size-4" /> Copy link
                  </Button>
                )}
                <Button variant="outline" className="rounded-none" onClick={onSignOut}>
                  <LogOut className="size-4" /> Sign out
                </Button>
              </>
            ) : (
              <Button asChild className="rounded-none">
                <Link to="/auth">
                  <Cloud className="size-4" /> Sign in to save
                </Link>
              </Button>
            )}
            <Button variant="outline" className="rounded-none" onClick={resetAll}>
              <RotateCcw className="size-4" /> Reset all
            </Button>
            <Button variant="outline" className="rounded-none" onClick={addSubject}>
              <Plus className="size-4" /> Add subject
            </Button>
            <UserBadge />
          </div>
        </header>

        <section aria-labelledby="overview" className="py-8">
          <h2 id="overview" className="sr-only">
            Overall attendance
          </h2>
          <div className="panel grid gap-6 border border-border bg-card p-6 lg:grid-cols-[auto_1fr_1fr] lg:items-center">
            <div className="flex justify-center">
              <RingChart
                size={200}
                thickness={22}
                centerLabel={held === 0 ? "—" : `${Math.round(percentage)}%`}
                centerSub="OVERALL"
                slices={[
                  { value: overall.present, color: "var(--color-present)", label: "Present" },
                  { value: overall.absent, color: "var(--color-absent)", label: "Absent" },
                  { value: overall.awaiting, color: "var(--color-warning)", label: "Awaiting" },
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 self-center">
              <Stat label="Present" value={String(overall.present)} color="var(--color-present)" />
              <Stat label="Absent" value={String(overall.absent)} color="var(--color-absent)" />
              <Stat label="Awaiting" value={String(overall.awaiting)} color="var(--color-warning)" />
              <Stat label="Classes held" value={String(held)} />
            </div>
            <div className="self-center">
              <p className="mb-4 text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                Per subject
              </p>
              <BarChart
                data={subjects.map((s) => {
                  const t = totals(s);
                  return { label: s.name || "Untitled", value: t.percentage, held: t.held };
                })}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="subjects" className="pb-16">
          <h2 id="subjects" className="mb-4 font-display text-xl font-semibold">
            Subjects
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {subjects.map((s) => (
              <SubjectCard
                key={s.id}
                subject={s}
                onAdjust={adjust}
                onSet={setCount}
                onRename={rename}
                onReset={resetSubject}
                onRemove={removeSubject}
                onRemoveLog={removeLog}
                onEditLog={setLogDate}
                onSetLogCategory={setLogCategory}
              />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
