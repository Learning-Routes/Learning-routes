import { index, layout, type RouteConfig, route } from "@react-router/dev/routes";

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
  // A draft's topic in the student's player, to try before publishing.
  route("creador/rutas/:routeId/practica/:n", "routes/practica.tsx"),
  // Old addresses of a learner's route (Platform STEP 25): each answers 301 to the new one.
  route("mis-rutas/:enrollmentId/mapa", "routes/mapa.tsx"),
  // A route's map and topics, by the route's address: /es/rutas/<route>/aprender[/n] renders these
  // (workers/addresses.ts). The map is a place of its own, full screen, like a lesson.
  route("_aprender/:lang/:space/:route", "routes/mapa.tsx", { id: "aprender-mapa" }),
  route("_aprender/:lang/:space/:route/:n", "routes/tema.tsx", { id: "aprender-tema" }),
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
  route("_creador/:slug", "routes/storefront/creator-page.tsx"),
  route("_creador/:slug/:routeSlug", "routes/storefront/route-page.tsx"),
  route(":lang", "routes/storefront/home.tsx"),
  route(":lang/explorar", "routes/moved.ts", { id: "moved-catalog" }),
] satisfies RouteConfig;
