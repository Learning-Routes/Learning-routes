import type { LocaleCode } from "../locales";

// What the server says when the learner's tutor cannot answer (Platform STEP 20 §A): the day's
// questions are used ({n} of them), or no model can answer right now. Plain, and with no blame.
// Without Plus, the limit also says, once and quietly, that Plus gives more ({plus}).

export const TUTOR_TEXT: Record<
  LocaleCode,
  { limited: string; limitedFree: string; unavailable: string }
> = {
  es: {
    limited: "Ya hiciste tus {n} preguntas de hoy. Mañana puedes hacer {n} más.",
    limitedFree:
      "Ya hiciste tus {n} preguntas de hoy. Mañana puedes hacer {n} más, o {plus} al día con Plus.",
    unavailable: "El tutor no puede responder ahora. Inténtalo más tarde.",
  },
  en: {
    limited: "You have asked your {n} questions for today. You can ask {n} more tomorrow.",
    limitedFree:
      "You have asked your {n} questions for today. You can ask {n} more tomorrow, or {plus} a day with Plus.",
    unavailable: "The tutor can't answer right now. Try again later.",
  },
  pt: {
    limited: "Você já fez suas {n} perguntas de hoje. Amanhã pode fazer mais {n}.",
    limitedFree:
      "Você já fez suas {n} perguntas de hoje. Amanhã pode fazer mais {n}, ou {plus} por dia com o Plus.",
    unavailable: "O tutor não pode responder agora. Tente mais tarde.",
  },
  fr: {
    limited: "Vous avez posé vos {n} questions du jour. Demain, vous pourrez en poser {n} autres.",
    limitedFree:
      "Vous avez posé vos {n} questions du jour. Demain, vous pourrez en poser {n} autres, ou {plus} par jour avec Plus.",
    unavailable: "Le tuteur ne peut pas répondre pour le moment. Réessayez plus tard.",
  },
  it: {
    limited: "Hai già fatto le tue {n} domande di oggi. Domani potrai farne altre {n}.",
    limitedFree:
      "Hai già fatto le tue {n} domande di oggi. Domani potrai farne altre {n}, o {plus} al giorno con Plus.",
    unavailable: "Il tutor non può rispondere ora. Riprova più tardi.",
  },
};
