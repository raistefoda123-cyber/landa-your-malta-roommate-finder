-- Ads: safe owner delete RPC with suspension guard
CREATE OR REPLACE FUNCTION public.delete_ad(_ad_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.ads
  WHERE id = _ad_id
    AND (
      (user_id = auth.uid() AND NOT public.is_user_suspended(auth.uid()))
      OR public.has_role(auth.uid(), 'admin')
    );

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ad not found or unauthorized';
  END IF;
END;
$$;
