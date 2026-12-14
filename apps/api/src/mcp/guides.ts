import { routeDocumentJsonSchema } from "@learning-routes/core/content/route-document";
import type { McpServer } from "@modelcontextprotocol/server";

// What a model reads before writing a route (Platform STEP 5 §4), in Spanish and English. The
// example is invented. The JSON Schema comes from core's rules, so it cannot drift from them.

const EXAMPLE = `{
  "slug": "pan-de-masa-madre",
  "title": { "es": "Pan de masa madre" },
  "description": { "es": "De la primera masa madre al primer pan." },
  "source_locale": "es",
  "topic": "otros",
  "level": "inicial",
  "modules": [
    {
      "title": { "es": "La masa madre" },
      "lessons": [
        {
          "title": { "es": "Qué necesitas" },
          "blocks": [
            { "type": "concept", "body": { "es": "Solo harina, agua y una semana." } },
            {
              "type": "check",
              "question": { "es": "¿Qué alimenta la masa madre?" },
              "options": [
                { "label": { "es": "La harina" }, "correct": true },
                { "label": { "es": "La sal" }, "correct": false }
              ]
            }
          ]
        }
      ]
    }
  ]
}`;

const GUIDE = `# Cómo escribir una ruta

Una ruta tiene módulos, cada módulo tiene lecciones y cada lección tiene bloques. import_route recibe la ruta entera en un solo documento y escribe todo o nada. Crea un borrador que nadie ve hasta que alguien lo publica con publish_route.

- Cada texto va por idioma: {"es": "Hola"}. El título necesita el idioma de source_locale.
- Hasta 30 módulos, 300 lecciones y 5000 bloques por ruta.
- Los enlaces y los medios solo pueden ser https. Un medio se indica con su dirección; para guardarlo aquí, usa upload_asset.
- Los campos desconocidos se descartan.
- El precio se pone en la aplicación, nunca aquí.
- Si algo está mal, no se escribe nada y la respuesta da cada problema con su ruta, como modules[1].lessons[3].blocks[0].

Para reemplazar un borrador, pasa route_id y el draft_revision que leíste con get_route.

Para corregir un solo bloque, usa replace_block con el bloque entero y el mismo tipo; para quitarlo, remove_block. No añadas una copia corregida al lado.

## Lo que el creador ya hizo llega tal cual

- Un curso escrito: upload_document, con sus palabras tal cual.
- Una creación interactiva, como un piano, un juego o un simulador en un solo archivo HTML: upload_creation, tal cual, hasta 2 MB. Nunca la reconstruyas, la acortes ni la reescribas, ni ofrezcas rehacerla.
- Aquí corre en su propia caja. No puede pedir datos a internet, guardar datos en el navegador, abrir ventanas ni mostrar alert, confirm o prompt. Puede cargar bibliotecas de cdnjs.cloudflare.com, cdn.jsdelivr.net y unpkg.com, y fuentes de Google Fonts. upload_creation dice qué no podrá hacer.
- Dale su forma con shape: wide (16:9), standard (4:3, la de siempre), square (1:1) o tall (3:4), según cómo esté diseñada.
- Cuando el estudiante la termina, la creación puede avisar con parent.postMessage({ type: "lr:done" }, "*"). La lección dice "Lo terminaste". Cualquier otro mensaje se ignora. Agrégalo solo si el creador lo pide: es la única línea que se puede sumar a su archivo.
- Imágenes, sonido y video: upload_asset, en base64 o desde una dirección https. Usa la dirección que devuelve en image_url, audio_url o video_url, o dentro de una creación.

## Videos explicativos

Un bloque {"type": "motion", "scene": "explainer", "data": {...}} es un video largo que la página dibuja y anima al ritmo de una voz grabada. Úsalo para explicar, no para decorar: capítulos de 1 a 3 minutos, cada uno con una pregunta al final.

- data.chapters: de 1 a 8 capítulos, cada uno con title, goal, beats (2 a 14) y check (prompt, options de 2 a 4, answer contando desde 0, why).
- Cada beat tiene una pieza en pantalla (piece) y lo que dice la voz (say), de hasta 45 palabras.
- Piezas: title, phrase (words, sound, meaning), timeline (items), compare (a, b), dialogue (people, lines), mistake (wrong, context, right, why), pattern (rows de cells, short), list (items). Combina la mayoría en cada video.
- Las palabras del idioma que se enseña van tal cual (words) y la voz las dice todas. [1], [2]… dentro de say marcan la palabra en la que la pieza muestra su siguiente parte.

# How to write a route

A route has modules, each module has lessons and each lesson has blocks. import_route takes the whole route in one document and writes all of it or nothing. It makes a draft nobody sees until someone publishes it with publish_route.

- Every text is by locale: {"en": "Hello"}. The title needs the locale in source_locale.
- Up to 30 modules, 300 lessons and 5000 blocks in a route.
- Links and media must be https. Media is given by its address; to keep it here, use upload_asset.
- Unknown fields are dropped.
- A price is set in the app, never here.
- If anything is wrong, nothing is written, and the answer names each problem with its path, like modules[1].lessons[3].blocks[0].

To replace a draft, pass route_id and the draft_revision you read with get_route.

To fix one block, use replace_block with the whole block and the same type; to take it out, remove_block. Never add a corrected copy beside it.

## What the creator already made arrives as it is

- A written course: upload_document, with their words as they are.
- An interactive creation, like a piano, a game or a simulator in one HTML file: upload_creation, as it is, up to 2 MB. Never rebuild, shorten or rewrite it, and never offer to remake it.
- Here it runs in its own box. It cannot reach the internet, save data in the browser, open windows or show alert, confirm or prompt. It can load libraries from cdnjs.cloudflare.com, cdn.jsdelivr.net and unpkg.com, and fonts from Google Fonts. upload_creation says what it will not be able to do.
- Give it its shape: wide (16:9), standard (4:3, the default), square (1:1) or tall (3:4), from how it is laid out.
- When the student finishes it, the creation can say so with parent.postMessage({ type: "lr:done" }, "*"). The lesson then shows "Lo terminaste". Any other message is ignored. Add it only if the creator asks: it is the one line their file may gain.
- Images, sound and video: upload_asset, in base64 or from an https address. Use the address it returns in image_url, audio_url or video_url, or inside a creation.

## Explainer videos

A block {"type": "motion", "scene": "explainer", "data": {...}} is a long video the page draws and animates in time with a recorded voice. Use it to explain, not to decorate: chapters of 1 to 3 minutes, each ending in a question.

- data.chapters: 1 to 8 chapters, each with title, goal, beats (2 to 14) and check (prompt, options 2 to 4, answer counting from 0, why).
- Each beat has a piece on screen (piece) and what the voice says (say), up to 45 words.
- Pieces: title, phrase (words, sound, meaning), timeline (items), compare (a, b), dialogue (people, lines), mistake (wrong, context, right, why), pattern (rows of cells, short), list (items). Combine most of them in each video.
- Words in the language being taught are written as they are (words) and the voice says every one. [1], [2]… inside say mark the word where the piece shows its next part.

# Example

\`\`\`json
${EXAMPLE}
\`\`\`

The full format is the JSON Schema at learning-routes://schemas/route-document.

Un beat de un video explicativo / a beat of an explainer:

\`\`\`json
{ "piece": { "kind": "phrase", "words": "Good morning", "sound": "gud *MOR*-ning", "meaning": { "es": "Buenos días" } },
  "say": { "es": "Por la mañana dices Good morning. [1]Se dice gud mórning. [2]Significa buenos días." } }
\`\`\`
`;

/** The same guide, for a client that reads tools and not resources. */
export const routeFormat = () => ({ guide: GUIDE, json_schema: routeDocumentJsonSchema() });

export function registerGuides(server: McpServer) {
  server.registerResource(
    "route-format",
    "learning-routes://guides/route-format",
    {
      title: "How to write a route",
      description: "The route document's format, in Spanish and English, with an example.",
      mimeType: "text/markdown",
    },
    (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: GUIDE }] }),
  );
  server.registerResource(
    "route-document-schema",
    "learning-routes://schemas/route-document",
    {
      title: "The route document's JSON Schema",
      description: "JSON Schema 2020-12 for import_route's document.",
      mimeType: "application/schema+json",
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/schema+json",
          text: JSON.stringify(routeDocumentJsonSchema()),
        },
      ],
    }),
  );
}
