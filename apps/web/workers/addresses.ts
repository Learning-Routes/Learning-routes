import { isLocale } from "@learning-routes/core/locales";
import { PATH_WORDS, PLATFORM_ROUTES } from "@learning-routes/core/paths";

// Public addresses → the internal paths that render them (Platform STEP 25). A person reads
// /es/rutas/ingles-desde-cero/aprender/3; React Router renders /_aprender/es/english-unlimited/
// ingles-desde-cero/3. The cache key stays the public address. A route of Learning Routes' own
// is named without its space: core's PLATFORM_ROUTES says which space each such slug lives in.

export const INTERNAL_PREFIXES = ["/_aprender/", "/_creador/", "/_catalogo/"] as const;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const NUMBER = /^[1-9]\d{0,4}$/;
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
  const learn = PATH_WORDS[lang].learn;
  if (rest.length === 0) {
    return `/_catalogo/${lang}`;
  }
  if (!rest.every((part) => SLUG.test(part))) {
    return null;
  }
  const [first = "", ...after] = rest;
  const platformSpace = platformRoutes[first];
  // A route of Learning Routes' own: /rutas/<route>[/aprender[/n]].
  const [space, route, tail] = platformSpace
    ? [platformSpace, first, after]
    : [first, after[0], after.slice(1)];
  if (route === undefined) {
    return `/_creador/${space}`;
  }
  if (tail.length === 0) {
    return `/_creador/${space}/${route}`;
  }
  if (tail[0] !== learn || tail.length > 2 || (tail[1] !== undefined && !NUMBER.test(tail[1]))) {
    return null;
  }
  const map = `/_aprender/${lang}/${space}/${route}`;
  return tail.length === 1 ? map : `${map}/${tail[1]}`;
}
