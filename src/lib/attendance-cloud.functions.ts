import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Subject } from "@/lib/attendance";

export const loadAttendance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("attendance_state")
      .select("subjects, updated_at")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return { subjects: null, updatedAt: null };
    return {
      subjects: (data.subjects as unknown as Subject[]) ?? null,
      updatedAt: data.updated_at,
    };
  });

export const saveAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { subjects: Subject[] }) => {
    if (!input || !Array.isArray(input.subjects)) throw new Error("Invalid payload");
    return input;
  })
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("attendance_state").upsert(
      {
        user_id: context.userId,
        subjects: data.subjects as unknown as never,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true, savedAt: new Date().toISOString() };
  });
