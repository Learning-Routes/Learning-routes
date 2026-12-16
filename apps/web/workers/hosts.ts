import { negotiateLocale } from "@learning-routes/core/locales";
import { PATH_WORDS, PLATFORM_ROUTES, paths } from "@learning-routes/core/paths";
import { isReservedSlug } from "@learning-routes/core/reserved-slugs";
import { INTERNAL_PREFIXES, internalPathOf } from "./addresses";

// A creator's pages live on [slug].CREATOR_DOMAIN (Platform STEP 4 §0, §5). One Worker
// serves every host, and React Router routes by path, so a creator's host renders from
// an internal path nobody can ask for directly. The cache key stays the public URL.

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const INTERNAL_PREFIX = "/_creador";
const SHARED_PREFIX = "/_brand/";

interface Hosts {
  appOrigin: string;
  creatorDomain: string;
}

export function creatorSlugOf(host: string, { appOrigin, creatorDomain }: Hosts): string | null {
  const lower = host.toLowerCase();
  const suffix = `.${creatorDomain.toLowerCase()}`;
  if (lower === new URL(appOrigin).host || !lower.endsWith(suffix)) {
    return null;
  }
  const slug = lower.slice(0, -suffix.length);
  return SLUG.test(slug) && !isReservedSlug(slug) ? slug : null;
}

/** Pages with a session, which exist only on the app's host. */
const APP_ONLY =
  /^\/(api|empezar|mis-rutas|quiero-ensenar|ser-creador|creador|invitacion|salir|admin|conectar|ensenar|mcp)(\/|$)/;

/** Whether this path needs the app's host, and this is not it. */
export function isAppPathElsewhere(url: URL, { appOrigin }: Pick<Hosts, "appOrigin">): boolean {
  return url.host !== new URL(appOrigin).host && APP_ONLY.test(url.pathname);
}

/** The apex's address for a request to www, or null for any other host. */
export function apexOf(url: URL, { creatorDomain }: Pick<Hosts, "creatorDomain">): string | null {
  if (url.host.toLowerCase() !== `www.${creatorDomain.toLowerCase()}`) {
    return null;
  }
  const apex = new URL(url);
  apex.host = creatorDomain;
  return apex.toString();
}

const API_PATH = /^\/api(\/|$)/;
/** Polar's payment events (Platform STEP 26): the API Worker answers them, on the app's host. */
const WEBHOOK_PATH = /^\/webhooks\/polar$/;

export const isApiPath = (url: URL) =>
  API_PATH.test(url.pathname) || WEBHOOK_PATH.test(url.pathname);

/** What the MCP Worker answers (Platform STEP 5): the server, and the OAuth provider it holds. */
const MCP_PATH =
  /^\/(mcp(\/|$)|\.well-known\/(oauth-|openid-configuration)|api\/auth\/(oauth2\/|jwks$))/;

export function isMcpPath(url: URL, { appOrigin }: Pick<Hosts, "appOrigin">): boolean {
  return url.host === new URL(appOrigin).host && MCP_PATH.test(url.pathname);
}

/** The request to render from, or null when the path is one nobody may ask for. */
export function internalRequest(request: Request, hosts: Hosts): Request | null {
  const url = new URL(request.url);
  if (INTERNAL_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    return null;
  }
  const internal = internalPathOf(url.pathname);
  if (internal === null) {
    return request;
  }
  url.pathname = internal;
  return new Request(url, request);
}

/**
 * Where a creator's old host moved (Platform STEP 25): everything lives on the app's host now,
 * under the visitor's language. Null for any other host, and for the creator's colour, which
 * pages already open still link to.
 */
export function movedFromCreatorHost(request: Request, hosts: Hosts): string | null {
  const url = new URL(request.url);
  const slug = creatorSlugOf(url.host, hosts);
  if (slug === null || url.pathname.startsWith(SHARED_PREFIX)) {
    return null;
  }
  const lang = negotiateLocale(request.headers.get("accept-language"), "es");
  const [first, ...after] = url.pathname.split("/").filter((part) => part !== "");
  // A route the platform provides is named without its space.
  if (first !== undefined && PLATFORM_ROUTES[first] === slug) {
    const rest = after.length > 0 ? `/${after.join("/")}` : "";
    return `${hosts.appOrigin}${paths.route(lang, { creator: null, route: first })}${rest}`;
  }
  const rest = url.pathname === "/" ? "" : url.pathname;
  return `${hosts.appOrigin}/${lang}/${PATH_WORDS[lang].routes}/${slug}${rest}`;
}
