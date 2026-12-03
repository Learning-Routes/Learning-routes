import { visitorLocale } from "@learning-routes/core/visitor-locale";
import { redirect } from "react-router";
import { pageContext } from "../context";
import type { Route } from "./+types/catalog-redirect";

// /explorar: the catalog in the visitor's language, as / is its landing.
export function loader({ request, context }: Route.LoaderArgs) {
  const { country } = context.get(pageContext);
  const locale = visitorLocale(request.headers.get("accept-language"), country);
  return redirect(`/${locale}/explorar`, {
    headers: { Vary: "Accept-Language", "Cache-Control": "private, no-store" },
  });
}
