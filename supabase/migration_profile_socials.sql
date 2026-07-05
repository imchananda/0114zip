-- ============================================================
-- NamtanFilm Redesign 2026 — Add Social Media Columns to artist_profiles
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- ============================================================

-- Add tiktok column to public.artist_profiles table (if not already present)
ALTER TABLE public.artist_profiles ADD COLUMN IF NOT EXISTS tiktok TEXT;

-- Add weibo column to public.artist_profiles table (if not already present)
ALTER TABLE public.artist_profiles ADD COLUMN IF NOT EXISTS weibo TEXT;

-- Add facebook column to public.artist_profiles table (if not already present)
ALTER TABLE public.artist_profiles ADD COLUMN IF NOT EXISTS facebook TEXT;

-- Add comment explaining columns
COMMENT ON COLUMN public.artist_profiles.tiktok IS 'TikTok Username';
COMMENT ON COLUMN public.artist_profiles.weibo IS 'Weibo Profile Link or Username';
COMMENT ON COLUMN public.artist_profiles.facebook IS 'Facebook Profile Link or Username';
