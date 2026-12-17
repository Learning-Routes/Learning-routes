import type { LocaleCode } from "../locales";

// The words of the moment a paid route asks to be paid for (Platform STEP 26). Data only. Plain and
// low-pressure: what each option opens and what it costs, nothing invented to hurry anyone.
// {price} is a formatted amount; {monthly} the yearly price divided by twelve; {save} how much less
// the year costs than twelve months, as a whole percentage.

export interface UnlockText {
  title: string;
  body: string;
  monthName: string;
  monthLine: string;
  monthAction: string;
  yearName: string;
  yearLine: string;
  /** The year next to the month: what it saves. */
  yearSaves: string;
  yearAction: string;
  fine: string;
  opening: string;
  failed: string;
  /** Back from paying, before the payment event has arrived. */
  arriving: string;
  unavailable: string;
  /** The way out, back to the route's map. */
  backToMap: string;
}

export const UNLOCK_TEXT: Record<LocaleCode, UnlockText> = {
  es: {
    title: "Sigue con la ruta completa",
    body: "Los módulos gratis de esta ruta ya son tuyos. Para seguir con el resto, y con todas las rutas, hazte Plus:",
    monthName: "Plus mensual",
    monthLine:
      "{price} al mes. Todas las rutas y más tiempo con el tutor. Cancelas cuando quieras.",
    monthAction: "Empezar Plus mensual",
    yearName: "Plus anual",
    yearLine: "{price} al año, que son {monthly} al mes. Lo mismo que el mensual.",
    yearSaves: "Un {save} % menos que pagar mes a mes.",
    yearAction: "Empezar Plus anual",
    fine: "El pago lo procesa Polar. Plus se cancela desde tu perfil, cuando quieras.",
    opening: "Abriendo el pago…",
    failed: "No pudimos abrir el pago. Inténtalo de nuevo en un momento.",
    arriving:
      "Recibimos tu pago y estamos abriendo tus módulos. Si en un minuto no los ves, recarga.",
    unavailable: "El pago no está disponible ahora mismo. Vuelve a intentarlo más tarde.",
    backToMap: "Volver al mapa",
  },
  en: {
    title: "Keep going with the full route",
    body: "This route's free modules are yours. To go on with the rest, and with every route, join Plus:",
    monthName: "Plus monthly",
    monthLine: "{price} a month. Every route and more time with the tutor. Cancel any time.",
    monthAction: "Start Plus monthly",
    yearName: "Plus yearly",
    yearLine: "{price} a year, which is {monthly} a month. The same as monthly.",
    yearSaves: "{save}% less than paying month by month.",
    yearAction: "Start Plus yearly",
    fine: "Payment is handled by Polar. You can cancel Plus from your profile any time.",
    opening: "Opening the payment…",
    failed: "We could not open the payment. Try again in a moment.",
    arriving:
      "We got your payment and are opening your modules. If you do not see them in a minute, reload.",
    unavailable: "Payment is not available right now. Please try again later.",
    backToMap: "Back to the map",
  },
  pt: {
    title: "Continue com a rota completa",
    body: "Os módulos grátis desta rota já são seus. Para seguir com o resto, e com todas as rotas, assine o Plus:",
    monthName: "Plus mensal",
    monthLine: "{price} por mês. Todas as rotas e mais tempo com o tutor. Cancele quando quiser.",
    monthAction: "Começar Plus mensal",
    yearName: "Plus anual",
    yearLine: "{price} por ano, ou seja {monthly} por mês. O mesmo que o mensal.",
    yearSaves: "{save}% a menos que pagar mês a mês.",
    yearAction: "Começar Plus anual",
    fine: "O pagamento é processado pela Polar. O Plus se cancela no seu perfil, quando quiser.",
    opening: "Abrindo o pagamento…",
    failed: "Não conseguimos abrir o pagamento. Tente de novo em um momento.",
    arriving:
      "Recebemos seu pagamento e estamos abrindo seus módulos. Se não aparecerem em um minuto, recarregue.",
    unavailable: "O pagamento não está disponível agora. Tente mais tarde.",
    backToMap: "Voltar ao mapa",
  },
  fr: {
    title: "Continuez avec le parcours complet",
    body: "Les modules gratuits de ce parcours sont à vous. Pour continuer avec la suite, et tous les parcours, passez à Plus :",
    monthName: "Plus mensuel",
    monthLine:
      "{price} par mois. Tous les parcours et plus de temps avec le tuteur. Résiliable à tout moment.",
    monthAction: "Commencer Plus mensuel",
    yearName: "Plus annuel",
    yearLine: "{price} par an, soit {monthly} par mois. Comme le mensuel.",
    yearSaves: "{save} % de moins qu'au mois.",
    yearAction: "Commencer Plus annuel",
    fine: "Le paiement est traité par Polar. Vous résiliez Plus depuis votre profil, quand vous voulez.",
    opening: "Ouverture du paiement…",
    failed: "Impossible d'ouvrir le paiement. Réessayez dans un instant.",
    arriving:
      "Paiement reçu, nous ouvrons vos modules. S'ils n'apparaissent pas dans une minute, rechargez.",
    unavailable: "Le paiement n'est pas disponible pour le moment. Réessayez plus tard.",
    backToMap: "Retour à la carte",
  },
  it: {
    title: "Continua con il percorso completo",
    body: "I moduli gratuiti di questo percorso sono già tuoi. Per continuare con il resto, e con tutti i percorsi, passa a Plus:",
    monthName: "Plus mensile",
    monthLine: "{price} al mese. Tutti i percorsi e più tempo con il tutor. Disdici quando vuoi.",
    monthAction: "Inizia Plus mensile",
    yearName: "Plus annuale",
    yearLine: "{price} all'anno, cioè {monthly} al mese. Come il mensile.",
    yearSaves: "Il {save}% in meno che pagare mese per mese.",
    yearAction: "Inizia Plus annuale",
    fine: "Il pagamento è gestito da Polar. Plus si disdice dal tuo profilo, quando vuoi.",
    opening: "Apertura del pagamento…",
    failed: "Non siamo riusciti ad aprire il pagamento. Riprova tra un momento.",
    arriving:
      "Abbiamo ricevuto il pagamento e stiamo aprendo i tuoi moduli. Se tra un minuto non li vedi, ricarica.",
    unavailable: "Il pagamento non è disponibile in questo momento. Riprova più tardi.",
    backToMap: "Torna alla mappa",
  },
};
