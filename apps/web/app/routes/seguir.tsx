import { placeOf } from "../enrollment-at.server";
import type { Route } from "./+types/seguir";

// An old address, /mis-rutas/<enrollment>[?tema=n] (Platform STEP 25): it moved, for good, to the
// route's own address, its map or the topic it named.

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const wanted = Number(new URL(request.url).searchParams.get("tema"));
  await placeOf(
    params,
    context,
    request,
    Number.isInteger(wanted) && wanted > 0 ? wanted : undefined,
  );
  return null;
}
