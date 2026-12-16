import { isLocale } from "@learning-routes/core/locales";
import { PATH_WORDS, PLATFORM_ROUTES } from "@learning-routes/core/paths";

// Public addresses → the internal paths that render them (Platform STEP 25). A person reads
// /es/rutas/julio/fracciones; React Router renders /_creador/es/julio/fracciones. The cache key stays
// the public address. A route of Learning Routes' own is named without its space: core's
// PLATFORM_ROUTES says which space each such slug lives in. Only pages that never hydrate are
// rewritten: a route's map and topics run in the browser too, so app/routes.ts declares them at
// their public address and they pass through untouched.

export const INTERNAL_PREFIXES = ["/_creador/", "/_catalogo/"] as const;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TRAILING_SLASHES = /\/+$/;

/** The internal path for a public address, or null when the address is not one of these. */
export function internalPathOf(
  pathname: string,
  platformRoutes: Readonly<Record<string, string>> = PLATFORM_ROUTES,
): string | null {
  const [lang, word, ...rest] = pathname.replace(TRAILING_SLASHES, "").split("/").slice(1);
  if (!lang || !isLocale(lang) || word !== PATH_WORDS[lang].routes) {
    return null;
  }
  if (rest.length === 0) {
    return `/_catalogo/${lang}`;
  }
  if (!rest.every((part) => SLUG.test(part))) {
    return null;
  }
  const [first = "", ...after] = rest;
  const platformSpace = platformRoutes[first];
  // A route of Learning Routes' own: /rutas/<route>.
  const [space, route, tail] = platformSpace
    ? [platformSpace, first, after]
    : [first, after[0], after.slice(1)];
  if (route === undefined) {
    return `/_creador/${lang}/${space}`;
  }
  if (tail.length === 0) {
    return `/_creador/${lang}/${space}/${route}`;
  }
  // The map and topics (…/aprender[/n]) and anything else: not rewritten.
  return null;
}

/**
 * A route of the platform's own spelled with its space, /es/rutas/english-unlimited/ingles-desde-cero
 * [/aprender[/n]]: where it moves, without the space; null for any other address.
 */
export function withoutPlatformSpace(
  pathname: string,
  platformRoutes: Readonly<Record<string, string>> = PLATFORM_ROUTES,
): string | null {
  const [lang, word, space, route, ...rest] = pathname.split("/").slice(1);
  if (!lang || !isLocale(lang) || word !== PATH_WORDS[lang].routes || !space || !route) {
    return null;
  }
  return platformRoutes[route] === space ? ["", lang, word, route, ...rest].join("/") : null;
}
