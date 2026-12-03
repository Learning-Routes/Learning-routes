import type { LocaleCode } from "../locales";

// The words of "Quiero enseñar" (Platform STEP 4 §6): the page and its application form. Apart
// from app-pages.ts, because the app's frame reads that file on every page. Data only. Spanish is
// the source; a locale missing a string fails the types.

export interface ApplyText {
  teachTitle: string;
  teachIntro: string;
  /** "Ser creador": what happens after the form, in three steps. */
  teachHow: string;
  teachStep1: string;
  teachStep2: string;
  teachStep3: string;
  nameLabel: string;
  emailLabel: string;
  teachesLabel: string;
  teachesExample: string;
  linkLabel: string;
  linkExample: string;
  linkHint: string;
  send: string;
  sending: string;
  doneTitle: string;
  /** {email} is the address they gave. */
  doneBody: string;
  privacy: string;
  fixName: string;
  fixEmail: string;
  fixTeaches: string;
  fixLink: string;
  checkFailed: string;
  tooMany: string;
  sendFailed: string;
  needsScript: string;
}

export const APPLY_TEXT: Record<LocaleCode, ApplyText> = {
  es: {
    teachTitle: "Enseña lo que sabes, en una ruta.",
    teachHow: "Cómo funciona",
    teachStep1: "Nos cuentas qué enseñas y dónde te siguen.",
    teachStep2: "Te escribimos en pocos días con tu invitación.",
    teachStep3: "Armas tu primera ruta con tu asistente, paso a paso.",
    teachIntro:
      "Por ahora entramos por invitación. Cuéntanos qué enseñas y te escribimos en pocos días.",
    nameLabel: "Tu nombre",
    emailLabel: "Tu correo",
    teachesLabel: "¿Qué enseñas?",
    teachesExample: "Álgebra para colegio",
    linkLabel: "Dónde te siguen",
    linkExample: "https://tu-canal.com",
    linkHint: "Opcional. Nos ayuda a conocerte.",
    send: "Enviar solicitud",
    sending: "Enviando tu solicitud",
    doneTitle: "Recibimos tu solicitud.",
    doneBody: "Te escribimos a {email} en unos días.",
    privacy: "Usamos estos datos solo para responderte.",
    fixName: "Escribe tu nombre.",
    fixEmail: "Escribe un correo con @, como tu@ejemplo.com.",
    fixTeaches: "Cuéntanos qué enseñas.",
    fixLink: "Escribe una dirección web completa, con https://, o deja esto vacío.",
    checkFailed: "No pudimos comprobar que eres una persona. Inténtalo otra vez.",
    tooMany: "Se enviaron muchas solicitudes. Espera un rato y vuelve a intentarlo.",
    sendFailed: "Tu solicitud no se pudo enviar. Revisa tu conexión y vuelve a intentarlo.",
    needsScript: "Para enviar tu solicitud, activa JavaScript en tu navegador.",
  },
  en: {
    teachTitle: "Teach what you know, in a route.",
    teachHow: "How it works",
    teachStep1: "Tell us what you teach and where people follow you.",
    teachStep2: "We write back within a few days with your invitation.",
    teachStep3: "You build your first route with your assistant, one step at a time.",
    teachIntro:
      "For now, joining is by invitation. Tell us what you teach and we'll write to you within a few days.",
    nameLabel: "Your name",
    emailLabel: "Your email",
    teachesLabel: "What do you teach?",
    teachesExample: "Algebra for high school",
    linkLabel: "Where people follow you",
    linkExample: "https://your-channel.com",
    linkHint: "Optional. It helps us get to know you.",
    send: "Send application",
    sending: "Sending your application",
    doneTitle: "We received your application.",
    doneBody: "We'll write to you at {email} within a few days.",
    privacy: "We use this information only to reply to you.",
    fixName: "Enter your name.",
    fixEmail: "Enter an email with an @, like you@example.com.",
    fixTeaches: "Tell us what you teach.",
    fixLink: "Enter a full web address, with https://, or leave this empty.",
    checkFailed: "We couldn't confirm you're a person. Try again.",
    tooMany: "Too many applications were sent. Wait a while and try again.",
    sendFailed: "Your application couldn't be sent. Check your connection and try again.",
    needsScript: "To send your application, turn on JavaScript in your browser.",
  },
  pt: {
    teachTitle: "Ensine o que você sabe, em uma rota.",
    teachHow: "Como funciona",
    teachStep1: "Conte o que você ensina e onde as pessoas te seguem.",
    teachStep2: "Respondemos em poucos dias com o seu convite.",
    teachStep3: "Você monta sua primeira rota com seu assistente, passo a passo.",
    teachIntro:
      "Por enquanto, a entrada é por convite. Conte o que você ensina e escreveremos em poucos dias.",
    nameLabel: "Seu nome",
    emailLabel: "Seu e-mail",
    teachesLabel: "O que você ensina?",
    teachesExample: "Álgebra para o ensino médio",
    linkLabel: "Onde seguem você",
    linkExample: "https://seu-canal.com",
    linkHint: "Opcional. Ajuda a conhecer você.",
    send: "Enviar pedido",
    sending: "Enviando seu pedido",
    doneTitle: "Recebemos seu pedido.",
    doneBody: "Escreveremos para {email} em poucos dias.",
    privacy: "Usamos estes dados apenas para responder a você.",
    fixName: "Digite seu nome.",
    fixEmail: "Digite um e-mail com @, como voce@exemplo.com.",
    fixTeaches: "Conte o que você ensina.",
    fixLink: "Digite um endereço web completo, com https://, ou deixe vazio.",
    checkFailed: "Não foi possível confirmar que você é uma pessoa. Tente de novo.",
    tooMany: "Muitos pedidos foram enviados. Aguarde um pouco e tente de novo.",
    sendFailed: "Não foi possível enviar seu pedido. Confira sua conexão e tente de novo.",
    needsScript: "Para enviar seu pedido, ative o JavaScript no seu navegador.",
  },
  fr: {
    teachTitle: "Enseignez ce que vous savez, en un parcours.",
    teachHow: "Comment ça marche",
    teachStep1: "Dites-nous ce que vous enseignez et où l’on vous suit.",
    teachStep2: "Nous vous répondons sous quelques jours avec votre invitation.",
    teachStep3: "Vous construisez votre premier parcours avec votre assistant, pas à pas.",
    teachIntro:
      "Pour l'instant, on entre sur invitation. Dites-nous ce que vous enseignez et nous vous écrirons sous quelques jours.",
    nameLabel: "Votre nom",
    emailLabel: "Votre e-mail",
    teachesLabel: "Qu'enseignez-vous ?",
    teachesExample: "Algèbre pour le lycée",
    linkLabel: "Où l'on vous suit",
    linkExample: "https://votre-chaine.com",
    linkHint: "Facultatif. Cela nous aide à vous connaître.",
    send: "Envoyer la demande",
    sending: "Envoi de votre demande",
    doneTitle: "Nous avons reçu votre demande.",
    doneBody: "Nous vous écrirons à {email} sous quelques jours.",
    privacy: "Nous utilisons ces données uniquement pour vous répondre.",
    fixName: "Saisissez votre nom.",
    fixEmail: "Saisissez un e-mail avec un @, comme vous@exemple.com.",
    fixTeaches: "Dites-nous ce que vous enseignez.",
    fixLink: "Saisissez une adresse web complète, avec https://, ou laissez vide.",
    checkFailed: "Nous n'avons pas pu confirmer que vous êtes une personne. Réessayez.",
    tooMany: "Trop de demandes ont été envoyées. Patientez un peu et réessayez.",
    sendFailed: "Votre demande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez.",
    needsScript: "Pour envoyer votre demande, activez JavaScript dans votre navigateur.",
  },
  it: {
    teachTitle: "Insegna ciò che sai, in un percorso.",
    teachHow: "Come funziona",
    teachStep1: "Raccontaci cosa insegni e dove ti seguono.",
    teachStep2: "Ti rispondiamo in pochi giorni con il tuo invito.",
    teachStep3: "Costruisci il tuo primo percorso con il tuo assistente, passo dopo passo.",
    teachIntro:
      "Per ora si entra su invito. Raccontaci cosa insegni e ti scriveremo entro pochi giorni.",
    nameLabel: "Il tuo nome",
    emailLabel: "La tua email",
    teachesLabel: "Cosa insegni?",
    teachesExample: "Algebra per le superiori",
    linkLabel: "Dove ti seguono",
    linkExample: "https://il-tuo-canale.com",
    linkHint: "Facoltativo. Ci aiuta a conoscerti.",
    send: "Invia la richiesta",
    sending: "Invio della richiesta",
    doneTitle: "Abbiamo ricevuto la tua richiesta.",
    doneBody: "Ti scriveremo a {email} entro pochi giorni.",
    privacy: "Usiamo questi dati solo per risponderti.",
    fixName: "Scrivi il tuo nome.",
    fixEmail: "Scrivi un'email con la @, come tu@esempio.com.",
    fixTeaches: "Raccontaci cosa insegni.",
    fixLink: "Scrivi un indirizzo web completo, con https://, o lascia vuoto.",
    checkFailed: "Non siamo riusciti a confermare che sei una persona. Riprova.",
    tooMany: "Sono state inviate troppe richieste. Aspetta un po' e riprova.",
    sendFailed: "Non è stato possibile inviare la richiesta. Controlla la connessione e riprova.",
    needsScript: "Per inviare la richiesta, attiva JavaScript nel browser.",
  },
};
