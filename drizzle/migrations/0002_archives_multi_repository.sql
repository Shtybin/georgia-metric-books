CREATE TYPE public.archive_publication_status AS ENUM ('draft','under_review','published','archived');
CREATE TYPE public.archive_link_status AS ENUM ('unmatched','suggested','verified','rejected');

CREATE TABLE public.archives (
  id text PRIMARY KEY,
  name_ru text NOT NULL,
  name_en text NOT NULL,
  name_ka text NOT NULL,
  name_hy text,
  short_ru text NOT NULL,
  short_en text NOT NULL,
  publication_status public.archive_publication_status NOT NULL DEFAULT 'draft',
  source_info jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.archive_places (
  id text PRIMARY KEY,
  archive_id text NOT NULL REFERENCES public.archives(id),
  place_id text NOT NULL,
  settlement_ru text NOT NULL DEFAULT '',
  settlement_en text NOT NULL DEFAULT '',
  uezd_ru text NOT NULL DEFAULT '',
  region_ru text NOT NULL DEFAULT '',
  years text NOT NULL DEFAULT '',
  missing_years text NOT NULL DEFAULT '',
  start_year integer,
  end_year integer,
  coverage integer,
  archive_refs text NOT NULL DEFAULT '',
  record_ids text NOT NULL DEFAULT '',
  year_status text NOT NULL DEFAULT 'unknown',
  undated_rows integer,
  aliases text NOT NULL DEFAULT '',
  country_code text NOT NULL DEFAULT '',
  modern_hint text NOT NULL DEFAULT '',
  lat double precision,
  lon double precision,
  geo_status text NOT NULL DEFAULT 'no_match',
  geoname_id text NOT NULL DEFAULT '',
  geo_name text NOT NULL DEFAULT '',
  geo_url text NOT NULL DEFAULT '',
  geo_name_ka text NOT NULL DEFAULT '',
  geo_name_hy text NOT NULL DEFAULT '',
  church_ru text NOT NULL DEFAULT '',
  review_ids text NOT NULL DEFAULT '',
  source_urls text NOT NULL DEFAULT '',
  source jsonb NOT NULL DEFAULT '{}'::jsonb,
  verified_lat double precision,
  verified_lon double precision,
  coord_verified boolean NOT NULL DEFAULT false,
  coord_reviewed_by uuid,
  coord_reviewed_at timestamptz,
  manual_fields text[] NOT NULL DEFAULT '{}',
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (archive_id, place_id)
);
CREATE INDEX archive_places_archive_idx ON public.archive_places (archive_id);

CREATE TABLE public.archive_registers (
  id text PRIMARY KEY,
  archive_id text NOT NULL REFERENCES public.archives(id),
  place_key text NOT NULL REFERENCES public.archive_places(id) ON DELETE CASCADE,
  record_id text NOT NULL,
  years_raw text NOT NULL DEFAULT '',
  archive_ref text NOT NULL DEFAULT '',
  fond text NOT NULL DEFAULT '',
  opis text NOT NULL DEFAULT '',
  cases_raw text NOT NULL DEFAULT '',
  years text NOT NULL DEFAULT '',
  start_year integer,
  end_year integer,
  year_status text NOT NULL DEFAULT '',
  film_candidates text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  source_url text NOT NULL DEFAULT '',
  source_row integer
);
CREATE INDEX archive_registers_place_idx ON public.archive_registers (place_key);
CREATE INDEX archive_registers_archive_idx ON public.archive_registers (archive_id);

CREATE TABLE public.archive_cases (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  archive_id text NOT NULL REFERENCES public.archives(id),
  place_key text NOT NULL REFERENCES public.archive_places(id) ON DELETE CASCADE,
  record_key text NOT NULL,
  fond text NOT NULL DEFAULT '',
  opis text NOT NULL DEFAULT '',
  case_no text NOT NULL DEFAULT '',
  case_id text NOT NULL DEFAULT '',
  film_candidates text NOT NULL DEFAULT '',
  UNIQUE (record_key, case_id)
);
CREATE INDEX archive_cases_case_idx ON public.archive_cases (archive_id, case_id);
CREATE INDEX archive_cases_fond_idx ON public.archive_cases (archive_id, fond, opis);
CREATE INDEX archive_cases_place_idx ON public.archive_cases (place_key);

CREATE TABLE public.archive_aliases (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  archive_id text NOT NULL REFERENCES public.archives(id),
  alias text NOT NULL,
  alias_latin text NOT NULL DEFAULT '',
  uezd_ru text NOT NULL DEFAULT '',
  target_ru text NOT NULL DEFAULT '',
  place_key text REFERENCES public.archive_places(id) ON DELETE SET NULL,
  candidates text NOT NULL DEFAULT '',
  source_url text NOT NULL DEFAULT ''
);
CREATE INDEX archive_aliases_place_idx ON public.archive_aliases (place_key);
CREATE INDEX archive_aliases_archive_idx ON public.archive_aliases (archive_id);

CREATE TABLE public.archive_issues (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  archive_id text NOT NULL REFERENCES public.archives(id),
  record_key text,
  place_key text REFERENCES public.archive_places(id) ON DELETE CASCADE,
  field text NOT NULL DEFAULT '',
  value text NOT NULL DEFAULT '',
  comment text NOT NULL DEFAULT '',
  source_url text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open',
  reviewed_by uuid,
  reviewed_at timestamptz
);
CREATE INDEX archive_issues_place_idx ON public.archive_issues (place_key);
CREATE INDEX archive_issues_archive_idx ON public.archive_issues (archive_id);

CREATE TABLE public.archive_candidates (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  archive_id text NOT NULL REFERENCES public.archives(id),
  place_key text NOT NULL REFERENCES public.archive_places(id) ON DELETE CASCADE,
  geoname_id text NOT NULL DEFAULT '',
  name text NOT NULL DEFAULT '',
  admin1 text NOT NULL DEFAULT '',
  lat double precision,
  lon double precision,
  class_code text NOT NULL DEFAULT '',
  selected boolean NOT NULL DEFAULT false,
  source_url text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  reviewed_by uuid,
  reviewed_at timestamptz
);
CREATE INDEX archive_candidates_place_idx ON public.archive_candidates (place_key);
CREATE INDEX archive_candidates_archive_idx ON public.archive_candidates (archive_id);

CREATE TABLE public.archive_inventories (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  archive_id text NOT NULL REFERENCES public.archives(id),
  fond text NOT NULL DEFAULT '',
  opis text NOT NULL DEFAULT '',
  holding text NOT NULL DEFAULT '',
  inventory_dates text NOT NULL DEFAULT '',
  inventory_size integer,
  contents text NOT NULL DEFAULT '',
  source_url text NOT NULL DEFAULT '',
  rows_found integer
);
CREATE INDEX archive_inventories_archive_idx ON public.archive_inventories (archive_id);

CREATE TABLE public.archive_place_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_key text NOT NULL REFERENCES public.archive_places(id) ON DELETE CASCADE,
  other_archive_id text NOT NULL REFERENCES public.archives(id),
  other_feature_id integer NOT NULL,
  other_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  score numeric,
  distance_km numeric,
  status public.archive_link_status NOT NULL DEFAULT 'suggested',
  note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (place_key, other_archive_id, other_feature_id)
);
CREATE INDEX archive_place_links_status_idx ON public.archive_place_links (status);

