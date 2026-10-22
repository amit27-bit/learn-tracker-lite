import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSession } from "@/hooks/useSession";

function initials(name: string) {
  const clean = name.trim();
  return clean.length > 0 ? clean.slice(0, 1).toUpperCase() : "?";
}

function meta(user: NonNullable<ReturnType<typeof useSession>["user"]>) {
  const m = (user.user_metadata ?? {}) as Record<string, string | undefined>;
  const email = user.email ?? m["email"] ?? "—";
  const fallback = email === "—" ? "—" : email.split("@")[0] ?? "—";
  return {
    name: m["full_name"] ?? m["name"] ?? fallback,
    email,
    photo: m["avatar_url"] ?? m["picture"] ?? null,
  };
}

export function UserBadge() {
  const { user } = useSession();
  if (!user) return null;
  const { name, email, photo } = meta(user);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Account details"
          className="flex size-11 items-center justify-center overflow-hidden rounded-full border border-border bg-surface text-sm font-semibold text-foreground transition hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary"
        >
          {photo ? (
            <img
              src={photo}
              alt={name}
              referrerPolicy="no-referrer"
              className="size-full object-cover"
            />
          ) : (
            <span aria-hidden="true">{initials(name)}</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 rounded-none border-border bg-card p-0">
        <div className="flex items-center gap-3 border-b border-border p-4">
          {photo ? (
            <img
              src={photo}
              alt={name}
              referrerPolicy="no-referrer"
              className="size-12 rounded-full object-cover"
            />
          ) : (
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-lg font-semibold">
              {initials(name)}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="truncate text-sm text-muted-foreground">{email}</p>
          </div>
        </div>
        <p className="px-4 py-3 text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
          Signed in with Google
        </p>
      </PopoverContent>
    </Popover>
  );
}
