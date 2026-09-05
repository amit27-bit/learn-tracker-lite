ALTER TABLE public.attendance_state ADD COLUMN IF NOT EXISTS share_token uuid;
CREATE UNIQUE INDEX IF NOT EXISTS attendance_state_share_token_key ON public.attendance_state (share_token) WHERE share_token IS NOT NULL;
GRANT SELECT ON public.attendance_state TO anon;
DROP POLICY IF EXISTS "Anyone can view shared attendance" ON public.attendance_state;
CREATE POLICY "Anyone can view shared attendance" ON public.attendance_state FOR SELECT TO anon USING (share_token IS NOT NULL);