import { redirect } from "react-router";
import type { Route } from "./+types/mis-rutas";

// "Mis rutas" is part of Inicio now: its old address, and what an old link carries along
// (?nueva= after enrolling), go there.

const toInicio = (request: Request) => redirect(`/inicio${new URL(request.url).search}`);

export function loader({ request }: Route.LoaderArgs) {
  return toInicio(request);
}

export function action({ request }: Route.ActionArgs) {
  return toInicio(request);
}
