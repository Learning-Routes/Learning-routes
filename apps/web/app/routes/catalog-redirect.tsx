import { paths } from "@learning-routes/core/paths";
import { redirect } from "react-router";
import { pageContext } from "../context";
import { visitorLocale } from "../visitor-locale.server";
import type { Route } from "./+types/catalog-redirect";

// /explorar: the catalog in the visitor's language, as / is its landing.
export function loader({ request, context }: Route.LoaderArgs) {
  const { country } = context.get(pageContext);
  const locale = visitorLocale(request.headers.get("accept-language"), country);
  return redirect(paths.catalog(locale), {
    headers: { Vary: "Accept-Language", "Cache-Control": "private, no-store" },
  });
}
