import type { LocaleCode } from "../locales";

// The explainer player's words (Platform STEP 24 §4). The lesson's loader sends one language.

export interface ExplainerText {
  video: string;
  /** "{n} capítulos, unos {min} minutos" */
  summary: string;
  play: string;
  pause: string;
  back: string;
  forward: string;
  speed: string;
  captions: string;
  chapters: string;
  /** "Capítulo {n}" */
  chapter: string;
  position: string;
  transcript: string;
  beforeYouGoOn: string;
  right: string;
  showAnswer: string;
  notYet: string;
  tryAgain: string;
  replay: string;
  next: string;
  finished: string;
  watchAgain: string;
  /** Read after a chapter that is not open yet. */
  locked: string;
  keys: string;
}

export const EXPLAINER_TEXT: Record<LocaleCode, ExplainerText> = {
  es: {
    video: "Video explicativo",
    summary: "{n} capítulos, unos {min} minutos",
    play: "Reproducir",
    pause: "Pausar",
    back: "Retroceder 10 segundos",
    forward: "Adelantar 10 segundos",
    speed: "Velocidad",
    captions: "Subtítulos",
    chapters: "Capítulos",
    chapter: "Capítulo {n}",
    position: "Posición en el capítulo",
    transcript: "Transcripción",
    beforeYouGoOn: "Antes de seguir",
    right: "Correcto.",
    showAnswer: "Ver la respuesta",
    notYet: "Todavía no.",
    tryAgain: "Intentar de nuevo",
    replay: "Ver el capítulo otra vez",
    next: "Siguiente capítulo",
    finished: "Terminaste el video.",
    watchAgain: "Verlo desde el principio",
    locked: "Se abre al responder bien el capítulo anterior.",
    keys: "Espacio reproduce o pausa. Las flechas mueven 5 segundos hacia lo que ya oíste. [ y ] cambian entre los capítulos abiertos. C muestra u oculta los subtítulos.",
  },
  en: {
    video: "Explainer video",
    summary: "{n} chapters, about {min} minutes",
    play: "Play",
    pause: "Pause",
    back: "Back 10 seconds",
    forward: "Forward 10 seconds",
    speed: "Speed",
    captions: "Captions",
    chapters: "Chapters",
    chapter: "Chapter {n}",
    position: "Position in the chapter",
    transcript: "Transcript",
    beforeYouGoOn: "Before you go on",
    right: "Right.",
    showAnswer: "Show the answer",
    notYet: "Not yet.",
    tryAgain: "Try again",
    replay: "Watch the chapter again",
    next: "Next chapter",
    finished: "You finished the video.",
    watchAgain: "Watch it from the start",
    locked: "Opens once the chapter before it is answered right.",
    keys: "Space plays or pauses. The arrows move 5 seconds within what you have heard. [ and ] move between open chapters. C shows or hides captions.",
  },
  pt: {
    video: "Vídeo explicativo",
    summary: "{n} capítulos, cerca de {min} minutos",
    play: "Reproduzir",
    pause: "Pausar",
    back: "Voltar 10 segundos",
    forward: "Avançar 10 segundos",
    speed: "Velocidade",
    captions: "Legendas",
    chapters: "Capítulos",
    chapter: "Capítulo {n}",
    position: "Posição no capítulo",
    transcript: "Transcrição",
    beforeYouGoOn: "Antes de continuar",
    right: "Certo.",
    showAnswer: "Ver a resposta",
    notYet: "Ainda não.",
    tryAgain: "Tentar de novo",
    replay: "Ver o capítulo de novo",
    next: "Próximo capítulo",
    finished: "Você terminou o vídeo.",
    watchAgain: "Ver desde o início",
    locked: "Abre quando o capítulo anterior for respondido certo.",
    keys: "Espaço reproduz ou pausa. As setas movem 5 segundos dentro do que você já ouviu. [ e ] mudam entre os capítulos abertos. C mostra ou oculta as legendas.",
  },
  fr: {
    video: "Vidéo explicative",
    summary: "{n} chapitres, environ {min} minutes",
    play: "Lire",
    pause: "Pause",
    back: "Reculer de 10 secondes",
    forward: "Avancer de 10 secondes",
    speed: "Vitesse",
    captions: "Sous-titres",
    chapters: "Chapitres",
    chapter: "Chapitre {n}",
    position: "Position dans le chapitre",
    transcript: "Transcription",
    beforeYouGoOn: "Avant de continuer",
    right: "Exact.",
    showAnswer: "Voir la réponse",
    notYet: "Pas encore.",
    tryAgain: "Réessayer",
    replay: "Revoir le chapitre",
    next: "Chapitre suivant",
    finished: "Vous avez terminé la vidéo.",
    watchAgain: "La revoir depuis le début",
    locked: "S’ouvre une fois le chapitre précédent bien répondu.",
    keys: "Espace lit ou met en pause. Les flèches déplacent de 5 secondes dans ce que vous avez entendu. [ et ] passent d’un chapitre ouvert à l’autre. C affiche ou masque les sous-titres.",
  },
  it: {
    video: "Video esplicativo",
    summary: "{n} capitoli, circa {min} minuti",
    play: "Riproduci",
    pause: "Pausa",
    back: "Indietro di 10 secondi",
    forward: "Avanti di 10 secondi",
    speed: "Velocità",
    captions: "Sottotitoli",
    chapters: "Capitoli",
    chapter: "Capitolo {n}",
    position: "Posizione nel capitolo",
    transcript: "Trascrizione",
    beforeYouGoOn: "Prima di andare avanti",
    right: "Giusto.",
    showAnswer: "Vedi la risposta",
    notYet: "Non ancora.",
    tryAgain: "Riprova",
    replay: "Rivedi il capitolo",
    next: "Capitolo successivo",
    finished: "Hai finito il video.",
    watchAgain: "Rivedilo dall'inizio",
    locked: "Si apre dopo aver risposto bene al capitolo precedente.",
    keys: "Spazio avvia o mette in pausa. Le frecce spostano di 5 secondi dentro ciò che hai ascoltato. [ e ] passano tra i capitoli aperti. C mostra o nasconde i sottotitoli.",
  },
};
