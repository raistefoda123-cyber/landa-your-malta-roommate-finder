-- Add columns to track email reminder status
ALTER TABLE public.ads 
ADD COLUMN IF NOT EXISTS reminder_sent_3_days boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS reminder_sent_1_day boolean NOT NULL DEFAULT false;

-- Create function to check and send expiry reminders
-- This function returns ads that need reminders
CREATE OR REPLACE FUNCTION public.get_ads_needing_reminders()
RETURNS TABLE (
  ad_id uuid,
  ad_title text,
  user_email text,
  user_name text,
  expires_at timestamptz,
  days_until_expiry integer,
  reminder_type text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  -- Get ads needing 3-day reminder (between 3 and 4 days until expiry)
  SELECT 
    a.id as ad_id,
    a.title as ad_title,
    p.email as user_email,
    p.full_name as user_name,
    a.expires_at,
    EXTRACT(DAY FROM (a.expires_at - now()))::integer as days_until_expiry,
    '3_days'::text as reminder_type
  FROM public.ads a
  JOIN public.profiles p ON a.user_id = p.id
  WHERE a.status = 'active'
    AND a.reminder_sent_3_days = false
    AND a.expires_at > now()
    AND a.expires_at <= now() + interval '4 days'
    AND a.expires_at > now() + interval '3 days'
  
  UNION ALL
  
  -- Get ads needing 1-day reminder (between 1 and 2 days until expiry)
  SELECT 
    a.id as ad_id,
    a.title as ad_title,
    p.email as user_email,
    p.full_name as user_name,
    a.expires_at,
    EXTRACT(DAY FROM (a.expires_at - now()))::integer as days_until_expiry,
    '1_day'::text as reminder_type
  FROM public.ads a
  JOIN public.profiles p ON a.user_id = p.id
  WHERE a.status = 'active'
    AND a.reminder_sent_1_day = false
    AND a.expires_at > now()
    AND a.expires_at <= now() + interval '2 days'
    AND a.expires_at > now() + interval '1 day'
$$;

-- Function to mark reminder as sent (called after email is sent)
CREATE OR REPLACE FUNCTION public.mark_reminder_sent(_ad_id uuid, _reminder_type text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _reminder_type = '3_days' THEN
    UPDATE public.ads SET reminder_sent_3_days = true WHERE id = _ad_id;
  ELSIF _reminder_type = '1_day' THEN
    UPDATE public.ads SET reminder_sent_1_day = true WHERE id = _ad_id;
  END IF;
END;
$$;

-- Reset reminder flags when ad is refreshed (update the existing refresh_ad function)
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
    status = 'active',
    reminder_sent_3_days = false,
    reminder_sent_1_day = false
  WHERE id = _ad_id 
    AND user_id = auth.uid()
    AND NOT is_user_suspended(auth.uid());
    
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ad not found or unauthorized';
  END IF;
END;
$$;