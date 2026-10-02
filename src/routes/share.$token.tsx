import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, Eye } from "lucide-react";
import { useState } from "react";

import { BarChart } from "@/components/attendance/BarChart";
import { RingChart } from "@/components/attendance/RingChart";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getSharedAttendance } from "@/lib/attendance-cloud.functions";
import { SEMESTERS, aggregate, totals, type Subject } from "@/lib/attendance";

const TITLE = "Shared attendance — read only";
const DESCRIPTION =
  "A read-only view of a shared subject-wise attendance record, with totals, percentages and charts.";

export const Route = createFileRoute("/share/$token")({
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
  component: SharedView,
  errorComponent: () => (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <p className="text-muted-foreground">This share link is not valid.</p>
    </main>
  ),
  notFoundComponent: () => (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <p className="text-muted-foreground">Nothing shared here.</p>
    </main>
  ),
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

const LOG_CATEGORY_META: Record<"present" | "absent" | "awaiting", { label: string; color: string }> = {
  present: { label: "Present", color: "var(--color-present)" },
  absent: { label: "Absent", color: "var(--color-absent)" },
  awaiting: { label: "Awaiting", color: "var(--color-warning)" },
};

const logTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function ReadOnlySubject({ subject }: { subject: Subject }) {
  const { held, percentage } = totals(subject);
  const [showLogs, setShowLogs] = useState(false);
  return (
    <article className="panel flex flex-col gap-5 border border-border bg-card p-5 sm:p-6">
      <div>
        <h3 className="font-display text-lg leading-tight font-semibold">
          {subject.name || "Untitled subject"}
        </h3>
        <p className="mt-1 text-xs tracking-[0.14em] text-muted-foreground uppercase">
          {held} classes held
        </p>
      </div>
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <RingChart
          size={148}
          thickness={16}
          centerLabel={held === 0 ? "—" : `${Math.round(percentage)}%`}
          centerSub="ATTENDED"
          slices={[
            { value: subject.present, color: "var(--color-present)", label: "Present" },
            { value: subject.absent, color: "var(--color-absent)", label: "Absent" },
            { value: subject.awaiting ?? 0, color: "var(--color-warning)", label: "Awaiting" },
          ]}
        />
        <div className="grid w-full flex-1 grid-cols-2 gap-3">
          <Stat label="Present" value={String(subject.present)} color="var(--color-present)" />
          <Stat label="Absent" value={String(subject.absent)} color="var(--color-absent)" />
          <Stat label="Awaiting" value={String(subject.awaiting ?? 0)} color="var(--color-warning)" />
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <button
          type="button"
          onClick={() => setShowLogs((v) => !v)}
          aria-expanded={showLogs}
          className="flex w-full items-center justify-between gap-2 text-xs tracking-[0.14em] text-muted-foreground uppercase transition-colors hover:text-foreground"
        >
          <span>Activity log · {subject.logs.length}</span>
          <ChevronDown
            className={`size-4 transition-transform ${showLogs ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>

        {showLogs && (
          <ul className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pr-1">
            {subject.logs.length === 0 && (
              <li className="text-sm text-muted-foreground">No entries yet.</li>
            )}
            {[...subject.logs]
              .sort((a, b) => b.at - a.at)
              .map((log) => (
                <li
                  key={log.id}
                  className="flex items-center gap-2 border border-border bg-surface/70 px-3 py-1.5"
                >
                  <span className="flex shrink-0 items-center gap-2 text-sm font-medium">
                    <span
                      className="size-2.5 shrink-0"
                      style={{ backgroundColor: LOG_CATEGORY_META[log.category].color }}
                      aria-hidden
                    />
                    {LOG_CATEGORY_META[log.category].label}
                  </span>
                  <span className="flex-1 truncate text-right text-xs tabular-nums text-muted-foreground">
                    {logTimeFormat.format(new Date(log.at))}
                  </span>
                </li>
              ))}
          </ul>
        )}
      </div>
    </article>
  );
}

function SharedView() {
  const { token } = Route.useParams();
  const fetchShared = useServerFn(getSharedAttendance);
  const [semester, setSemester] = useState(1);

  const { data, isPending, isError } = useQuery({
    queryKey: ["shared-attendance", token],
    queryFn: () => fetchShared({ data: { token } }),
  });

  const bundles = data?.bundles ?? null;
  const subjects = bundles?.find((b) => b.semester === semester)?.subjects ?? [];
  const overall = aggregate(subjects);
  const { held, percentage } = totals(overall);

  return (
    <main className="min-h-screen">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-[11px] tracking-[0.24em] text-muted-foreground uppercase">
              <Eye className="size-3.5" aria-hidden /> Read-only share
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Shared attendance
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              You are viewing someone&apos;s attendance record. Nothing here can be changed.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <label
                htmlFor="share-semester"
                className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase"
              >
                Semester
              </label>
              <Select value={String(semester)} onValueChange={(v) => setSemester(Number(v))}>
                <SelectTrigger id="share-semester" className="w-[170px] rounded-none">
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
            <Button asChild variant="outline" className="rounded-none">
              <Link to="/">Make your own</Link>
            </Button>
          </div>
        </header>

        {isPending && <p className="py-10 text-sm text-muted-foreground">Loading…</p>}
        {(isError || (!isPending && !bundles)) && (
          <p className="py-10 text-sm text-muted-foreground">
            This link is no longer active.
          </p>
        )}

        {bundles && (
          <>
            <section className="py-8">
              <h2 className="sr-only">Overall attendance</h2>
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
                  <Stat
                    label="Present"
                    value={String(overall.present)}
                    color="var(--color-present)"
                  />
                  <Stat
                    label="Absent"
                    value={String(overall.absent)}
                    color="var(--color-absent)"
                  />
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

            <section className="pb-16">
              <h2 className="mb-4 font-display text-xl font-semibold">Subjects</h2>
              <div className="grid gap-5 md:grid-cols-2">
                {subjects.map((s) => (
                  <ReadOnlySubject key={s.id} subject={s} />
                ))}
                {subjects.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No subjects logged for this semester.
                  </p>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
