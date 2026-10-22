import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useSession } from "@/hooks/useSession";
import { isVerified, markVerified, makeChallenge, type Challenge } from "@/lib/verification";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.46 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

const TITLE = "Sign in — Attendance Tracker";
const DESCRIPTION =
  "Sign in with your Google account to save your subject-wise attendance to the cloud and keep it across devices and redeploys.";

export const Route = createFileRoute("/auth")({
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
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, ready } = useSession();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && user && isVerified(user.id)) navigate({ to: "/app", replace: true });
  }, [ready, user, navigate]);

  async function onGoogle() {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
        extraParams: { prompt: "select_account" },
      });
      if (result.error) {
        throw result.error;
      }
      if (result.redirected) return;
      toast.success("Signed in with Google.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  if (ready && user && !isVerified(user.id)) {
    return <VerifyPanel />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-16">
      <div className="panel w-full max-w-md border border-border bg-card p-8">
        <p className="text-[11px] tracking-[0.24em] text-muted-foreground uppercase">
          Cloud attendance
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in with your Google account to save your attendance privately and access it across
          devices. We use Google sign-in only — no separate password to create or remember.
        </p>

        <div className="mt-6 space-y-3">
          <Button
            type="button"
            variant="outline"
            className="w-full rounded-none"
            disabled={busy}
            onClick={onGoogle}
          >
            <GoogleIcon className="size-4" /> Continue with Google
          </Button>
        </div>

        <div className="mt-6 border-t border-border pt-4">
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
            ← Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}

function VerifyPanel() {
  const navigate = useNavigate();
  const { user } = useSession();
  const [challenge, setChallenge] = useState<Challenge>(() => makeChallenge());
  const [picked, setPicked] = useState<number[]>([]);
  const [notRobot, setNotRobot] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = (user?.user_metadata ?? {}) as Record<string, string | undefined>;
  const name = meta["full_name"] ?? meta["name"] ?? "—";
  const email = user?.email ?? meta["email"] ?? "—";
  const photo = meta["avatar_url"] ?? meta["picture"] ?? null;

  function toggleTile(id: number) {
    setError(null);
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function onConfirm() {
    if (!user) return;
    if (!notRobot) {
      setError("Please tick “I'm not a robot”.");
      return;
    }
    const correct = challenge.tiles.filter((t) => t.correct).map((t) => t.id);
    const ok =
      picked.length === correct.length && correct.every((id) => picked.includes(id));
    if (!ok) {
      setError("That selection was not quite right. Here is a new set of images.");
      setChallenge(makeChallenge());
      setPicked([]);
      return;
    }
    markVerified(user.id);
    toast.success("Verified. Welcome aboard!");
    navigate({ to: "/app", replace: true });
  }

  async function onUseAnother() {
    await supabase.auth.signOut();
    setChallenge(makeChallenge());
    setPicked([]);
    setNotRobot(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-16">
      <div className="panel w-full max-w-lg border border-border bg-card p-8">
        <p className="text-[11px] tracking-[0.24em] text-muted-foreground uppercase">
          Step 2 of 2 — verification
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">
          Confirm it&apos;s really you
        </h1>

        <div className="mt-5 flex items-center gap-4 border border-border bg-background/60 p-4">
          {photo ? (
            <img
              src={photo}
              alt={`${name} profile`}
              referrerPolicy="no-referrer"
              className="size-14 rounded-full object-cover"
            />
          ) : (
            <div className="flex size-14 items-center justify-center rounded-full bg-muted text-lg font-semibold">
              {name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold">{name}</p>
            <p className="truncate text-sm text-muted-foreground">{email}</p>
            <p className="mt-1 text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
              From your Google account
            </p>
          </div>
        </div>

        <div className="mt-6">
          <p className="text-sm font-medium">
            Select every image that shows{" "}
            <span className="text-primary">{challenge.prompt}</span>
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {challenge.tiles.map((tile) => {
              const active = picked.includes(tile.id);
              return (
                <button
                  key={tile.id}
                  type="button"
                  aria-pressed={active}
                  aria-label={tile.label}
                  onClick={() => toggleTile(tile.id)}
                  className={`flex aspect-square items-center justify-center border text-3xl transition ${
                    active
                      ? "border-primary bg-primary/15 ring-2 ring-primary"
                      : "border-border bg-background/60 hover:bg-muted"
                  }`}
                >
                  <span aria-hidden="true">{tile.glyph}</span>
                </button>
              );
            })}
          </div>
        </div>

        <label className="mt-5 flex cursor-pointer items-center gap-3 border border-border bg-background/60 p-3 text-sm">
          <input
            type="checkbox"
            checked={notRobot}
            onChange={(e) => {
              setNotRobot(e.target.checked);
              setError(null);
            }}
            className="size-5 accent-[var(--primary)]"
          />
          I&apos;m not a robot
        </label>

        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button type="button" className="rounded-none" onClick={onConfirm}>
            Verify and continue
          </Button>
          <Button
            type="button"
            variant="outline"
            className="rounded-none"
            onClick={onUseAnother}
          >
            Use another account
          </Button>
        </div>

        <div className="mt-6 border-t border-border pt-4">
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
            ← Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
