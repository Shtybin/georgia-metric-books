CREATE TABLE public.archive_records (
  id text PRIMARY KEY,
  archive_id text NOT NULL REFERENCES public.archives(id),
  place_key text REFERENCES public.archive_places(id),
  package text NOT NULL DEFAULT '',
  dataset_version text NOT NULL DEFAULT '',
  collection text NOT NULL DEFAULT '',
  settlement_ru text NOT NULL DEFAULT '',
  church_ru text NOT NULL DEFAULT '',
  years text NOT NULL DEFAULT '',
  year_status text NOT NULL DEFAULT 'unknown',
  start_year integer,
  end_year integer,
  year_set integer[] NOT NULL DEFAULT '{}',
  events text NOT NULL DEFAULT '',
  archive_ref text NOT NULL DEFAULT '',
  fond text NOT NULL DEFAULT '',
  opis text NOT NULL DEFAULT '',
  case_no text NOT NULL DEFAULT '',
  folios text NOT NULL DEFAULT '',
  level text NOT NULL DEFAULT '',
  source_type text NOT NULL DEFAULT '',
  document_type text NOT NULL DEFAULT '',
  scope text NOT NULL DEFAULT '',
  area_ru text NOT NULL DEFAULT '',
  units integer,
  notes text NOT NULL DEFAULT '',
  source_url text NOT NULL DEFAULT '',
  additional_url text NOT NULL DEFAULT '',
  catalog_dates text NOT NULL DEFAULT '',
  review text NOT NULL DEFAULT '',
  aliases text NOT NULL DEFAULT '',
  search_text text NOT NULL DEFAULT '',
  approved boolean NOT NULL DEFAULT true,
  source jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX archive_records_archive_idx ON public.archive_records (archive_id, id);
CREATE INDEX archive_records_place_idx ON public.archive_records (place_key);
CREATE INDEX archive_records_case_idx ON public.archive_records (fond, opis, case_no);
CREATE INDEX archive_records_years_idx ON public.archive_records USING gin (year_set);
CREATE INDEX archive_records_search_idx ON public.archive_records USING gin (search_text public.gin_trgm_ops);

GRANT SELECT ON public.archive_records TO anon;
GRANT SELECT, INSERT, UPDATE ON public.archive_records TO authenticated;
GRANT ALL ON public.archive_records TO service_role;
ALTER TABLE public.archive_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved records of published archives are public"
  ON public.archive_records FOR SELECT TO anon
  USING (approved AND archive_id IN (SELECT a.id FROM public.archives a WHERE a.publication_status = 'published'::public.archive_publication_status));

CREATE POLICY "Signed-in users read published records, staff read all"
  ON public.archive_records FOR SELECT TO authenticated
  USING (
    (approved AND archive_id IN (SELECT a.id FROM public.archives a WHERE a.publication_status = 'published'::public.archive_publication_status))
    OR (select private.has_role((select auth.uid()), 'admin'::public.app_role))
    OR (select private.has_role((select auth.uid()), 'editor'::public.app_role))
  );

CREATE POLICY "Admins can insert archive records"
  ON public.archive_records FOR INSERT TO authenticated
  WITH CHECK ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Admins can update archive records"
  ON public.archive_records FOR UPDATE TO authenticated
  USING ((select private.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE TRIGGER archive_records_updated_at BEFORE UPDATE ON public.archive_records
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.archive_leads (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  package text NOT NULL DEFAULT '',
  collection text NOT NULL DEFAULT '',
  archive_ref text NOT NULL DEFAULT '',
  reason text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  years text NOT NULL DEFAULT '',
  source_url text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (package, archive_ref, description, years)
);
GRANT SELECT, INSERT ON public.archive_leads TO authenticated;
GRANT ALL ON public.archive_leads TO service_role;
ALTER TABLE public.archive_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can read leads"
  ON public.archive_leads FOR SELECT TO authenticated
  USING (
    (select private.has_role((select auth.uid()), 'admin'::public.app_role))
    OR (select private.has_role((select auth.uid()), 'editor'::public.app_role))
  );
CREATE POLICY "Admins can insert leads"
  ON public.archive_leads FOR INSERT TO authenticated
  WITH CHECK ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE OR REPLACE FUNCTION public.archive_record_stats()
RETURNS TABLE (archive_id text, records bigint, cases bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  SELECT r.archive_id,
         count(*) AS records,
         count(DISTINCT (r.fond, r.opis, r.case_no)) FILTER (WHERE r.case_no <> '') AS cases
  FROM public.archive_records r
  GROUP BY r.archive_id
$$;
REVOKE EXECUTE ON FUNCTION public.archive_record_stats() FROM public;
GRANT EXECUTE ON FUNCTION public.archive_record_stats() TO anon, authenticated, service_role;