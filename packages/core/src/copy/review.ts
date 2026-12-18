import type { LocaleCode } from "../locales";

// The day's review: the questions already answered that the schedule brings back (roadmap 4).
// Data only. Spanish is the source; a locale missing a string fails the types.

export interface ReviewText {
  /** Inicio's card and the page's title. */
  title: string;
  /** {n} is how many questions are due; one or more. */
  dueOne: string;
  dueMany: string;
  start: string;
  /** Nothing due: the page when opened anyway. */
  emptyTitle: string;
  empty: string;
  done: string;
  doneBody: string;
  back: string;
}

export const REVIEW_TEXT: Record<LocaleCode, ReviewText> = {
  es: {
    title: "Repaso de hoy",
    dueOne: "1 pregunta que ya respondiste vuelve hoy, para que no se te olvide.",
    dueMany: "{n} preguntas que ya respondiste vuelven hoy, para que no se te olviden.",
    start: "Repasar",
    emptyTitle: "Nada que repasar hoy",
    empty: "Lo que respondas vuelve cuando haga falta.",
    done: "Repaso hecho",
    doneBody: "Lo que te costó vuelve pronto; lo que acertaste, más adelante.",
    back: "Volver a Inicio",
  },
  en: {
    title: "Today's review",
    dueOne: "1 question you already answered comes back today, so it sticks.",
    dueMany: "{n} questions you already answered come back today, so they stick.",
    start: "Review",
    emptyTitle: "Nothing to review today",
    empty: "What you answer comes back when it is time.",
    done: "Review done",
    doneBody: "What was hard comes back soon; what you got right, later.",
    back: "Back to Home",
  },
  pt: {
    title: "Revisão de hoje",
    dueOne: "1 pergunta que você já respondeu volta hoje, para não esquecer.",
    dueMany: "{n} perguntas que você já respondeu voltam hoje, para não esquecer.",
    start: "Revisar",
    emptyTitle: "Nada para revisar hoje",
    empty: "O que você responder volta quando for a hora.",
    done: "Revisão feita",
    doneBody: "O que foi difícil volta logo; o que você acertou, mais tarde.",
    back: "Voltar para o Início",
  },
  fr: {
    title: "Révision du jour",
    dueOne:
      "1 question à laquelle vous avez déjà répondu revient aujourd’hui, pour ne pas l’oublier.",
    dueMany:
      "{n} questions auxquelles vous avez déjà répondu reviennent aujourd’hui, pour ne pas les oublier.",
    start: "Réviser",
    emptyTitle: "Rien à réviser aujourd’hui",
    empty: "Ce que vous répondez revient le moment venu.",
    done: "Révision terminée",
    doneBody: "Ce qui a été difficile revient bientôt ; ce que vous avez réussi, plus tard.",
    back: "Retour à l’Accueil",
  },
  it: {
    title: "Ripasso di oggi",
    dueOne: "1 domanda a cui hai già risposto torna oggi, per non dimenticarla.",
    dueMany: "{n} domande a cui hai già risposto tornano oggi, per non dimenticarle.",
    start: "Ripassa",
    emptyTitle: "Niente da ripassare oggi",
    empty: "Quello che rispondi torna quando serve.",
    done: "Ripasso fatto",
    doneBody: "Quello che è stato difficile torna presto; quello che hai indovinato, più avanti.",
    back: "Torna a Inizio",
  },
};
