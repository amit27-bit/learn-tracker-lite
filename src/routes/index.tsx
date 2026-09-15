import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  Cloud,
  GraduationCap,
  LineChart,
  Link2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { RingChart } from "@/components/attendance/RingChart";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/useSession";

const TITLE = "Attendance Tracker — Log every class, own your semester";
const DESCRIPTION =
  "A clean, subject-wise attendance tracker for students. Log present and absent classes per subject, see live percentages and charts, and save securely to your account across devices.";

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
  component: Landing,
});

const FEATURES = [
  {
    icon: CalendarCheck,
    title: "Log every class in one tap",
    body: "Mark each class Present or Absent per subject. Every entry becomes an editable, dated activity log you can revisit or correct anytime.",
  },
  {
    icon: LineChart,
    title: "See your attendance at a glance",
    body: "Live totals, per-subject percentages and geometric ring + bar charts show exactly where you stand — and which classes you can still skip.",
  },
  {
    icon: GraduationCap,
    title: "Eight semesters, kept separate",
    body: "Switch between Semester 1–8 from the dropdown. Each semester keeps its own subjects and logs, so nothing gets mixed up over the years.",
  },
  {
    icon: Cloud,
    title: "Saved to your account",
    body: "Sign in with Google and your attendance is stored privately in your account. It survives republishing and follows you across devices.",
  },
  {
    icon: Link2,
    title: "Share a read-only link",
    body: "Generate a link to your whole tracker that anyone can view but no one can edit — perfect for mentors, parents or study groups.",
  },
  {
    icon: ShieldCheck,
    title: "Private to you",
    body: "Your data is locked to your account. Only the people you share a link with can see a read-only snapshot — nothing more.",
  },
];

function Landing() {
  const { user } = useSession();

  return (
    <main className="min-h-screen">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/70 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center border border-border bg-card">
              <GraduationCap className="size-4 text-foreground" />
            </span>
            <span className="font-display text-base font-bold tracking-tight">
              Attendance Tracker
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Button asChild className="rounded-none">
                <Link to="/app">Open tracker</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="outline" className="rounded-none">
                  <Link to="/auth">Log in</Link>
                </Button>
                <Button asChild className="rounded-none">
                  <Link to="/auth">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="flex items-center gap-2 text-[11px] tracking-[0.24em] text-muted-foreground uppercase">
              <Sparkles className="size-3.5" aria-hidden /> Built for students
            </p>
            <h1 className="mt-4 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Never lose track of a single class again.
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              Attendance Tracker is a clean, subject-wise log for your college semester. Mark every
              class Present or Absent, watch your percentage update live, and know exactly how many
              classes you can still afford to miss — all saved privately to your account.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <Button asChild size="lg" className="rounded-none">
                  <Link to="/app">Open your tracker</Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="lg" className="rounded-none">
                    <Link to="/auth">Get started — it's free</Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="rounded-none">
                    <Link to="/auth">Log in</Link>
                  </Button>
                </>
              )}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Sign in with your Google account — no passwords to remember.
            </p>
          </div>

          {/* Demo card */}
          <div className="panel relative border border-border bg-card p-6 sm:p-8">
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
              <RingChart
                size={184}
                thickness={20}
                centerLabel="86%"
                centerSub="OVERALL"
                slices={[
                  { value: 86, color: "var(--color-present)", label: "Present" },
                  { value: 14, color: "var(--color-absent)", label: "Absent" },
                ]}
              />
              <div className="grid w-full grid-cols-2 gap-3">
                <div className="border border-border bg-surface/70 p-4">
                  <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                    Present
                  </p>
                  <p
                    className="mt-1 font-display text-2xl font-bold tabular-nums"
                    style={{ color: "var(--color-present)" }}
                  >
                    43
                  </p>
                </div>
                <div className="border border-border bg-surface/70 p-4">
                  <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                    Absent
                  </p>
                  <p
                    className="mt-1 font-display text-2xl font-bold tabular-nums"
                    style={{ color: "var(--color-absent)" }}
                  >
                    7
                  </p>
                </div>
                <div className="col-span-2 border border-border bg-surface/70 p-4">
                  <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                    Classes held
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">50</p>
                </div>
              </div>
            </div>
            <p className="mt-6 text-center text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
              A live preview of your dashboard
            </p>
          </div>
        </div>
      </section>

      {/* Why it helps */}
      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Why students use it every day
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Attendance percentages decide whether you can sit for exams. Attendance Tracker makes
            that number effortless to keep honest.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article key={f.title} className="panel border border-border bg-card p-6">
              <span className="flex size-10 items-center justify-center border border-border bg-surface/70">
                <f.icon className="size-5 text-foreground" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="panel border border-border bg-card p-6 sm:p-10">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-8 grid gap-8 sm:grid-cols-3">
            <li>
              <p className="font-display text-3xl font-bold text-muted-foreground">01</p>
              <h3 className="mt-2 font-display text-lg font-semibold">Sign in with Google</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                One tap with your Google account and your private tracker is ready. No passwords to
                create or remember.
              </p>
            </li>
            <li>
              <p className="font-display text-3xl font-bold text-muted-foreground">02</p>
              <h3 className="mt-2 font-display text-lg font-semibold">Log each class</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Pick a semester, tap Present or Absent on a subject, and edit the date if it
                happened on a different day.
              </p>
            </li>
            <li>
              <p className="font-display text-3xl font-bold text-muted-foreground">03</p>
              <h3 className="mt-2 font-display text-lg font-semibold">Save and share</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Press Save to keep it in your account across devices, or share a read-only link with
                anyone who needs to see it.
              </p>
            </li>
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="panel border border-border bg-card p-8 text-center sm:p-12">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Start tracking your attendance today
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            Free, private, and built around the six subjects you actually study. Sign in with Google
            and your semester log is ready.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {user ? (
              <Button asChild size="lg" className="rounded-none">
                <Link to="/app">Open your tracker</Link>
              </Button>
            ) : (
              <Button asChild size="lg" className="rounded-none">
                <Link to="/auth">Get started</Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p className="flex items-center gap-2">
            <GraduationCap className="size-4" aria-hidden /> Attendance Tracker
          </p>
          <p>Built for students · Private to your account</p>
        </div>
      </footer>
    </main>
  );
}
