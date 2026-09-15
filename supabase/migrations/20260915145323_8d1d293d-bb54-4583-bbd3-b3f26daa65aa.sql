DROP POLICY IF EXISTS "Anyone can view shared attendance" ON public.attendance_state;
REVOKE SELECT ON public.attendance_state FROM anon;