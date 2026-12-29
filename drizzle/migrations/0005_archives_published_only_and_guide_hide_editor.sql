DROP POLICY IF EXISTS "Anyone can read archive list" ON public.archives;

CREATE POLICY "Published archives are public"
  ON public.archives FOR SELECT TO anon
  USING (publication_status = 'published'::public.archive_publication_status);

CREATE POLICY "Signed-in users read published archives, staff read all"
  ON public.archives FOR SELECT TO authenticated
  USING (
    publication_status = 'published'::public.archive_publication_status
    OR (select private.has_role((select auth.uid()), 'admin'::public.app_role))
    OR (select private.has_role((select auth.uid()), 'editor'::public.app_role))
  );

REVOKE SELECT ON public.guide_content FROM anon, authenticated;
GRANT SELECT (lang, content, updated_at) ON public.guide_content TO anon, authenticated;