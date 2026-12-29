-- 1. Server-stamped created_at on public suggestion queues
CREATE OR REPLACE FUNCTION public.suggestion_stamp_created_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    NEW.created_at := now();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.suggestion_stamp_created_at() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS coord_suggestions_stamp_created_at ON public.coord_suggestions;
CREATE TRIGGER coord_suggestions_stamp_created_at
  BEFORE INSERT ON public.coord_suggestions
  FOR EACH ROW EXECUTE FUNCTION public.suggestion_stamp_created_at();

DROP TRIGGER IF EXISTS missing_years_suggestions_stamp_created_at ON public.missing_years_suggestions;
CREATE TRIGGER missing_years_suggestions_stamp_created_at
  BEFORE INSERT ON public.missing_years_suggestions
  FOR EACH ROW EXECUTE FUNCTION public.suggestion_stamp_created_at();

-- 2. Audit runs are written only by server code (service role)
DROP POLICY IF EXISTS "Editors can update audit runs" ON public.ai_audit_runs;

-- 3. Location candidates are a staff-only review queue
DROP POLICY IF EXISTS "Published archive data is public" ON public.archive_candidates;
REVOKE SELECT ON public.archive_candidates FROM anon;

-- 4. Hide staff-only columns of archive places
REVOKE SELECT ON public.archive_places FROM anon, authenticated;
GRANT SELECT (
  id, archive_id, place_id, settlement_ru, settlement_en, uezd_ru, region_ru, years, missing_years,
  start_year, end_year, coverage, archive_refs, record_ids, year_status, undated_rows, aliases,
  country_code, modern_hint, lat, lon, geo_status, geoname_id, geo_name, geo_url, geo_name_ka,
  geo_name_hy, church_ru, review_ids, source_urls, source, verified_lat, verified_lon,
  coord_verified, coord_reviewed_at, manual_fields, created_at, updated_at
) ON public.archive_places TO anon, authenticated;

-- 5. Hide review state of archive issues
REVOKE SELECT ON public.archive_issues FROM anon, authenticated;
GRANT SELECT (id, archive_id, record_key, place_key, field, value, comment, source_url)
  ON public.archive_issues TO anon, authenticated;

-- 6. An invitation is valid only while its issuer is still an admin
CREATE OR REPLACE FUNCTION public.accept_invitation(_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid;
  _email text;
  _inv record;
  _hash text;
BEGIN
  _uid := auth.uid();
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT email INTO _email FROM auth.users WHERE id = _uid;
  IF _email IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  _hash := encode(digest(_token, 'sha256'), 'hex');

  SELECT * INTO _inv FROM public.user_invitations
   WHERE token_hash = _hash
     AND accepted_at IS NULL
     AND expires_at > now()
     AND lower(email) = lower(_email)
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation invalid, expired, or email mismatch';
  END IF;

  IF _inv.invited_by IS NULL OR NOT private.has_role(_inv.invited_by, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Invitation is no longer valid: its issuer is not an administrator';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_uid, _inv.role)
  ON CONFLICT (user_id, role) DO NOTHING;

  UPDATE public.user_invitations
     SET accepted_at = now(), accepted_by = _uid
   WHERE id = _inv.id;

  RETURN jsonb_build_object('ok', true, 'role', _inv.role);
END;
$function$;