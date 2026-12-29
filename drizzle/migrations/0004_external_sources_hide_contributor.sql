REVOKE SELECT ON public.external_sources FROM anon, authenticated;
GRANT SELECT (id, provider, scope, feature_id, uezd_ru, uezd_en, url, title, description, place_query, requires_auth, created_at, updated_at, suggestion_id, record_nos)
  ON public.external_sources TO anon, authenticated;
COMMENT ON TABLE public.external_sources IS 'Public reference data: links to archive catalogue pages shown on every place card. Readable by everyone by design; created_by is not exposed to API roles.';