CREATE TABLE public.archive_import_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  archive_id text NOT NULL REFERENCES public.archives(id),
  file_name text NOT NULL DEFAULT '',
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX archive_import_runs_archive_idx ON public.archive_import_runs (archive_id);

GRANT SELECT ON public.archives, public.archive_places, public.archive_registers, public.archive_cases, public.archive_aliases, public.archive_issues, public.archive_candidates, public.archive_inventories, public.archive_place_links TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.archives, public.archive_places, public.archive_registers, public.archive_cases, public.archive_aliases, public.archive_issues, public.archive_candidates, public.archive_inventories, public.archive_place_links, public.archive_import_runs TO authenticated;
GRANT ALL ON public.archives, public.archive_places, public.archive_registers, public.archive_cases, public.archive_aliases, public.archive_issues, public.archive_candidates, public.archive_inventories, public.archive_place_links, public.archive_import_runs TO service_role;

ALTER TABLE public.archives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_registers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_aliases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_inventories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_place_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.archive_import_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read archive list" ON public.archives FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can insert archives" ON public.archives FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update archives" ON public.archives FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['archive_places','archive_registers','archive_cases','archive_aliases','archive_issues','archive_candidates','archive_inventories'] LOOP
    EXECUTE format('CREATE POLICY "Published archive data is public" ON public.%I FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.archives a WHERE a.id = archive_id AND a.publication_status = ''published''))', t);
    EXECUTE format('CREATE POLICY "Admins can read all archive data" ON public.%I FOR SELECT TO authenticated USING (private.has_role(auth.uid(), ''admin''::app_role))', t);
    EXECUTE format('CREATE POLICY "Editors can read all archive data" ON public.%I FOR SELECT TO authenticated USING (private.has_role(auth.uid(), ''editor''::app_role))', t);
    EXECUTE format('CREATE POLICY "Admins can insert archive data" ON public.%I FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), ''admin''::app_role))', t);
    EXECUTE format('CREATE POLICY "Admins can update archive data" ON public.%I FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), ''admin''::app_role)) WITH CHECK (private.has_role(auth.uid(), ''admin''::app_role))', t);
    EXECUTE format('CREATE POLICY "Admins can delete archive data" ON public.%I FOR DELETE TO authenticated USING (private.has_role(auth.uid(), ''admin''::app_role))', t);
  END LOOP;
