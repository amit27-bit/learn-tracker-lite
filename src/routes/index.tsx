import { createFileRoute } from "@tanstack/react-router";
import { Plus, RotateCcw } from "lucide-react";

import { BarChart } from "@/components/attendance/BarChart";
import { RingChart } from "@/components/attendance/RingChart";
import { SubjectCard } from "@/components/attendance/SubjectCard";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";

import { aggregate, totals, useAttendance } from "@/lib/attendance";

const TITLE = "Attendance Tracker — Subject-wise Class Attendance";
const DESCRIPTION =
  "Track present, absent and awaiting classes for each subject, with live totals, attendance percentage and geometric charts.";

export const Route = createFileRoute("/")({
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
  component: Index,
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


function Index() {
  const {
    subjects,
    adjust,
    setCount,
    rename,
    resetSubject,
    addSubject,
    removeSubject,
    removeLog,
    setLogDate,
    resetAll,
  } = useAttendance();

  const overall = aggregate(subjects);
  const { held, total, percentage } = totals(overall);

  return (
    <main className="min-h-screen">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] tracking-[0.24em] text-muted-foreground uppercase">
              Personal semester log
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Attendance Tracker
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Log every class as present, absent or awaiting. Everything saves automatically on this
              device.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ThemeToggle />
            <Button variant="outline" className="rounded-none" onClick={resetAll}>
              <RotateCcw className="size-4" /> Reset all
            </Button>
            <Button className="rounded-none" onClick={addSubject}>
              <Plus className="size-4" /> Add subject
            </Button>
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
                  { value: overall.awaiting, color: "var(--color-awaiting)", label: "Awaiting" },
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 self-center">
              <Stat label="Present" value={String(overall.present)} color="var(--color-present)" />
              <Stat label="Absent" value={String(overall.absent)} color="var(--color-absent)" />
              <Stat
                label="Awaiting"
                value={String(overall.awaiting)}
                color="var(--color-awaiting)"
              />
              <Stat label="Classes held" value={`${held} / ${total}`} />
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
              />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
