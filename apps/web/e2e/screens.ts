import { expect, type Page } from "@playwright/test";
import {
  authorizeUrl,
  makeOperator,
  makeTeacher,
  newAddress,
  OAUTH_REDIRECT,
  seedOAuthClient,
  signInContext,
  stubTurnstile,
} from "./session";

// Every designed screen, for the visual, accessibility and motion checks (Platform
// STEP 3 §5). The API is a stand-in, with fixture data only. Port 4174 is the local
// origin, where the components page exists.

export const DEV = "http://localhost:4174";
const EMAIL = "lector@example.com";
const MASKED = "le•••@example.com";

/** A creator's page, at its public address under the language (Platform STEP 25). */
export const creatorPage = (slug: string) => `${DEV}/es/rutas/${slug}`;
/** A creator's old host, which now moves to that page. The browser resolves [slug].localhost. */
export const oldCreatorHost = (slug: string) => `http://${slug}.localhost:4174`;

const PORTUGUESE = `${creatorPage("mariana-ortega")}/portugues-para-viajar`;
// No other test writes in this route's community, so its feed is the same on every run.
const GUITAR = `${creatorPage("andres-mora")}/guitarra-desde-cero`;

/** Enrolls as a new person, through the route's own button: leaves them on Mis rutas. */
async function enrolled(page: Page, route = PORTUGUESE, who = "estudia") {
  await signInContext(page.context(), newAddress(who));
  await page.goto(route);
  await page.getByRole("link", { name: "Empezar gratis" }).click();
  await page.getByRole("heading", { name: "Mis rutas" }).waitFor();
}

/** An action through the API, as the page's own session. */
async function act(page: Page, name: string, input: object) {
  const answer = await page.request.post(`${DEV}/api/a/${name}`, {
    headers: { origin: DEV },
    data: input,
  });
  return ((await answer.json()) as { output: Record<string, unknown> }).output;
}

/** Someone asks in Portugués para viajar and someone else answers: one unread notice. */
async function replied(page: Page) {
  await enrolled(page, PORTUGUESE, "avisos");
  const { enrollments } = (await act(page, "enrollment.list", {})) as {
    enrollments: { routeId: string }[];
  };
  const routeId = enrollments[0]?.routeId ?? "";
  const { id: postId } = (await act(page, "community.post", {
    routeId,
    kind: "question",
    body: "¿Cómo se dice «la cuenta, por favor»?",
  })) as { id: string };
  const other = await page.context().browser()?.newContext({ locale: "es-ES" });
  if (!other) {
    throw new Error("no browser for the second person");
  }
  const theirs = await other.newPage();
  await enrolled(theirs, PORTUGUESE, "responde");
  await act(theirs, "community.reply", { routeId, postId, body: "«A conta, por favor»." });
  await other.close();
}

/** A teacher, signed in, on the assistant's question. */
async function askedToConnect(page: Page) {
  seedOAuthClient();
  const email = newAddress("ensena");
  await signInContext(page.context(), email);
  makeTeacher(email);
  // The authorize address passes through three local Workers; now and then the dev server drops
  // that connection and answers with its own error page. Asking again is what a person would do.
  await expect(async () => {
    await page.goto(authorizeUrl());
    await expect(page.locator(".connect-actions")).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 25_000 });
}

