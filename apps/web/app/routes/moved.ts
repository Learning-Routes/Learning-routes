import { isLocale } from "@learning-routes/core/locales";
import { paths } from "@learning-routes/core/paths";
import { data, redirect } from "react-router";
import type { Route } from "./+types/moved";

// Addresses that moved, kept so that an old link or bookmark still lands.
const MOVED: Record<string, string> = {
  "/studio": "/creador",
  "/quiero-ensenar": "/ser-creador",
  "/ensenar/conecta": "/creador/conecta",
  "/ensenar/conexiones": "/creador/conexiones",
};

export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  // The catalog moved under each language's word for routes (Platform STEP 25).
  const [, lang, word] = url.pathname.split("/");
  if (word === "explorar") {
    if (!lang || !isLocale(lang)) {
      throw data(null, { status: 404 });
    }
    return redirect(`${paths.catalog(lang)}${url.search}`, 301);
  }
  return redirect(`${MOVED[url.pathname] ?? "/"}${url.search}`, 301);
}
