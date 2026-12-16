-- Who reads what was paid for (Platform STEP 26): each person only their own grants. Nobody writes
-- them through lr_app's grants: app.record_polar_event does, from a webhook the Worker verified.
-- The grants are 0050's.
alter table access_grants enable row level security;
--> statement-breakpoint
alter table access_grants force row level security;
--> statement-breakpoint
create policy access_grants_select on access_grants for select to lr_app
  using (user_id = (select app.user_id()));
--> statement-breakpoint
alter table polar_events enable row level security;
--> statement-breakpoint
alter table polar_events force row level security;
--> statement-breakpoint
-- One verified event, once: false when it was seen before. A grant is found by Polar's reference,
-- so an update names the same row a purchase made. The user must exist; a route grant's route must
-- be published in its space.
create function app.record_polar_event(
  event_id text,
  event_type text,
  buyer uuid,
  grant_kind text,
  grant_space uuid,
  grant_route uuid,
  grant_status text,
  ref text,
  until timestamptz
) returns boolean
  language plpgsql volatile security definer
  set search_path = pg_catalog, public
as $$
begin
  insert into public.polar_events (id, type) values (event_id, event_type)
    on conflict (id) do nothing;
  if not found then
    return false;
  end if;
  if grant_kind is null then
    return true;
  end if;
  if not exists (select 1 from public."user" where id = buyer) then
    raise exception 'unknown buyer' using errcode = 'P0002';
  end if;
  if grant_kind = 'route' and not exists (
    select 1 from public.routes as route
     where route.id = grant_route and route.space_id = grant_space
       and route.latest_published_version is not null
  ) then
    raise exception 'unknown route' using errcode = 'P0002';
  end if;
  insert into public.access_grants as given
      (user_id, kind, space_id, route_id, status, polar_ref, ends_at)
    values (buyer, grant_kind, grant_space, grant_route, grant_status,
            ref, until)
    on conflict (polar_ref) do update
      set status = excluded.status, ends_at = excluded.ends_at, updated_at = now()
      where given.user_id = excluded.user_id;
  return true;
end;
$$;
--> statement-breakpoint
revoke all on function app.record_polar_event(text, text, uuid, text, uuid, uuid, text, text, timestamptz) from public;
