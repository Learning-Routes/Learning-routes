import { isLocale } from "@learning-routes/core/locales";
import { paths, routeRef } from "@learning-routes/core/paths";

// The address a person reads, from the path a page was rendered from (Platform STEP 25). The
// Worker renders /es/rutas/julio/fracciones from /_creador/es/julio/fracciones; anything that
// sends the reader back to "this page", like the theme's plain post, needs the first.

const INTERNAL = /^\/_(catalogo|creador)\/([a-z]{2})(?:\/([^/]+))?(?:\/([^/]+))?\/?$/;

export function publicPathOf(pathname: string): string {
  const [, kind, lang, slug, route] = INTERNAL.exec(pathname) ?? [];
  if (!lang || !isLocale(lang)) {
    return pathname;
  }
  if (kind === "catalogo") {
    return slug === undefined ? paths.catalog(lang) : pathname;
  }
  if (slug === undefined) {
    return pathname;
  }
  return route === undefined ? paths.creator(lang, slug) : paths.route(lang, routeRef(slug, route));
}
