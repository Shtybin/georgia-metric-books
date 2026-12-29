ALTER TABLE public.archive_records ADD COLUMN search_i18n text NOT NULL DEFAULT '';
CREATE INDEX archive_records_search_i18n_idx ON public.archive_records USING gin (search_i18n public.gin_trgm_ops);

CREATE OR REPLACE FUNCTION public.archive_records_fill_search_i18n()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  SELECT coalesce(string_agg(concat_ws(' · ', nullif(t.en, ''), nullif(t.ka, ''), nullif(t.hy, '')), ' · '), '')
    INTO NEW.search_i18n
    FROM public.archive_text_i18n t
   WHERE (t.kind = 'church' AND t.ru = NEW.church_ru)
      OR (t.kind = 'settlement' AND t.ru = NEW.settlement_ru)
      OR (t.kind = 'area' AND t.ru = NEW.area_ru)
      OR (t.kind = 'collection' AND t.ru = NEW.collection);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.archive_records_fill_search_i18n() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER archive_records_search_i18n
  BEFORE INSERT OR UPDATE ON public.archive_records
  FOR EACH ROW EXECUTE FUNCTION public.archive_records_fill_search_i18n();

CREATE OR REPLACE FUNCTION public.archive_text_i18n_touch_records()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  -- Re-saving the rows lets their own trigger rebuild the search text.
  UPDATE public.archive_records r SET search_i18n = ''
   WHERE (NEW.kind = 'church' AND r.church_ru = NEW.ru)
      OR (NEW.kind = 'settlement' AND r.settlement_ru = NEW.ru)
      OR (NEW.kind = 'area' AND r.area_ru = NEW.ru)
      OR (NEW.kind = 'collection' AND r.collection = NEW.ru);
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.archive_text_i18n_touch_records() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER archive_text_i18n_touch_records
  AFTER INSERT OR UPDATE ON public.archive_text_i18n
  FOR EACH ROW EXECUTE FUNCTION public.archive_text_i18n_touch_records();