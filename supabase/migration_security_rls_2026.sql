-- ============================================================
-- NamtanFilm Security & Integrity Migration (2026)
-- Fixes:
--   SEC-01: Protect users.email/last_login PII & prevent role/points self-escalation
--   AUTH-01: Support username-only registration (no real email stored)
--   BUG-02: Atomic community_likes counter trigger
-- ============================================================

-- ── 1. Helper functions (SECURITY DEFINER to avoid RLS recursion) ──
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_mod()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role IN ('admin', 'moderator')
  );
$$;

-- ── 2. Column-level protection on public.users (hide email & last_login from anon/authenticated) ──
-- Note: service_role retains full access for server-side Admin APIs.
REVOKE SELECT ON public.users FROM anon, authenticated;
GRANT SELECT (
  id,
  username,
  display_name,
  avatar_url,
  banner_url,
  role,
  points,
  level,
  badges,
  bio,
  fandom_since,
  created_at
) ON public.users TO anon, authenticated;

-- ── 3. Prevent privilege escalation on public.users UPDATE ──
CREATE OR REPLACE FUNCTION public.prevent_user_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow service_role (Admin APIs) and authenticated admins
  IF current_setting('role', true) = 'service_role' OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  -- Non-admins cannot mutate privileged fields
  NEW.role := OLD.role;
  NEW.points := OLD.points;
  NEW.level := OLD.level;
  NEW.badges := OLD.badges;
  NEW.email := OLD.email;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_user_privilege_escalation ON public.users;
CREATE TRIGGER trg_prevent_user_privilege_escalation
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_user_privilege_escalation();

-- ── 4. Update handle_new_user() to support username-based synthetic auth ──
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username TEXT;
  v_display_name TEXT;
  v_email TEXT;
BEGIN
  v_username := NULLIF(trim(NEW.raw_user_meta_data->>'username'), '');
  v_display_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'display_name'), ''),
    v_username,
    split_part(COALESCE(NEW.email, ''), '@', 1)
  );
  -- Do not store synthetic internal emails in public.users.email
  IF NEW.email IS NOT NULL AND NEW.email LIKE '%@users.namtanfilm.local' THEN
    v_email := NULL;
  ELSE
    v_email := NEW.email;
  END IF;

  INSERT INTO public.users (id, email, username, display_name)
  VALUES (NEW.id, v_email, v_username, v_display_name)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- ── 5. Atomic likes counter trigger for community_posts (BUG-02) ──
CREATE OR REPLACE FUNCTION public.sync_community_post_likes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.community_posts
    SET likes = GREATEST(0, COALESCE(likes, 0) + 1)
    WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.community_posts
    SET likes = GREATEST(0, COALESCE(likes, 0) - 1)
    WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_community_post_likes ON public.community_likes;
CREATE TRIGGER trg_sync_community_post_likes
  AFTER INSERT OR DELETE ON public.community_likes
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_community_post_likes();
