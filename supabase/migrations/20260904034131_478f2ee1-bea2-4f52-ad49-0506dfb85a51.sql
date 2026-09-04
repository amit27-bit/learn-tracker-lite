CREATE TABLE public.attendance_state (
  user_id UUID NOT NULL PRIMARY KEY,
  subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendance_state TO authenticated;
GRANT ALL ON public.attendance_state TO service_role;

ALTER TABLE public.attendance_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own attendance"
ON public.attendance_state FOR ALL TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$
LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_attendance_state_updated_at
BEFORE UPDATE ON public.attendance_state
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();