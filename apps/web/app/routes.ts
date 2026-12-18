import { PATH_WORDS } from "@learning-routes/core/paths";
import { index, layout, type RouteConfig, route } from "@react-router/dev/routes";

// A route's map and topics live at its public address, /es/rutas/<route>/aprender[/n], in the
// server and in the browser alike: these pages hydrate, so the browser's router must know the
// same address the server rendered (Platform STEP 25). One set per pair of words: es and pt share
// "aprender" but not "rutas". A route of the platform's own is named without its space.
const learnPages = [
  ...new Map(
    Object.values(PATH_WORDS).map((words) => [`${words.routes}/${words.learn}`, words]),
  ).values(),
].flatMap(({ routes: at, learn }) => [
  route(`:lang/${at}/:route/${learn}`, "routes/mapa.tsx", { id: `mapa-${at}` }),
  route(`:lang/${at}/:route/${learn}/:n`, "routes/tema.tsx", { id: `tema-${at}` }),
  route(`:lang/${at}/:space/:route/${learn}`, "routes/mapa.tsx", { id: `mapa-creador-${at}` }),
  route(`:lang/${at}/:space/:route/${learn}/:n`, "routes/tema.tsx", { id: `tema-creador-${at}` }),
]);

export default [
  index("routes/locale-redirect.tsx"),
  // The signed-in app: every page inside one frame, with the same side panel (STEP 23).
  layout("routes/app-shell.tsx", [
    route("inicio", "routes/inicio.tsx"),
    route("comunidad", "routes/comunidad.tsx"),
    route("comunidad/:enrollmentId", "routes/comunidad-ruta.tsx"),
    route("avisos", "routes/avisos.tsx"),
    route("perfil", "routes/perfil.tsx"),
    route("creador", "routes/creador.tsx"),
    route("creador/asistente", "routes/asistente.tsx"),
    route("creador/pagina", "routes/creador-pagina.tsx"),
    route("creador/conecta", "routes/conecta.tsx"),
    route("creador/conexiones", "routes/conexiones.tsx"),
    route("creador/rutas/:routeId/vista-previa", "routes/vista-previa.tsx"),
    route("empezar", "routes/empezar.tsx"),
    route("mis-rutas", "routes/mis-rutas.tsx"),
    route("mis-rutas/:enrollmentId", "routes/seguir.tsx"),
    route("ser-creador", "routes/ser-creador.tsx"),
    route("admin", "routes/admin.tsx"),
    route("admin/crear-espacio", "routes/admin-create-space.tsx"),
    route("conectar", "routes/conectar.tsx"),
  ]),
  route("studio/_design", "routes/design.tsx"),
  route("mis-rutas/:enrollmentId/tema/:n", "routes/tema.tsx"),
  // The day's review of one route, in the player like a topic.
  route("repaso/:enrollmentId", "routes/repaso.tsx"),
  // A draft's topic in the student's player, to try before publishing.
  route("creador/rutas/:routeId/practica/:n", "routes/practica.tsx"),
  // Old addresses of a learner's route (Platform STEP 25): each answers 301 to the new one.
  route("mis-rutas/:enrollmentId/mapa", "routes/mapa.tsx"),
  // The map is a place of its own, full screen, like a lesson.
  ...learnPages,
  route("invitacion", "routes/invitacion.tsx"),
  route("salir", "routes/salir.ts"),
  // Addresses that moved: each one answers 301.
  route("studio", "routes/moved.ts", { id: "moved-studio" }),
  route("quiero-ensenar", "routes/moved.ts", { id: "moved-teach" }),
  route("ensenar/conexiones", "routes/moved.ts", { id: "moved-connections" }),
  route("ensenar/conecta", "routes/moved.ts", { id: "moved-connect" }),
  route("sign-in", "routes/sign-in.tsx"),
  route("sign-in/confirm", "routes/sign-in-confirm.tsx"),
  route("explorar", "routes/catalog-redirect.tsx"),
  route("_brand/:file", "routes/brand-css.ts"),
  route("sitemap.xml", "routes/storefront/sitemap.ts", { id: "platform-sitemap" }),
  // What the public route addresses render from (workers/addresses.ts); nobody asks for these
  // directly.
  route("_catalogo/:lang", "routes/storefront/catalog.tsx"),
  route("_creador/:lang/:slug", "routes/storefront/creator-page.tsx"),
  route("_creador/:lang/:slug/:routeSlug", "routes/storefront/route-page.tsx"),
  route(":lang", "routes/storefront/home.tsx"),
  route(":lang/explorar", "routes/moved.ts", { id: "moved-catalog" }),
] satisfies RouteConfig;
