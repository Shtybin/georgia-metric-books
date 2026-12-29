CREATE OR REPLACE FUNCTION public.archive_records_fill_search_i18n()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE tr text;
BEGIN
  SELECT coalesce(string_agg(concat_ws(' · ', nullif(t.en, ''), nullif(t.ka, ''), nullif(t.hy, '')), ' · '), '')
    INTO tr
    FROM public.archive_text_i18n t
   WHERE (t.kind = 'church' AND t.ru = NEW.church_ru)
      OR (t.kind = 'settlement' AND t.ru = NEW.settlement_ru)
      OR (t.kind = 'area' AND t.ru = NEW.area_ru)
      OR (t.kind = 'collection' AND t.ru = NEW.collection)
      OR (t.kind = 'note' AND t.ru = NEW.notes);
  -- The Russian note is kept here too: the main search text does not hold it.
  NEW.search_i18n := concat_ws(' · ', nullif(replace(lower(coalesce(NEW.notes, '')), 'ё', 'е'), ''), nullif(tr, ''));
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.archive_text_i18n_touch_records()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  UPDATE public.archive_records r SET search_i18n = ''
   WHERE (NEW.kind = 'church' AND r.church_ru = NEW.ru)
      OR (NEW.kind = 'settlement' AND r.settlement_ru = NEW.ru)
      OR (NEW.kind = 'area' AND r.area_ru = NEW.ru)
      OR (NEW.kind = 'collection' AND r.collection = NEW.ru)
      OR (NEW.kind = 'note' AND r.notes = NEW.ru);
  RETURN NULL;
END $$;