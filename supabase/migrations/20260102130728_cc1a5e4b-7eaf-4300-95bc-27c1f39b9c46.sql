-- Create a function to refresh an ad (reset expiry) - only owner can call
CREATE OR REPLACE FUNCTION public.refresh_ad(_ad_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.ads
  SET 
    expires_at = now() + interval '15 days',
    refreshed_at = now(),
    status = 'active'
  WHERE id = _ad_id 
    AND user_id = auth.uid()
    AND NOT is_user_suspended(auth.uid());
    
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ad not found or unauthorized';
  END IF;
END;
$$;

-- Create a function to archive user's own ad
CREATE OR REPLACE FUNCTION public.archive_ad(_ad_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.ads
  SET status = 'archived'
  WHERE id = _ad_id 
    AND user_id = auth.uid();
    
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ad not found or unauthorized';
  END IF;
END;
$$;

-- Enable pg_cron and pg_net for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Grant usage to postgres user
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;