export const SCREENS: Record<string, (page: Page) => Promise<unknown>> = {
  "connect-consent": askedToConnect,
  connections: async (page) => {
    await askedToConnect(page);
    await page.route(`${OAUTH_REDIRECT}**`, (route) =>
      route.fulfill({ contentType: "text/plain", body: "ok" }),
    );
    await page.getByRole("button", { name: "Permitir", exact: true }).click();
    await page.waitForURL(`${OAUTH_REDIRECT}**`);
    await page.goto(`${DEV}/creador/conexiones`);
    await page.getByRole("heading", { name: "Conexiones" }).waitFor();
  },
  "connect-assistant": async (page) => {
    const email = newAddress("ensena");
    await signInContext(page.context(), email);
    makeTeacher(email);
    await page.goto(`${DEV}/creador/conecta`);
    await page.getByRole("heading", { name: "Conecta tu asistente" }).waitFor();
  },
  "creator-hub": async (page) => {
    const email = newAddress("ensena");
    await signInContext(page.context(), email);
    makeTeacher(email);
    await page.goto(`${DEV}/creador`);
    await page.getByRole("heading", { name: "Enseñar", exact: true }).waitFor();
  },
  "invitation-unknown": async (page) => {
    await page.goto(`${DEV}/invitacion#token=not-a-real-token-not-a-real-token`);
    await page.locator('[data-invitation="unknown"]').waitFor();
  },
  "not-found": (page) => page.goto(`${DEV}/es/rutas/no-existe/esto`),
  // The map where WebGL exists, once it has settled.
  landing: async (page) => {
    await page.goto(`${DEV}/es#mapa`);
    await page.locator(".lp-journey[data-stage]").waitFor({ state: "attached" });
  },
  // Without WebGL, the panels stack as text.
  "landing-no-webgl": async (page) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
      Reflect.deleteProperty(window, "OffscreenCanvas");
    });
    await page.goto(`${DEV}/es`);
    await page.locator('.lp-journey[data-stage="static"]').waitFor({ state: "attached" });
  },
  catalog: (page) => page.goto(`${DEV}/es/rutas`),
  "creator-page": (page) => page.goto(creatorPage("mariana-ortega")),
  "route-page": (page) => page.goto(`${creatorPage("mariana-ortega")}/portugues-para-viajar`),
  "start-sign-in": async (page) => {
    await page.goto(`${creatorPage("mariana-ortega")}/portugues-para-viajar`);
    await page.getByRole("link", { name: "Empezar gratis" }).click();
    await page.getByRole("heading", { name: "Vas a empezar Portugués para viajar" }).waitFor();
  },
  "start-unavailable": (page) => page.goto(`${DEV}/empezar?ruta=nonsense`),
  "my-routes-empty": async (page) => {
    await signInContext(page.context(), newAddress("vacio"));
    await page.goto(`${DEV}/mis-rutas`);
  },
  "my-routes": (page) => enrolled(page),
  "route-map": async (page) => {
    await enrolled(page, PORTUGUESE, "mapa");
    await page.getByRole("link", { name: "Mapa" }).first().click();
    await page.locator(".jm.is-live .jm-terrain path").first().waitFor({ state: "attached" });
  },
  // The one frame (Platform STEP 23). Invented people only.
  inicio: async (page) => {
    await enrolled(page, GUITAR, "inicio");
    await page.goto(`${DEV}/inicio`);
    await page.locator("#hub-hero-title").waitFor();
  },
  comunidad: async (page) => {
    await enrolled(page, GUITAR, "comunidad");
    await page.goto(`${DEV}/comunidad`);
    await page.locator("#hub-rooms").waitFor();
  },
  avisos: async (page) => {
    await replied(page);
    await page.goto(`${DEV}/avisos`);
    await page.locator(".hub-notice.is-new").waitFor();
  },
  // Whoever teaches sees everything a profile can hold: progress, their space and the assistant.
  profile: async (page) => {
    const email = newAddress("perfil");
    await signInContext(page.context(), email);
    makeTeacher(email);
    await page.goto(PORTUGUESE);
    await page.getByRole("link", { name: "Empezar gratis" }).click();
    await page.getByRole("heading", { name: "Mis rutas" }).waitFor();
    await page.goto(`${DEV}/perfil`);
    await page.getByRole("region", { name: "Enseñas" }).waitFor();
  },
  lesson: async (page) => {
    await enrolled(page);
    await page.getByRole("main").getByRole("link", { name: "Seguir", exact: true }).first().click();
    await page.locator(".player .p-content").waitFor();
    // Wide screens show the tutor beside the lesson: its greeting arrives after the lesson does.
    if ((page.viewportSize()?.width ?? 0) >= 1200) {
      await page.locator(".p-tutor-body .t-tutor").waitFor();
    }
  },
  "connect-no-space": async (page) => {
    await signInContext(page.context(), newAddress("sin-espacio"));
    await page.goto(`${DEV}/creador/conecta`);
    await page.getByRole("link", { name: "Quiero enseñar" }).waitFor();
  },
  teach: async (page) => {
    await stubTurnstile(page);
    await page.goto(`${DEV}/ser-creador`);
  },
  admin: async (page) => {
    const operator = newAddress("operador");
    await signInContext(page.context(), operator);
    makeOperator(operator);
    await page.goto(`${DEV}/admin`);
    await page.getByRole("heading", { name: "Quieren enseñar" }).waitFor();
  },
  "create-space": async (page) => {
    const operator = newAddress("operador");
    await signInContext(page.context(), operator);
    makeOperator(operator);
    await page.goto(`${DEV}/admin/crear-espacio`);
    await page.getByRole("heading", { name: "Crear un espacio" }).waitFor();
  },
  "catalog-no-results": (page) => page.goto(`${DEV}/es/rutas?q=zzzzzz`),
  components: (page) => page.goto(`${DEV}/studio/_design`),
  "sign-in": (page) => page.goto(`${DEV}/sign-in`),
  "sign-in-invalid": async (page) => {
    await page.goto(`${DEV}/sign-in`);
    await page.locator('html[data-hydrated="true"]').waitFor({ state: "attached" });
    await page.getByLabel("Tu correo").fill("sin arroba");
    await page.getByRole("button", { name: "Enviar enlace" }).click();
  },
  "sign-in-sent": async (page) => {
    await page.route("**/api/auth/sign-in/magic-link", (route) => route.fulfill({ json: {} }));
    await page.goto(`${DEV}/sign-in`);
    await page.locator('html[data-hydrated="true"]').waitFor({ state: "attached" });
    await page.getByLabel("Tu correo").fill(EMAIL);
    await page.getByRole("button", { name: "Enviar enlace" }).click();
    await page.getByRole("heading", { name: "Revisa tu correo" }).waitFor();
  },
  "sign-in-confirm": async (page) => {
    await page.route("**/api/auth/magic-link/peek", (route) =>
      route.fulfill({ json: { email: MASKED } }),
    );
    await page.goto(`${DEV}/sign-in/confirm#token=fixture`);
    await page.getByRole("heading", { name: `Entrar como ${MASKED}` }).waitFor();
  },
  "sign-in-expired": (page) => page.goto(`${DEV}/sign-in?notice=expired`),
  "sign-in-limited": (page) => page.goto(`${DEV}/sign-in?notice=limited`),
  "sign-in-failed": (page) => page.goto(`${DEV}/sign-in?notice=failed`),
  "sign-in-signed-out": (page) => page.goto(`${DEV}/sign-in?notice=signed-out`),
};

export const WIDTHS = [390, 1440] as const;
export const SCHEMES = ["light", "dark"] as const;
