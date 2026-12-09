-- Run this SQL in your Supabase SQL Editor to add VLC streaming, downloads, and stats tracking

ALTER TABLE public.movies
ADD COLUMN IF NOT EXISTS stream_url text,
ADD COLUMN IF NOT EXISTS download_720p text,
ADD COLUMN IF NOT EXISTS download_1080p text,
ADD COLUMN IF NOT EXISTS file_size text,
ADD COLUMN IF NOT EXISTS views_count bigint DEFAULT 0,
ADD COLUMN IF NOT EXISTS downloads_count bigint DEFAULT 0;

-- Safe RPC function to increment view and download counters
CREATE OR REPLACE FUNCTION increment_movie_stat(movie_id uuid, stat_type text)
RETURNS void AS $$
BEGIN
  IF stat_type = 'view' THEN
    UPDATE public.movies SET views_count = COALESCE(views_count, 0) + 1 WHERE id = movie_id;
  ELSIF stat_type = 'download' THEN
    UPDATE public.movies SET downloads_count = COALESCE(downloads_count, 0) + 1 WHERE id = movie_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
