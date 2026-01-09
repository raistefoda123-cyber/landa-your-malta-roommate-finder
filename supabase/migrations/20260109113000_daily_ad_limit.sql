-- Limit ad creation to 3 per user in a 24 hour window.

create or replace function public.enforce_daily_ad_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if auth.uid() is null then
    raise exception 'Unauthorized';
  end if;

  if new.user_id is null then
    new.user_id := auth.uid();
  end if;

  if new.user_id <> auth.uid() then
    raise exception 'Unauthorized';
  end if;

  select count(*) into recent_count
  from public.ads
  where user_id = auth.uid()
    and created_at >= now() - interval '24 hours';

  if recent_count >= 3 then
    raise exception 'Daily ad limit reached. Please try again tomorrow.';
  end if;

  return new;
end;
$$;

drop trigger if exists ads_daily_limit on public.ads;
create trigger ads_daily_limit
before insert on public.ads
for each row
execute function public.enforce_daily_ad_limit();
