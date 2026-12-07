import type { LocaleCode } from "../locales";

// The words of a route's map: the page a learner moves around to see the whole route, what is
// done and where they are. Data only. Spanish is the source; a locale missing a string fails the
// types.

/** One and more than one, each with {count}. */
type Counted = { one: string; other: string };

export interface RouteMapText {
  /** The page's name, and the link that leads to it. */
  map: string;
  /** The same link inside a sentence, where one word would be too little to tap or to mean. */
  seeMap: string;
  /** What the map is and how to move it, for someone who cannot see it. */
  region: string;
  /** The way back, to the learner's routes. */
  back: string;
  /** The small line over the route's name, where the map starts. */
  yourRoute: string;
  /** A route's size: one, and more than one. */
  modules: Counted;
  topics: Counted;
  /** The top bar's count, with {done}, {total} and {percent}. */
  progress: string;
  zoomIn: string;
  zoomOut: string;
  /** What the fit button does, said in full. */
  fit: string;
  /** The fit button. */
  fitShort: string;
  whereIAm: string;
  done: string;
  here: string;
  ahead: string;
  available: string;
  locked: string;
  /** The legend's name, for someone who cannot see it. */
  legend: string;
  /** A module's count, with {done} and {total}. */
  topicsDone: string;
  /** Opens the topic the learner is on. */
  carryOn: string;
  /** Opens a topic already done. */
  review: string;
  /** Opens a topic not done yet. */
  open: string;
  /** What a topic in a locked module says it does. */
  notYet: string;
  finished: string;
  listView: string;
  /** Over the topic the learner is on, with {module}, {step} and {total}. */
  continueAt: string;
  /** Over any topic, with {module}, {step} and {total}. */
  step: string;
}

export const ROUTE_MAP_TEXT: Record<LocaleCode, RouteMapText> = {
  es: {
    map: "Mapa",
    seeMap: "Ver el mapa",
    region: "El mapa de la ruta. Arrastra o usa las flechas para moverte.",
    back: "Mis rutas",
    yourRoute: "Tu ruta",
    modules: { one: "{count} módulo", other: "{count} módulos" },
    topics: { one: "{count} tema", other: "{count} temas" },
    progress: "{done} de {total} · {percent} %",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    fit: "Encajar la ruta en la pantalla",
    fitShort: "Encajar",
    whereIAm: "Ir a donde estoy",
    done: "Hecho",
    here: "Estás aquí",
    ahead: "Por llegar",
    available: "Disponible",
    locked: "Bloqueado",
    legend: "Qué significa cada marca",
    topicsDone: "{done} de {total}",
    carryOn: "Continuar",
    review: "Repasar",
    open: "Abrir",
    notYet: "Aún no",
    finished: "Ruta terminada",
    listView: "Vista de lista",
    continueAt: "Sigues en · {module} · paso {step} de {total}",
    step: "{module} · paso {step} de {total}",
  },
  en: {
    map: "Map",
    seeMap: "See the map",
    region: "The route's map. Drag or use the arrow keys to move.",
    back: "My routes",
    yourRoute: "Your route",
    modules: { one: "{count} module", other: "{count} modules" },
    topics: { one: "{count} topic", other: "{count} topics" },
    progress: "{done} of {total} · {percent} %",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Fit the route to the screen",
    fitShort: "Fit",
    whereIAm: "Go to where I am",
    done: "Done",
    here: "You are here",
    ahead: "Ahead",
    available: "Available",
    locked: "Locked",
    legend: "What each mark means",
    topicsDone: "{done} of {total}",
    carryOn: "Continue",
    review: "Review",
    open: "Open",
    notYet: "Not yet",
    finished: "Route finished",
    listView: "List view",
    continueAt: "You're on · {module} · step {step} of {total}",
    step: "{module} · step {step} of {total}",
  },
  pt: {
    map: "Mapa",
    seeMap: "Ver o mapa",
    region: "O mapa da rota. Arraste ou use as setas para se mover.",
    back: "Minhas rotas",
    yourRoute: "Sua rota",
    modules: { one: "{count} módulo", other: "{count} módulos" },
    topics: { one: "{count} tema", other: "{count} temas" },
    progress: "{done} de {total} · {percent} %",
    zoomIn: "Aproximar",
    zoomOut: "Afastar",
    fit: "Encaixar a rota na tela",
    fitShort: "Encaixar",
    whereIAm: "Ir para onde estou",
    done: "Feito",
    here: "Você está aqui",
    ahead: "Por vir",
    available: "Disponível",
    locked: "Bloqueado",
    legend: "O que cada marca significa",
    topicsDone: "{done} de {total}",
    carryOn: "Continuar",
    review: "Revisar",
    open: "Abrir",
    notYet: "Ainda não",
    finished: "Rota concluída",
    listView: "Ver em lista",
    continueAt: "Você está em · {module} · passo {step} de {total}",
    step: "{module} · passo {step} de {total}",
  },
  fr: {
    map: "Carte",
    seeMap: "Voir la carte",
    region: "La carte du parcours. Faites glisser ou utilisez les flèches pour vous déplacer.",
    back: "Mes parcours",
    yourRoute: "Votre parcours",
    modules: { one: "{count} module", other: "{count} modules" },
    topics: { one: "{count} thème", other: "{count} thèmes" },
    progress: "{done} sur {total} · {percent} %",
    zoomIn: "Zoomer",
    zoomOut: "Dézoomer",
    fit: "Ajuster le parcours à l'écran",
    fitShort: "Ajuster",
    whereIAm: "Aller où je suis",
    done: "Fait",
    here: "Vous êtes ici",
    ahead: "À venir",
    available: "Disponible",
    locked: "Verrouillé",
    legend: "Ce que veut dire chaque marque",
    topicsDone: "{done} sur {total}",
    carryOn: "Continuer",
    review: "Revoir",
    open: "Ouvrir",
    notYet: "Pas encore",
    finished: "Parcours terminé",
    listView: "Vue en liste",
    continueAt: "Vous en êtes à · {module} · étape {step} sur {total}",
    step: "{module} · étape {step} sur {total}",
  },
  it: {
    map: "Mappa",
    seeMap: "Vedi la mappa",
    region: "La mappa del percorso. Trascina o usa le frecce per muoverti.",
    back: "I miei percorsi",
    yourRoute: "Il tuo percorso",
    modules: { one: "{count} modulo", other: "{count} moduli" },
    topics: { one: "{count} tema", other: "{count} temi" },
    progress: "{done} di {total} · {percent} %",
    zoomIn: "Avvicina",
    zoomOut: "Allontana",
    fit: "Adatta il percorso allo schermo",
    fitShort: "Adatta",
    whereIAm: "Vai a dove sono",
    done: "Fatto",
    here: "Sei qui",
    ahead: "In arrivo",
    available: "Disponibile",
    locked: "Bloccato",
    legend: "Cosa significa ogni segno",
    topicsDone: "{done} di {total}",
    carryOn: "Continua",
    review: "Ripassa",
    open: "Apri",
    notYet: "Non ancora",
    finished: "Percorso completato",
    listView: "Vista a elenco",
    continueAt: "Sei a · {module} · passo {step} di {total}",
    step: "{module} · passo {step} di {total}",
  },
};
