-- How a published route is sold, read live (Platform STEP 26): whether it is paid, and how many
-- modules it opens to everyone. A student cannot select routes, so the enrollment reading asks
-- through this function, which answers only for a published route of a live space. The grant
-- is 0054's.
create function app.route_sale(route_id uuid) returns table (pricing text, free_modules smallint)
  language sql stable security definer
  set search_path = pg_catalog, public
as $$
  select route.pricing, route.free_modules
    from public.routes as route
    join public.spaces as space on space.id = route.space_id and space.archived_at is null
   where route.id = route_sale.route_id
     and route.archived_at is null
     and route.latest_published_version is not null;
$$;
--> statement-breakpoint
revoke all on function app.route_sale(uuid) from public;
