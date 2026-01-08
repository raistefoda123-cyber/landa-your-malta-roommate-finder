set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.can_upload_ad_image(_ad_id uuid)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.ads
    WHERE id = _ad_id
      AND user_id = auth.uid()
  );
$function$
;


  create policy "Admins can create ads"
  on "public"."ads"
  as permissive
  for insert
  to public
with check (public.has_role(auth.uid(), 'admin'::public.app_role));



