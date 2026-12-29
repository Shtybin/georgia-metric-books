CREATE TABLE public.archive_text_i18n (
  kind text NOT NULL CHECK (kind IN ('church','note','area','settlement','collection')),
  ru text NOT NULL CHECK (length(ru) BETWEEN 1 AND 2000),
  en text NOT NULL DEFAULT '' CHECK (length(en) <= 4000),
  ka text NOT NULL DEFAULT '' CHECK (length(ka) <= 4000),
  hy text NOT NULL DEFAULT '' CHECK (length(hy) <= 4000),
  archive_ids text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, ru)
);

GRANT SELECT ON public.archive_text_i18n TO anon;
GRANT SELECT, INSERT, UPDATE ON public.archive_text_i18n TO authenticated;
GRANT ALL ON public.archive_text_i18n TO service_role;

ALTER TABLE public.archive_text_i18n ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Texts of published archives are public"
  ON public.archive_text_i18n FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.archives a WHERE a.id = ANY (archive_ids) AND a.publication_status = 'published'));

CREATE POLICY "Signed-in users read texts of published archives, staff read all"
  ON public.archive_text_i18n FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.archives a WHERE a.id = ANY (archive_ids) AND a.publication_status = 'published')
    OR (select private.has_role((select auth.uid()), 'admin'::public.app_role))
    OR (select private.has_role((select auth.uid()), 'editor'::public.app_role))
  );

CREATE POLICY "Admins can insert archive texts"
  ON public.archive_text_i18n FOR INSERT TO authenticated
  WITH CHECK ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Admins can update archive texts"
  ON public.archive_text_i18n FOR UPDATE TO authenticated
  USING ((select private.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));