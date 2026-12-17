// JavaScript budgets on the built client (STEP 46 §2.4), gzip. Run after the build.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const CLIENT = "build/client";
const ENHANCE = `${CLIENT}/enhance`;
const MANIFEST_PREFIX = /^window\.__reactRouterManifest=/;

const manifestFile = readdirSync(`${CLIENT}/assets`).find((file) => file.startsWith("manifest-"));
if (!manifestFile) {
  throw new Error("no React Router manifest: build apps/web first");
}
const manifest = JSON.parse(
  readFileSync(`${CLIENT}/assets/${manifestFile}`, "utf8")
    .replace(MANIFEST_PREFIX, "")
    .replace(/;\s*$/, ""),
);

// The player's simulators, by the file each is built into (app/player/sims).
const SIMULATORS = [
  "piano",
  "guitar",
  "camera",
  "interest",
  "flex",
  "pie",
  "ohm",
  "equation",
  "chess",
  "wheel",
  "roleplay",
  "rhythm",
  "sequencer",
];

// A script and everything it imports, as the browser would fetch it.
const IMPORTED = /(?:from\s*|import\s*\(?\s*)["'`](\.[^"'`]+)["'`]/g;
function withImports(file, seen = new Set()) {
  if (!seen.has(file)) {
    seen.add(file);
    for (const [, path] of readFileSync(file, "utf8").matchAll(IMPORTED)) {
      withImports(join(dirname(file), path), seen);
    }
  }
  return [...seen];
}

// What a page of these routes loads: the manifest, the entry, and each route's module and imports.
function pageScripts(routeIds) {
  const paths = [`/assets/${manifestFile}`, manifest.entry.module, ...manifest.entry.imports];
  for (const id of routeIds) {
    paths.push(manifest.routes[id].module, ...manifest.routes[id].imports);
  }
  return [...new Set(paths)].map((path) => `${CLIENT}${path}`);
}

export default [
  {
    // Static CSS, one file for every surface (Platform STEP 3 §2.2). No storefront
    // script may block the first paint: e2e/storefront.spec.ts checks that.
    name: "storefront CSS",
    path: [
      `${CLIENT}/assets/*.css`,
      `!${CLIENT}/assets/lesson-*.css`,
      // The lesson sheet, named after the creator's preview now that it is its only page.
      `!${CLIENT}/assets/vista-previa-*.css`,
      `!${CLIENT}/assets/asistente-*.css`,
      `!${CLIENT}/assets/player-shell-*.css`,
      `!${CLIENT}/assets/explainer-player-*.css`,
      `!${CLIENT}/assets/inicio-*.css`,
      `!${CLIENT}/assets/perfil-*.css`,
      `!${CLIENT}/assets/mapa-*.css`,
      `!${CLIENT}/assets/comunidad-*.css`,
      `!${CLIENT}/assets/app-shell-*.css`,
      `!${CLIENT}/assets/tema-*.css`,
    ],
    limit: "20 KB",
    gzip: true,
  },
  {
    // A topic's own sheet (Platform STEP 26): the moment a locked topic offers Plus.
    name: "topic CSS",
    path: `${CLIENT}/assets/tema-*.css`,
    limit: "1 KB",
    gzip: true,
  },
  {
    // A page's own sheet, loaded on that page only, has its own budget instead of weighing on
    // every surface (Platform STEPs 21 and 22). First the route's community.
    name: "community CSS",
    path: `${CLIENT}/assets/comunidad-*.css`,
    limit: "2.5 KB",
    gzip: true,
  },
  {
    // The app's frame and the pages that gather (Platform STEP 23): loaded inside the app only.
    name: "app frame CSS",
    path: `${CLIENT}/assets/app-shell-*.css`,
    limit: "3 KB",
    gzip: true,
  },
  {
    // The same for Inicio, which holds what Mis rutas had.
    name: "Inicio CSS",
    path: `${CLIENT}/assets/inicio-*.css`,
    limit: "2 KB",
    gzip: true,
  },
  {
    // And for the profile. Measured 1.82 kB gzip on 26 November 2026, when it gained its night
    // head, each route's real shape and the assistant's steps (it was 0.76 kB as a plain form).
    name: "profile CSS",
    path: `${CLIENT}/assets/perfil-*.css`,
    limit: "2 KB",
    gzip: true,
  },
  {
    // And for a route's map: the full-screen map's own sheet, with its overlays and its card.
    // Measured 3.27 kB gzip on 7 December 2026 (the small first map was 1.5 kB).
    name: "route map CSS",
    path: `${CLIENT}/assets/mapa-*.css`,
    limit: "4 KB",
    gzip: true,
  },
  {
    // A lesson's own stylesheet, loaded only by a topic and a draft's preview. Measured 2.2 kB
    // gzip on 6 November 2026, with the creation block; the budget is about 10% above that.
    name: "lesson CSS",
    path: [`${CLIENT}/assets/lesson-*.css`, `${CLIENT}/assets/vista-previa-*.css`],
    limit: "2.5 KB",
    gzip: true,
  },
  {
    // The creator's assistant's own stylesheet (Platform STEP 10), loaded only by that page.
    name: "assistant CSS",
    path: [`${CLIENT}/assets/asistente-*.css`],
    limit: "4 KB",
    gzip: true,
  },
  {
    // The lesson player's stylesheet (Platform STEP 12), its simulators included, loaded only by
    // the player.
    name: "player CSS",
    path: [`${CLIENT}/assets/player-shell-*.css`],
    limit: "10 KB",
    gzip: true,
  },
  // Enhancement JavaScript, loaded after the first paint (ADR 0008). three.js only here.
  {
    name: "landing enhancement, three.js included",
    path: withImports(`${ENHANCE}/landing.js`),
    limit: "190 KB",
    gzip: true,
  },
  // Any other page's script, each on its own.
  ...readdirSync(ENHANCE)
    .filter((file) => file.endsWith(".js") && file !== "landing.js")
    .map((file) => ({
      name: `storefront enhancement: ${file}`,
      path: withImports(`${ENHANCE}/${file}`),
      limit: "15 KB",
      gzip: true,
    })),
  {
    // The assistant's page without its map: the conversation works before the map loads. Its
    // words come with the page in one language: 129.1 KB on 11 Dec 2026, from 131.0.
    name: "app entry + assistant",
    path: pageScripts(["root", "routes/asistente"]),
    limit: "133 KB",
    gzip: true,
  },
  {
    // The assistant's map, three.js included, fetched after the page works (Platform STEP 10).
    name: "assistant map, three.js included",
    path: readdirSync(`${CLIENT}/assets`)
      .filter((file) => file.startsWith("studio-map-") && file.endsWith(".js"))
      .flatMap((file) => withImports(`${CLIENT}/assets/${file}`)),
    limit: "170 KB",
    gzip: true,
  },
  {
    name: "app entry + creator hub",
    path: pageScripts(["root", "routes/creador"]),
    // Measured 128.87 kB gzip on 5 November 2026, when the hub replaced a placeholder. Its words
    // come with the page in one language since 11 Dec 2026: 129.5 KB, from 136.2.
    limit: "133 KB",
    gzip: true,
  },
  {
    // The lesson player without its simulators (Platform STEP 12). Its words, and the lesson
    // blocks' it draws with, come with the topic's data in the learner's language only:
    // 137.7 KB on 11 Dec 2026, from 147.1.
    name: "app entry + player",
    path: pageScripts(["root", "routes/tema"]),
    limit: "142 KB",
    gzip: true,
  },
  {
    // A topic to read (Mis rutas, one route). Its words, and the frame's, come with the page in
    // one language: 130.1 KB on 11 Dec 2026, from 135.5.
    name: "app entry + lesson",
    path: pageScripts(["root", "routes/seguir"]),
    limit: "133 KB",
    gzip: true,
  },
  {
    // Signing in, the first page of every account. Its words come with the page in one
    // language: 123.7 KB on 11 Dec 2026, from 128.7.
    name: "app entry + sign-in",
    path: pageScripts(["root", "routes/sign-in"]),
    limit: "127 KB",
    gzip: true,
  },
  {
    // Inicio (once Mis rutas), profile and community take their words from their loaders in one language
    // since 11 Dec 2026: 128.6, 128.7 and 126.4 KB, from 132.2, 135.6 and 129.8. On 17 Dec 2026
    // Inicio took in Mis rutas (its route lines and update notices beside the questions and the
    // notices): 131.9 KB, against 128.6 for Mis rutas alone, so 133 KB.
    name: "app entry + Inicio",
    path: pageScripts(["root", "routes/inicio"]),
    limit: "133 KB",
    gzip: true,
  },
  {
    name: "app entry + profile",
    path: pageScripts(["root", "routes/perfil"]),
    limit: "131 KB",
    gzip: true,
  },
  {
    name: "app entry + community",
    path: pageScripts(["root", "routes/comunidad"]),
    limit: "129 KB",
    gzip: true,
  },
  {
    // The tutor's panel, its words and its styles: fetched after the lesson is on screen.
    name: "tutor panel",
    path: readdirSync(`${CLIENT}/assets`)
      .filter((file) => file.startsWith("tutor-panel-"))
      .map((file) => `${CLIENT}/assets/${file}`),
    limit: "4 KB",
    gzip: true,
  },
  {
    // An explainer's player, its eight pieces and its styles (Platform STEP 24): fetched only by a
    // topic that has one, after the poster and the transcript are on screen.
    name: "explainer player",
    path: readdirSync(`${CLIENT}/assets`)
      .filter((file) => file.startsWith("explainer-player-"))
      .map((file) => `${CLIENT}/assets/${file}`),
    limit: "12 KB",
    gzip: true,
  },
  // Each simulator is its own chunk, fetched when a topic reaches it (Platform STEP 12).
  ...SIMULATORS.map((name) => ({
    name: `simulator: ${name}`,
    path: readdirSync(`${CLIENT}/assets`)
      .filter((file) => file.startsWith(`${name}-`) && file.endsWith(".js"))
      .map((file) => `${CLIENT}/assets/${file}`),
    limit: "15 KB",
    gzip: true,
  })),
];
