// Every address a person sees, built in one place (docs/steps/STEP_25_ADDRESSES.md).
// Each page lives under its language, with the words of that language:
//   /es/rutas/ingles-desde-cero                a route of the platform's own
//   /es/rutas/julio/fracciones                 a creator's route
//   /es/rutas/julio                            a creator's page
//   /es/rutas/ingles-desde-cero/aprender       the route's map, for whoever is enrolled
//   /es/rutas/ingles-desde-cero/aprender/3     its third topic
// No address carries an internal id: a learner's place in a route is found from who they are and
// which route they ask for, so nothing is reached by changing a number. No zod, so the Worker and
// the browser can load it.

import type { LocaleCode } from "./locales";

export interface Words {
  routes: string;
  learn: string;
  myRoutes: string;
  signIn: string;
  teach: string;
  profile: string;
  community: string;
  notices: string;
}

export const PATH_WORDS: Record<LocaleCode, Words> = {
  es: {
    routes: "rutas",
    learn: "aprender",
    myRoutes: "mis-rutas",
    signIn: "entrar",
    teach: "ensenar",
    profile: "perfil",
    community: "comunidad",
    notices: "avisos",
  },
  en: {
    routes: "routes",
    learn: "learn",
    myRoutes: "my-routes",
    signIn: "sign-in",
    teach: "teach",
    profile: "profile",
    community: "community",
    notices: "notices",
  },
  pt: {
    routes: "rotas",
    learn: "aprender",
    myRoutes: "minhas-rotas",
    signIn: "entrar",
    teach: "ensinar",
    profile: "perfil",
    community: "comunidade",
    notices: "avisos",
  },
  fr: {
    routes: "parcours",
    learn: "apprendre",
    myRoutes: "mes-parcours",
    signIn: "connexion",
    teach: "enseigner",
    profile: "profil",
    community: "communaute",
    notices: "avis",
  },
  it: {
    routes: "percorsi",
    learn: "impara",
    myRoutes: "i-miei-percorsi",
    signIn: "accedi",
    teach: "insegna",
    profile: "profilo",
    community: "comunita",
    notices: "avvisi",
  },
};

/**
 * Routes the platform itself provides, named without their space: route slug → space slug.
 * A creator's space may not take one of these slugs (STEP 25 rule 1).
 */
export const PLATFORM_ROUTES: Readonly<Record<string, string>> = {
  "ingles-desde-cero": "english-unlimited",
};

/** The reference an address uses for a route of a space. */
export function routeRef(spaceSlug: string, routeSlug: string): RouteRef {
  return {
    creator: PLATFORM_ROUTES[routeSlug] === spaceSlug ? null : spaceSlug,
    route: routeSlug,
  };
}

/** A route as its address names it: the creator's slug is left out for the platform's own. */
export interface RouteRef {
  /** The creator's space; null for a route the platform itself provides. */
  creator: string | null;
  route: string;
}

const join = (...parts: (string | number)[]) => `/${parts.join("/")}`;

function routeBase(lang: LocaleCode, ref: RouteRef): string {
  const words = PATH_WORDS[lang];
  return ref.creator === null
    ? join(lang, words.routes, ref.route)
    : join(lang, words.routes, ref.creator, ref.route);
}

export const paths = {
  home: (lang: LocaleCode) => join(lang),
  catalog: (lang: LocaleCode) => join(lang, PATH_WORDS[lang].routes),
  creator: (lang: LocaleCode, creator: string) => join(lang, PATH_WORDS[lang].routes, creator),
  route: routeBase,
  map: (lang: LocaleCode, ref: RouteRef) => `${routeBase(lang, ref)}/${PATH_WORDS[lang].learn}`,
  topic: (lang: LocaleCode, ref: RouteRef, n: number) =>
    `${routeBase(lang, ref)}/${PATH_WORDS[lang].learn}/${n}`,
  myRoutes: (lang: LocaleCode) => join(lang, PATH_WORDS[lang].myRoutes),
  signIn: (lang: LocaleCode) => join(lang, PATH_WORDS[lang].signIn),
  teach: (lang: LocaleCode) => join(lang, PATH_WORDS[lang].teach),
  profile: (lang: LocaleCode) => join(lang, PATH_WORDS[lang].profile),
  community: (lang: LocaleCode) => join(lang, PATH_WORDS[lang].community),
  notices: (lang: LocaleCode) => join(lang, PATH_WORDS[lang].notices),
};

/** A route's slug may not be one of the words that follow it, in any language. */
export function isPathWord(slug: string): boolean {
  const lower = slug.toLowerCase();
  return Object.values(PATH_WORDS).some((words) => Object.values(words).includes(lower));
}
