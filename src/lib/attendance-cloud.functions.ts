import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SemesterBundle, Subject } from "@/lib/attendance";

/** Legacy rows stored a flat Subject[]; new rows store SemesterBundle[]. */
function toBundles(value: unknown): SemesterBundle[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const first = value[0] as Record<string, unknown>;
  if (first && typeof first["semester"] === "number") return value as SemesterBundle[];
  return [{ semester: 1, subjects: value as Subject[] }];
}

export const loadAttendance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("attendance_state")
      .select("subjects, updated_at")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return { bundles: null, updatedAt: null };
    return {
      bundles: toBundles(data.subjects as unknown),
      updatedAt: data.updated_at,
    };
  });

export const saveAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { bundles: SemesterBundle[] }) => {
    if (!input || !Array.isArray(input.bundles)) throw new Error("Invalid payload");
    return input;
  })
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("attendance_state").upsert(
      {
        user_id: context.userId,
        subjects: data.bundles as unknown as never,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true, savedAt: new Date().toISOString() };
  });

export const getShareToken = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("attendance_state")
      .select("share_token")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return { token: data?.share_token ?? null };
  });

export const setSharing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { enabled: boolean }) => {
    if (!input || typeof input.enabled !== "boolean") throw new Error("Invalid payload");
    return input;
  })
  .handler(async ({ data, context }) => {
    const token = data.enabled ? crypto.randomUUID() : null;
    const { data: existing, error: readError } = await context.supabase
      .from("attendance_state")
      .select("share_token")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    if (data.enabled && existing?.share_token) return { token: existing.share_token };

    const { error } = await context.supabase.from("attendance_state").upsert(
      {
        user_id: context.userId,
        share_token: token,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error(error.message);
    return { token };
  });

/** Public, read-only fetch of a shared snapshot. No auth required. */
export const getSharedAttendance = createServerFn({ method: "GET" })
  .inputValidator((input: { token: string }) => {
    const token = input?.token ?? "";
    if (!/^[0-9a-f-]{36}$/i.test(token)) throw new Error("Invalid share link");
    return { token };
  })
  .handler(async ({ data }) => {
    const { createClient } = await import("@supabase/supabase-js");
    const client = createClient<import("@/integrations/supabase/types").Database>(
      process.env["SUPABASE_URL"]!,
      process.env["SUPABASE_PUBLISHABLE_KEY"]!,
      { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
    );
    const { data: row, error } = await client
      .from("attendance_state")
      .select("subjects, updated_at")
      .eq("share_token", data.token)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) return { bundles: null, updatedAt: null };
    return { bundles: toBundles(row.subjects as unknown), updatedAt: row.updated_at };
  });
