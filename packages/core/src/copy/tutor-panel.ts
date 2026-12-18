import type { LocaleCode } from "../locales";

// The tutor's panel in the lesson player (Platform STEP 20 §A). Its own file: the panel loads
// after the lesson does, and its words come with it.

export interface TutorPanelText {
  hello: string;
  placeholder: string;
  send: string;
  close: string;
  /** Questions one tap away, sent as written. */
  starters: [string, string, string];
  perDay: string;
  failed: string;
  thinking: string;
  /** On a wrong answer's sheet: hands the step and the answer to the tutor. */
  askWhy: string;
  /** What that button asks, as the learner's own question. */
  whyQuestion: string;
  /** A language route: a conversation in the language it teaches, with Plus. */
  practice: string;
  practiceOff: string;
  practiceHello: string;
  practicePlaceholder: string;
  practicePlus: string;
}

export const TUTOR_PANEL_TEXT: Record<LocaleCode, TutorPanelText> = {
  es: {
    hello: "Pregúntame lo que no quedó claro de este paso. Te doy pistas, no la respuesta.",
    placeholder: "Escribe tu pregunta…",
    send: "Enviar",
    close: "Cerrar el tutor",
    starters: ["Dame una pista", "Explícamelo de otra forma", "Dame otro ejemplo"],
    perDay: "{n} preguntas al día",
    failed: "No llegó la respuesta. Revisa tu conexión e inténtalo otra vez.",
    thinking: "Pensando…",
    askWhy: "Entender por qué",
    whyQuestion: "Me equivoqué en este paso. ¿Me ayudas a ver por qué, sin darme la respuesta?",
    practice: "Practicar conversación",
    practiceOff: "Volver a preguntar",
    practiceHello:
      "Hablemos. Escríbeme en el idioma que estás aprendiendo: te respondo en él y, si algo se puede decir mejor, te lo digo.",
    practicePlaceholder: "Escribe tu mensaje…",
    practicePlus: "La conversación de práctica viene con Plus.",
  },
  en: {
    hello: "Ask me what was not clear in this step. I give hints, not the answer.",
    placeholder: "Write your question…",
    send: "Send",
    close: "Close the tutor",
    starters: ["Give me a hint", "Explain it another way", "Give me another example"],
    perDay: "{n} questions a day",
    failed: "The answer did not arrive. Check your connection and try again.",
    thinking: "Thinking…",
    askWhy: "See why",
    whyQuestion: "I got this step wrong. Can you help me see why, without giving me the answer?",
    practice: "Practise conversation",
    practiceOff: "Back to questions",
    practiceHello:
      "Let’s talk. Write to me in the language you are learning: I answer in it and, if something can be said better, I tell you.",
    practicePlaceholder: "Write your message…",
    practicePlus: "Conversation practice comes with Plus.",
  },
  pt: {
    hello: "Pergunte o que não ficou claro neste passo. Dou pistas, não a resposta.",
    placeholder: "Escreva sua pergunta…",
    send: "Enviar",
    close: "Fechar o tutor",
    starters: ["Me dê uma pista", "Explique de outro jeito", "Me dê outro exemplo"],
    perDay: "{n} perguntas por dia",
    failed: "A resposta não chegou. Verifique sua conexão e tente de novo.",
    thinking: "Pensando…",
    askWhy: "Entender por quê",
    whyQuestion: "Errei este passo. Pode me ajudar a ver por quê, sem me dar a resposta?",
    practice: "Praticar conversa",
    practiceOff: "Voltar a perguntar",
    practiceHello:
      "Vamos conversar. Escreva no idioma que você está aprendendo: respondo nele e, se algo puder ser dito melhor, eu digo.",
    practicePlaceholder: "Escreva sua mensagem…",
    practicePlus: "A conversa de prática vem com o Plus.",
  },
  fr: {
    hello:
      "Demandez-moi ce qui n’est pas clair dans cette étape. Je donne des indices, pas la réponse.",
    placeholder: "Écrivez votre question…",
    send: "Envoyer",
    close: "Fermer le tuteur",
    starters: ["Donne-moi un indice", "Explique-le autrement", "Donne-moi un autre exemple"],
    perDay: "{n} questions par jour",
    failed: "La réponse n’est pas arrivée. Vérifiez votre connexion et réessayez.",
    thinking: "Je réfléchis…",
    askWhy: "Comprendre pourquoi",
    whyQuestion:
      "Je me suis trompé à cette étape. Peux-tu m’aider à voir pourquoi, sans me donner la réponse ?",
    practice: "S’entraîner à la conversation",
    practiceOff: "Revenir aux questions",
    practiceHello:
      "Parlons. Écrivez-moi dans la langue que vous apprenez : je vous réponds dans cette langue et, si quelque chose peut mieux se dire, je vous le dis.",
    practicePlaceholder: "Écrivez votre message…",
    practicePlus: "La conversation d’entraînement vient avec Plus.",
  },
  it: {
    hello: "Chiedimi cosa non è chiaro in questo passo. Do indizi, non la risposta.",
    placeholder: "Scrivi la tua domanda…",
    send: "Invia",
    close: "Chiudi il tutor",
    starters: ["Dammi un indizio", "Spiegamelo in un altro modo", "Dammi un altro esempio"],
    perDay: "{n} domande al giorno",
    failed: "La risposta non è arrivata. Controlla la connessione e riprova.",
    thinking: "Sto pensando…",
    askWhy: "Capire perché",
    whyQuestion: "Ho sbagliato questo passo. Mi aiuti a capire perché, senza darmi la risposta?",
    practice: "Fare pratica di conversazione",
    practiceOff: "Torna alle domande",
    practiceHello:
      "Parliamo. Scrivimi nella lingua che stai imparando: ti rispondo in quella lingua e, se qualcosa si può dire meglio, te lo dico.",
    practicePlaceholder: "Scrivi il tuo messaggio…",
    practicePlus: "La conversazione di pratica arriva con Plus.",
  },
};
