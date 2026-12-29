CREATE OR REPLACE FUNCTION public.guide_content_stamp_editor()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_by := auth.uid();
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guide_content_stamp_editor ON public.guide_content;
CREATE TRIGGER guide_content_stamp_editor
  BEFORE INSERT OR UPDATE ON public.guide_content
  FOR EACH ROW EXECUTE FUNCTION public.guide_content_stamp_editor();