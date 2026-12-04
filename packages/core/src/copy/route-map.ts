import type { LocaleCode } from "../locales";

// The words of a route's map: the page a learner moves around to see the whole route, what is
// done and where they are. Data only. Spanish is the source; a locale missing a string fails the
// types.

export interface RouteMapText {
  /** The page's name, and the link that leads to it. */
  map: string;
  /** The same link inside a sentence, where one word would be too little to tap or to mean. */
  seeMap: string;
  /** What the drawing is, for someone who cannot see it. */
  region: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  whereIAm: string;
  done: string;
  here: string;
  ahead: string;
  locked: string;
  /** A module's count, with {done} and {total}. */
  topicsDone: string;
  carryOn: string;
  finished: string;
  /** How to move, said once under the map. */
  hint: string;
}

export const ROUTE_MAP_TEXT: Record<LocaleCode, RouteMapText> = {
  es: {
    map: "Mapa",
    seeMap: "Ver el mapa",
    region: "El mapa de la ruta",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    fit: "Ver toda la ruta",
    whereIAm: "Ir a donde estoy",
    done: "Hecho",
    here: "Estás aquí",
    ahead: "Por llegar",
    locked: "Bloqueado",
    topicsDone: "{done} de {total}",
    carryOn: "Seguir",
    finished: "Ruta terminada",
    hint: "Arrastra para moverte. Pellizca o usa los botones para acercar.",
  },
  en: {
    map: "Map",
    seeMap: "See the map",
    region: "The route's map",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "See the whole route",
    whereIAm: "Go to where I am",
    done: "Done",
    here: "You are here",
    ahead: "Ahead",
    locked: "Locked",
    topicsDone: "{done} of {total}",
    carryOn: "Carry on",
    finished: "Route finished",
    hint: "Drag to move. Pinch or use the buttons to zoom.",
  },
  pt: {
    map: "Mapa",
    seeMap: "Ver o mapa",
    region: "O mapa da rota",
    zoomIn: "Aproximar",
    zoomOut: "Afastar",
    fit: "Ver a rota inteira",
    whereIAm: "Ir para onde estou",
    done: "Feito",
    here: "Você está aqui",
    ahead: "Por vir",
    locked: "Bloqueado",
    topicsDone: "{done} de {total}",
    carryOn: "Continuar",
    finished: "Rota concluída",
    hint: "Arraste para se mover. Use a pinça ou os botões para aproximar.",
  },
  fr: {
    map: "Carte",
    seeMap: "Voir la carte",
    region: "La carte du parcours",
    zoomIn: "Zoomer",
    zoomOut: "Dézoomer",
    fit: "Voir tout le parcours",
    whereIAm: "Aller où je suis",
    done: "Fait",
    here: "Vous êtes ici",
    ahead: "À venir",
    locked: "Verrouillé",
    topicsDone: "{done} sur {total}",
    carryOn: "Continuer",
    finished: "Parcours terminé",
    hint: "Faites glisser pour vous déplacer. Pincez ou utilisez les boutons pour zoomer.",
  },
  it: {
    map: "Mappa",
    seeMap: "Vedi la mappa",
    region: "La mappa del percorso",
    zoomIn: "Avvicina",
    zoomOut: "Allontana",
    fit: "Vedi tutto il percorso",
    whereIAm: "Vai a dove sono",
    done: "Fatto",
    here: "Sei qui",
    ahead: "In arrivo",
    locked: "Bloccato",
    topicsDone: "{done} di {total}",
    carryOn: "Continua",
    finished: "Percorso completato",
    hint: "Trascina per muoverti. Pizzica o usa i pulsanti per avvicinare.",
  },
};
