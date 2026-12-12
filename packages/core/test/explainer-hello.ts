// "Hello y goodbye", English Unlimited's first explainer (Platform STEP 24 §6): the fixture the
// format, the player and the route's first lesson share. Narration in Spanish, English inside it.

import type { Explainer } from "../src/content/explainer";

export const helloExplainer: Explainer = {
  chapters: [
    {
      title: { es: "Saludar según la hora" },
      goal: { es: "Elegir el saludo que va con cada momento del día." },
      beats: [
        {
          piece: {
            kind: "title",
            heading: { es: "Saludar en inglés" },
            line: { es: "Cuatro expresiones para casi todo el día" },
          },
          say: {
            es: "En este capítulo vas a aprender a saludar en inglés según la hora del día. [1]Con cuatro expresiones cubres casi cualquier momento.",
          },
        },
        {
          piece: { kind: "phrase", words: "Hello", sound: "he-*LOU*", meaning: { es: "Hola" } },
          say: {
            es: "La primera es Hello. Se pronuncia con fuerza al final: [1]he-lóu. Significa [2]hola, y sirve a cualquier hora y con cualquier persona.",
          },
        },
        {
          piece: {
            kind: "timeline",
            items: [
              { words: "Good morning", note: { es: "Por la mañana, hasta mediodía" } },
              { words: "Good afternoon", note: { es: "Desde mediodía hasta que oscurece" } },
              { words: "Good evening", note: { es: "Al llegar a un lugar de noche" } },
            ],
          },
          say: {
            es: "Para ser más precisos, se saluda según la hora. [1]Good morning, por la mañana. [2]Good afternoon, desde mediodía hasta que empieza a oscurecer. [3]Good evening, cuando llegas a un lugar de noche.",
          },
        },
        {
          piece: {
            kind: "compare",
            a: {
              tag: { es: "Al llegar" },
              words: "Good evening",
              note: { es: "Buenas noches, para saludar" },
            },
            b: {
              tag: { es: "Al irte" },
              words: "Good night",
              note: { es: "Buenas noches, para despedirte" },
            },
          },
          say: {
            es: "Ojo con la noche. En español dices buenas noches al llegar y al irte, pero en inglés son dos frases. [1]Good evening es para saludar. [2]Good night es solo para despedirte o ir a dormir.",
          },
        },
        {
          piece: {
            kind: "mistake",
            wrong: "Good night!",
            context: { es: "Entras a una cena a las ocho" },
            right: "Good evening!",
            why: { es: "Good night cierra la conversación; no la abre." },
          },
          say: {
            es: "Imagina que entras a una cena a las ocho y dices Good night. [1]Suena a que ya te vas. [2]Lo correcto es Good evening. [3]Good night cierra la conversación; no la abre.",
          },
        },
        {
          piece: {
            kind: "list",
            items: [
              { words: "Hi", note: { es: "Un hola relajado" } },
              { words: "Hey", note: { es: "Aún más informal, entre amigos" } },
              { words: "Morning", note: { es: "Forma corta de good morning" } },
            ],
          },
          say: {
            es: "Con amigos se usan formas más cortas. [1]Hi es un hola relajado. [2]Hey es aún más informal. [3]Y muchas personas dicen solo Morning en lugar de good morning.",
          },
        },
      ],
      check: {
        prompt: { es: "Llegas a una fiesta a las nueve de la noche. ¿Qué dices al entrar?" },
        options: ["Good night!", "Good evening!", "Good afternoon!"],
        answer: 1,
        why: { es: "Good evening saluda al llegar de noche; good night es para despedirte." },
      },
    },
    {
      title: { es: "Presentarte" },
      goal: { es: "Decir tu nombre y preguntar el de la otra persona." },
      beats: [
        {
          piece: {
            kind: "title",
            heading: { es: "Presentarte" },
            line: { es: "Tu nombre, y cómo preguntar el del otro" },
          },
          say: {
            es: "Ya sabes saludar. Ahora vas a decir quién eres [1]y a preguntar el nombre de la otra persona.",
          },
        },
        {
          piece: {
            kind: "pattern",
            rows: [
              { cells: ["I", "am"], note: { es: "yo soy" } },
              { cells: ["you", "are"], note: { es: "tú eres" } },
              { cells: ["he / she", "is"], note: { es: "él / ella es" } },
            ],
            short: "I'm, you're, he's, she's",
          },
          say: {
            es: "Para presentarte usas el verbo to be. [1]I am, yo soy. [2]You are, tú eres. [3]He is o she is, él o ella es. [4]Al hablar casi siempre se juntan: I'm, you're, she's.",
          },
        },
        {
          piece: {
            kind: "phrase",
            words: "My name is Ana.",
            sound: "mai *NEIM* is",
            meaning: { es: "Me llamo Ana" },
          },
          say: {
            es: "La forma más común de decir tu nombre es My name is Ana, con tu nombre al final. [1]Se dice mai néim is. [2]Palabra por palabra, mi nombre es Ana.",
          },
        },
        {
          piece: {
            kind: "compare",
            a: { tag: { es: "Natural" }, words: "I'm Ana.", note: { es: "Soy Ana" } },
            b: {
              tag: { es: "Más formal" },
              words: "My name is Ana.",
              note: { es: "Me llamo Ana" },
            },
          },
          say: {
            es: "Las dos formas están bien. [1]I'm Ana suena natural, como soy Ana. [2]My name is Ana es un poco más formal, como me llamo Ana.",
          },
        },
        {
          piece: {
            kind: "dialogue",
            people: ["Emma", "Leo"],
            lines: [
              {
                by: "Emma",
                words: "Hi! I'm Emma. What's your name?",
                meaning: { es: "¡Hola! Soy Emma. ¿Cómo te llamas?" },
              },
              { by: "Leo", words: "Hi, Emma. I'm Leo.", meaning: { es: "Hola, Emma. Soy Leo." } },
              { by: "Emma", words: "Nice to meet you, Leo.", meaning: { es: "Mucho gusto, Leo." } },
              { by: "Leo", words: "Nice to meet you too.", meaning: { es: "Igualmente." } },
            ],
          },
          say: {
            es: "Escucha a Emma y a Leo. [1]Hi! I'm Emma. What's your name? [2]Hi, Emma. I'm Leo. [3]Nice to meet you, Leo. [4]Nice to meet you too.",
          },
        },
        {
          piece: {
            kind: "list",
            items: [
              { words: "What's your name?", note: { es: "¿Cómo te llamas?" } },
              { words: "Nice to meet you.", note: { es: "Mucho gusto" } },
              { words: "Nice to meet you too.", note: { es: "Igualmente" } },
            ],
          },
          say: {
            es: "Tres frases que acabas de oír. [1]What's your name?, para preguntar el nombre. [2]Nice to meet you, mucho gusto. [3]Y para responder, Nice to meet you too.",
          },
        },
      ],
      check: {
        prompt: { es: "Alguien te dice «Nice to meet you». ¿Qué respondes?" },
        options: ["Nice to meet you too.", "My name is too.", "Good night."],
        answer: 0,
        why: { es: "Nice to meet you too devuelve el mucho gusto: igualmente." },
      },
    },
    {
      title: { es: "Despedirte" },
      goal: { es: "Despedirte según con quién hablas y cuándo lo vuelves a ver." },
      beats: [
        {
          piece: {
            kind: "title",
            heading: { es: "Despedirte" },
            line: { es: "Del más formal al más relajado" },
          },
          say: {
            es: "Toda conversación termina. [1]Vamos a ver cómo despedirte sin sonar raro, del adiós más formal al más relajado.",
          },
        },
        {
          piece: { kind: "phrase", words: "Goodbye", sound: "gud-*BAI*", meaning: { es: "Adiós" } },
          say: {
            es: "La despedida clásica es Goodbye. [1]Se dice gud-bái. [2]Significa adiós, y suena un poco formal o definitiva, como cuando no sabes si volverás a ver a alguien.",
          },
        },
        {
          piece: {
            kind: "list",
            items: [
              { words: "Bye", note: { es: "Adiós, corto y normal" } },
              { words: "See you", note: { es: "Nos vemos" } },
              { words: "See you later", note: { es: "Hasta luego" } },
              { words: "See you tomorrow", note: { es: "Hasta mañana" } },
            ],
          },
          say: {
            es: "En el día a día se usan formas más cortas. [1]Bye, adiós. [2]See you, nos vemos. [3]See you later, hasta luego. [4]See you tomorrow, hasta mañana.",
          },
        },
        {
          piece: {
            kind: "dialogue",
            people: ["Emma", "Leo"],
            lines: [
              {
                by: "Emma",
                words: "I have to go. Bye, Leo!",
                meaning: { es: "Me tengo que ir. ¡Adiós, Leo!" },
              },
              {
                by: "Leo",
                words: "Bye, Emma! See you tomorrow.",
                meaning: { es: "¡Adiós, Emma! Hasta mañana." },
              },
              { by: "Emma", words: "See you!", meaning: { es: "¡Nos vemos!" } },
            ],
          },
          say: {
            es: "Así se despiden Emma y Leo después de clase. [1]I have to go. Bye, Leo! [2]Bye, Emma! See you tomorrow. [3]See you!",
          },
        },
        {
          piece: {
            kind: "mistake",
            wrong: "Good evening!",
            context: { es: "Te vas de una fiesta a las diez de la noche" },
            right: "Good night!",
            why: { es: "Good evening abre la conversación; good night la cierra." },
          },
          say: {
            es: "Al revés también falla. Si te vas a las diez de la noche y dices Good evening, [1]parece que acabas de llegar. [2]Para irte de noche, Good night. [3]Good evening abre; good night cierra.",
          },
        },
      ],
      check: {
        prompt: { es: "Te despides de un compañero al que verás mañana. ¿Qué es lo más natural?" },
        options: ["See you tomorrow!", "Good evening!", "Nice to meet you."],
        answer: 0,
        why: { es: "See you tomorrow dice que lo verás mañana; las otras saludan o presentan." },
      },
    },
    {
      title: { es: "Todo junto" },
      goal: { es: "Seguir una conversación entera, del saludo a la despedida." },
      beats: [
        {
          piece: {
            kind: "title",
            heading: { es: "Todo junto" },
            line: { es: "Una conversación de principio a fin" },
          },
          say: {
            es: "Ahora vas a oír todo lo que aprendiste en una sola conversación. [1]Fíjate en cómo empieza y en cómo termina.",
          },
        },
        {
          piece: {
            kind: "dialogue",
            people: ["Leo", "Emma"],
            lines: [
              {
                by: "Leo",
                words: "Good morning! I'm Leo.",
                meaning: { es: "¡Buenos días! Soy Leo." },
              },
              {
                by: "Emma",
                words: "Good morning, Leo. My name is Emma.",
                meaning: { es: "Buenos días, Leo. Me llamo Emma." },
              },
              {
                by: "Leo",
                words: "Nice to meet you, Emma.",
                meaning: { es: "Mucho gusto, Emma." },
              },
              { by: "Emma", words: "Nice to meet you too.", meaning: { es: "Igualmente." } },
            ],
          },
          say: {
            es: "Es por la mañana. [1]Good morning! I'm Leo. [2]Good morning, Leo. My name is Emma. [3]Nice to meet you, Emma. [4]Nice to meet you too.",
          },
        },
        {
          piece: {
            kind: "dialogue",
            people: ["Leo", "Emma"],
            lines: [
              {
                by: "Leo",
                words: "I have to go. Goodbye!",
                meaning: { es: "Me tengo que ir. ¡Adiós!" },
              },
              {
                by: "Emma",
                words: "Bye, Leo! See you later.",
                meaning: { es: "¡Adiós, Leo! Hasta luego." },
              },
              { by: "Leo", words: "See you!", meaning: { es: "¡Nos vemos!" } },
            ],
          },
          say: {
            es: "Unos minutos después, Leo se va. [1]I have to go. Goodbye! [2]Bye, Leo! See you later. [3]See you!",
          },
        },
        {
          piece: {
            kind: "list",
            items: [
              { words: "Good morning", note: { es: "Saludar según la hora" } },
              { words: "I'm Leo", note: { es: "Presentarte" } },
              { words: "Nice to meet you", note: { es: "Al conocer a alguien" } },
              { words: "See you later", note: { es: "Despedirte" } },
            ],
          },
          say: {
            es: "Repasemos las piezas. [1]Good morning, para saludar según la hora. [2]I'm Leo, para presentarte. [3]Nice to meet you, al conocer a alguien. [4]Y See you later, para despedirte.",
          },
        },
        {
          piece: {
            kind: "title",
            heading: { es: "Tu turno" },
            line: { es: "Repite la conversación en voz alta" },
          },
          say: {
            es: "Antes de seguir, repite la conversación en voz alta, primero como Leo y luego como Emma. [1]Después vienen los ejercicios.",
          },
        },
      ],
      check: {
        prompt: { es: "¿Cuál es el orden natural de una conversación?" },
        options: [
          { es: "Good morning, luego Nice to meet you, luego See you later" },
          { es: "See you later, luego Good morning, luego Nice to meet you" },
          { es: "Nice to meet you, luego Good night, luego Hello" },
        ],
        answer: 0,
        why: { es: "Primero se saluda, luego se conoce a la persona y al final se despide." },
      },
    },
  ],
};
