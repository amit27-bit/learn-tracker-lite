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