END $$;

CREATE POLICY "Verified links of published archives are public" ON public.archive_place_links FOR SELECT TO anon, authenticated
  USING (status = 'verified' AND EXISTS (SELECT 1 FROM public.archive_places p JOIN public.archives a ON a.id = p.archive_id WHERE p.id = place_key AND a.publication_status = 'published'));
CREATE POLICY "Admins can read all links" ON public.archive_place_links FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Editors can read all links" ON public.archive_place_links FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'editor'::app_role));
CREATE POLICY "Admins can insert links" ON public.archive_place_links FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update links" ON public.archive_place_links FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete links" ON public.archive_place_links FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can read import runs" ON public.archive_import_runs FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can insert import runs" ON public.archive_import_runs FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER archives_set_updated_at BEFORE UPDATE ON public.archives FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER archive_places_set_updated_at BEFORE UPDATE ON public.archive_places FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.archives (id, name_ru, name_en, name_ka, name_hy, short_ru, short_en, publication_status, sort_order, source_info) VALUES
 ('NAG', 'Национальный архив Грузии', 'National Archives of Georgia', 'საქართველოს ეროვნული არქივი', 'Վրաստանի ազգային արխիվ', 'НАГ', 'NAG', 'published', 1, '{}'::jsonb),
 ('NAA', 'Национальный архив Армении', 'National Archives of Armenia', 'სომხეთის ეროვნული არქივი', 'Հայաստանի ազգային արխիվ', 'НАА', 'NAA', 'draft', 2,
  '{"sources":[{"title":"Locality List for Armenian Parish Registers — Sonja Mirzoyan, Kahlile Mehr","url":"https://feefhs.org/resource/armenian-locality-lists"},{"title":"Archival reference and microfilm correspondence","url":"https://feefhs.org/resource/armenian-historical-archive"},{"title":"Additional archival inventories","url":"https://inv.velikie.org/archive/naa-armenia/"},{"title":"GeoNames (CC BY 4.0)","url":"https://www.geonames.org/"}]}'::jsonb);