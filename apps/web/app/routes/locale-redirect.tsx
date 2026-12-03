import { visitorLocale } from "@learning-routes/core/visitor-locale";
import { redirect } from "react-router";
import { pageContext } from "../context";
import type { Route } from "./+types/locale-redirect";

// x-default: the landing in the visitor's language. Their browser's first, else their country's.
export function loader({ request, context }: Route.LoaderArgs) {
  const { country } = context.get(pageContext);
  return redirect(`/${visitorLocale(request.headers.get("accept-language"), country)}`, {
    headers: { Vary: "Accept-Language", "Cache-Control": "private, no-store" },
  });
}
