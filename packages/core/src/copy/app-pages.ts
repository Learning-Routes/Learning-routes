import type { LocaleCode } from "../locales";

// The words of the app's pages in Platform STEP 4 §6: starting a route and Mis rutas.
// "Quiero enseñar" has its own file (apply.ts), so the pages here do not carry its form. Data only. Spanish is the source; a locale missing a string
// fails the types.

export interface AppPagesText {
  /** {route} is the route's title. */
  joining: string;
  /** {creator} is who teaches it. */
  joiningBody: string;
  confirmStart: string;
  unavailableTitle: string;
  unavailableBody: string;
  seeRoutes: string;
  myRoutes: string;
  modeLabel: string;
  learn: string;
  teach: string;
  signOut: string;
  continue: string;
  emptyTitle: string;
  emptyBody: string;
  exploreRoutes: string;
  exploreMore: string;
  backToMyRoutes: string;
}

export const APP_PAGES_TEXT: Record<LocaleCode, AppPagesText> = {
  es: {
    joining: "Vas a empezar {route}",
    joiningBody: "Con {creator}. Entra con tu correo para guardar tu avance.",
    confirmStart: "Empezar esta ruta",
    unavailableTitle: "Esta ruta no está disponible",
    unavailableBody: "Puede que ya no exista o que no esté abierta. Hay más rutas para elegir.",
    seeRoutes: "Ver las rutas",
    myRoutes: "Mis rutas",
    modeLabel: "Modo",
    learn: "Aprender",
    teach: "Enseñar",
    signOut: "Cerrar sesión",
    continue: "Seguir",
    emptyTitle: "Todavía no estudias ninguna ruta.",
    emptyBody: "Elige una y empieza gratis con su primer módulo.",
    exploreRoutes: "Explorar rutas",
    exploreMore: "Explorar más rutas",
    backToMyRoutes: "Volver a Mis rutas",
  },
  en: {
    joining: "You're about to start {route}",
    joiningBody: "With {creator}. Sign in with your email to save your progress.",
    confirmStart: "Start this route",
    unavailableTitle: "This route isn't available",
    unavailableBody:
      "It may no longer exist, or may not be open. There are more routes to choose from.",
    seeRoutes: "See the routes",
    myRoutes: "My routes",
    modeLabel: "Mode",
    learn: "Learn",
    teach: "Teach",
    signOut: "Sign out",
    continue: "Continue",
    emptyTitle: "You're not studying any route yet.",
    emptyBody: "Choose one and start free with its first module.",
    exploreRoutes: "Explore routes",
    exploreMore: "Explore more routes",
    backToMyRoutes: "Back to My routes",
  },
  pt: {
    joining: "Você vai começar {route}",
    joiningBody: "Com {creator}. Entre com seu e-mail para salvar seu avanço.",
    confirmStart: "Começar esta rota",
    unavailableTitle: "Esta rota não está disponível",
    unavailableBody: "Talvez não exista mais ou não esteja aberta. Há outras rotas para escolher.",
    seeRoutes: "Ver as rotas",
    myRoutes: "Minhas rotas",
    modeLabel: "Modo",
    learn: "Aprender",
    teach: "Ensinar",
    signOut: "Encerrar sessão",
    continue: "Continuar",
    emptyTitle: "Você ainda não estuda nenhuma rota.",
    emptyBody: "Escolha uma e comece grátis com o primeiro módulo.",
    exploreRoutes: "Explorar rotas",
    exploreMore: "Explorar mais rotas",
    backToMyRoutes: "Voltar para Minhas rotas",
  },
  fr: {
    joining: "Vous allez commencer {route}",
    joiningBody:
      "Avec {creator}. Connectez-vous avec votre e-mail pour enregistrer votre progression.",
    confirmStart: "Commencer ce parcours",
    unavailableTitle: "Ce parcours n'est pas disponible",
    unavailableBody:
      "Il n'existe peut-être plus, ou n'est pas ouvert. D'autres parcours vous attendent.",
    seeRoutes: "Voir les parcours",
    myRoutes: "Mes parcours",
    modeLabel: "Mode",
    learn: "Apprendre",
    teach: "Enseigner",
    signOut: "Se déconnecter",
    continue: "Continuer",
    emptyTitle: "Vous ne suivez encore aucun parcours.",
    emptyBody: "Choisissez-en un et commencez gratuitement avec son premier module.",
    exploreRoutes: "Explorer les parcours",
    exploreMore: "Explorer d'autres parcours",
    backToMyRoutes: "Retour à Mes parcours",
  },
  it: {
    joining: "Stai per iniziare {route}",
    joiningBody: "Con {creator}. Accedi con la tua email per salvare i tuoi progressi.",
    confirmStart: "Inizia questo percorso",
    unavailableTitle: "Questo percorso non è disponibile",
    unavailableBody:
      "Forse non esiste più o non è aperto. Ci sono altri percorsi tra cui scegliere.",
    seeRoutes: "Vedi i percorsi",
    myRoutes: "I miei percorsi",
    modeLabel: "Modalità",
    learn: "Imparare",
    teach: "Insegnare",
    signOut: "Disconnettiti",
    continue: "Continua",
    emptyTitle: "Non stai ancora seguendo nessun percorso.",
    emptyBody: "Scegline uno e inizia gratis con il primo modulo.",
    exploreRoutes: "Esplora i percorsi",
    exploreMore: "Esplora altri percorsi",
    backToMyRoutes: "Torna a I miei percorsi",
  },
};
