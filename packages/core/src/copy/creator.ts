import { BRAND, type LocaleCode } from "../locales";
import type { RouteLevel } from "./route-facts";

// The words of a creator's page and a route's page (Platform STEP 4 §5), from v2's
// Vitrina and Ruta. Data only. Spanish is the source; a locale missing a string fails
// the types.

export interface CreatorText {
  routes: string;
  signIn: string;
  seeRoutes: string;
  freeLine: string;
  /** {name} is the creator's. */
  routesOf: string;
  noRoutes: string;
  madeWith: string;
  journey: string;
  /** {n} is the module's number. */
  moduleNumber: string;
  seeRoute: string;
  /** {creator} is the route's creator. */
  routeBy: string;
  free: string;
  /** A paid route's module past its free part: it opens with Plus. */
  withPlus: string;
  startTitle: string;
  /** A free route: all of it. */
  startFree: string;
  /** A paid route that opens its first module only. */
  startPaidOne: string;
  /** A paid route that opens modules 1 to {n}. */
  startPaid: string;
  start: string;
  startNote: string;
  /** {language} is the route's language. */
  inLanguage: string;
  levels: Record<RouteLevel, string>;
}

export const CREATOR_TEXT: Record<LocaleCode, CreatorText> = {
  es: {
    routes: "Rutas",
    signIn: "Entrar",
    seeRoutes: "Ver las rutas",
    freeLine: "Empiezas gratis con el primer módulo.",
    routesOf: "Rutas",
    noRoutes: "Pronto habrá rutas aquí.",
    madeWith: `Hecho con ${BRAND}`,
    journey: "El recorrido",
    moduleNumber: "Módulo {n}",
    seeRoute: "Ver la ruta",
    routeBy: "Una ruta de {creator}",
    free: "Gratis",
    withPlus: "Con Plus",
    startTitle: "Empieza gratis, hoy.",
    startFree: "Toda la ruta es gratis.",
    startPaidOne: "El módulo 1 es gratis. El resto se abre con Plus.",
    startPaid: "Los módulos 1 a {n} son gratis. El resto se abre con Plus.",
    start: "Empezar gratis",
    startNote: "Entras con tu correo, sin contraseña.",
    inLanguage: "En {language}.",
    levels: {
      inicial: "Para empezar desde cero.",
      intermedio: "Si ya tienes una base.",
      avanzado: "Si ya dominas lo básico.",
    },
  },
  en: {
    routes: "Routes",
    signIn: "Sign in",
    seeRoutes: "See the routes",
    freeLine: "You start free, with the first module.",
    routesOf: "Routes",
    noRoutes: "Routes will be here soon.",
    madeWith: `Made with ${BRAND}`,
    journey: "The journey",
    moduleNumber: "Module {n}",
    seeRoute: "See the route",
    routeBy: "A route by {creator}",
    free: "Free",
    withPlus: "With Plus",
    startTitle: "Start free, today.",
    startFree: "The whole route is free.",
    startPaidOne: "Module 1 is free. The rest opens with Plus.",
    startPaid: "Modules 1 to {n} are free. The rest opens with Plus.",
    start: "Start free",
    startNote: "You sign in with your email, no password.",
    inLanguage: "In {language}.",
    levels: {
      inicial: "For starting from zero.",
      intermedio: "If you already have a base.",
      avanzado: "If you already know the basics.",
    },
  },
  pt: {
    routes: "Rotas",
    signIn: "Entrar",
    seeRoutes: "Ver as rotas",
    freeLine: "Você começa grátis, com o primeiro módulo.",
    routesOf: "Rotas",
    noRoutes: "Em breve haverá rotas aqui.",
    madeWith: `Feito com ${BRAND}`,
    journey: "O percurso",
    // Pending native review.
    moduleNumber: "Módulo {n}",
    seeRoute: "Ver a rota",
    routeBy: "Uma rota de {creator}",
    free: "Grátis",
    withPlus: "Com Plus",
    startTitle: "Comece grátis, hoje.",
    startFree: "A rota inteira é grátis.",
    startPaidOne: "O módulo 1 é grátis. O resto se abre com o Plus.",
    startPaid: "Os módulos 1 a {n} são grátis. O resto se abre com o Plus.",
    start: "Começar grátis",
    startNote: "Você entra com seu e-mail, sem senha.",
    inLanguage: "Em {language}.",
    levels: {
      inicial: "Para começar do zero.",
      intermedio: "Se você já tem uma base.",
      avanzado: "Se você já domina o básico.",
    },
  },
  fr: {
    routes: "Parcours",
    signIn: "Se connecter",
    seeRoutes: "Voir les parcours",
    freeLine: "Vous commencez gratuitement, avec le premier module.",
    routesOf: "Parcours",
    noRoutes: "Des parcours arriveront bientôt ici.",
    madeWith: `Fait avec ${BRAND}`,
    journey: "Le trajet",
    // Pending native review.
    moduleNumber: "Module {n}",
    seeRoute: "Voir le parcours",
    routeBy: "Un parcours de {creator}",
    free: "Gratuit",
    withPlus: "Avec Plus",
    startTitle: "Commencez gratuitement, aujourd'hui.",
    startFree: "Tout le parcours est gratuit.",
    startPaidOne: "Le module 1 est gratuit. Le reste s'ouvre avec Plus.",
    startPaid: "Les modules 1 à {n} sont gratuits. Le reste s'ouvre avec Plus.",
    start: "Commencer gratuitement",
    startNote: "Vous vous connectez avec votre e-mail, sans mot de passe.",
    inLanguage: "En {language}.",
    levels: {
      inicial: "Pour partir de zéro.",
      intermedio: "Si vous avez déjà des bases.",
      avanzado: "Si vous maîtrisez déjà l'essentiel.",
    },
  },
  it: {
    routes: "Percorsi",
    signIn: "Accedi",
    seeRoutes: "Vedi i percorsi",
    freeLine: "Inizi gratis, con il primo modulo.",
    routesOf: "Percorsi",
    noRoutes: "Presto qui ci saranno dei percorsi.",
    madeWith: `Fatto con ${BRAND}`,
    journey: "Il tragitto",
    // Pending native review.
    moduleNumber: "Modulo {n}",
    seeRoute: "Vedi il percorso",
    routeBy: "Un percorso di {creator}",
    free: "Gratis",
    withPlus: "Con Plus",
    startTitle: "Inizia gratis, oggi.",
    startFree: "Tutto il percorso è gratis.",
    startPaidOne: "Il modulo 1 è gratis. Il resto si apre con Plus.",
    startPaid: "I moduli da 1 a {n} sono gratis. Il resto si apre con Plus.",
    start: "Inizia gratis",
    startNote: "Accedi con la tua email, senza password.",
    inLanguage: "In {language}.",
    levels: {
      inicial: "Per partire da zero.",
      intermedio: "Se hai già una base.",
      avanzado: "Se conosci già le basi.",
    },
  },
};
