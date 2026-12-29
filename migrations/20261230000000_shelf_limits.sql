-- A ceiling on what strangers can pile up: 100 pictures waiting for approval, 50 000 guesses in all.
-- The function reads past row level security only to count; as a trigger function it cannot be called from outside.
create function public.shelf_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'pictures' then
    if (select count(*) from public.pictures where not approved) >= 100 then
      raise exception 'The shelf is full until the waiting pictures have been looked at.' using errcode = 'check_violation';
    end if;
  elsif (select count(*) from public.guesses) >= 50000 then
    raise exception 'The shelf cannot take more guesses.' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke all on function public.shelf_limit() from public, anon, authenticated;

create trigger pictures_limit before insert on public.pictures for each row execute function public.shelf_limit();
create trigger guesses_limit before insert on public.guesses for each row execute function public.shelf_limit();
