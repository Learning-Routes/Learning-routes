import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import type { BrowserContext, Page } from "@playwright/test";

// Signing in against the real local API (Platform STEP 4 §7): the dev sender writes each
// link to the API's log, which playwright.config.ts keeps. Only invented addresses.

const API_LOG = ".wrangler/e2e-api.log";
const APP = "http://localhost:4174";
const WAIT_MS = 10_000;
const POLL_MS = 100;
const LOG_LINE = /\{"message":"sign-in link[^\n]*\}/g;
const INVITATION_LINE = /\{"message":"invitation[^\n]*\}/g;

export const newAddress = (who: string) => `${who}-${crypto.randomUUID()}@example.com`;

/** The newest link of this kind the dev sender wrote for this address. */
async function newestLink(lines: RegExp, email: string): Promise<string> {
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    const found = (readFileSync(API_LOG, "utf8").match(lines) ?? [])
      .map((line) => JSON.parse(line) as { email: string; url: string })
      .findLast((entry) => entry.email === email);
    if (found) {
      return found.url;
    }
    await new Promise((done) => setTimeout(done, POLL_MS));
  }
  throw new Error("the dev sender wrote no link for this address");
}

/** The newest sign-in link the dev sender wrote for this address. */
export const linkFor = (email: string) => newestLink(LOG_LINE, email);

/** The newest invitation the dev sender wrote for this address. */
export const invitationFor = (email: string) => newestLink(INVITATION_LINE, email);

/** Signs a browser context in through the API alone, for a screen that needs a session. */
/**
 * The signed-in person's one enrollment, asked of the API: a route's addresses name the route,
 * never the enrollment (Platform STEP 25).
 */
export async function onlyEnrollment(page: Page): Promise<string> {
  const response = await page.request.post(`${APP}/api/a/enrollment.list`, {
    headers: { origin: APP },
    data: {},
  });
  const body = (await response.json()) as {
    output?: { enrollments?: { enrollmentId: string }[] };
  };
  const [first] = body.output?.enrollments ?? [];
  if (!first) {
    throw new Error("no enrollment");
  }
  return first.enrollmentId;
}

export async function signInContext(context: BrowserContext, email: string) {
  clearLimits();
  const { request } = context;
  const headers = { origin: APP };
  await request.post(`${APP}/api/auth/sign-in/magic-link`, { headers, data: { email } });
  const token = new URLSearchParams(new URL(await linkFor(email)).hash.slice(1)).get("token") ?? "";
  // The context's request shares its cookies, so this session is the browser's too.
  const confirmed = await request.post(`${APP}/api/auth/magic-link/confirm`, {
    headers,
    form: { token },
    maxRedirects: 0,
  });
  if (confirmed.status() !== 302) {
    throw new Error(`signing in answered ${confirmed.status()}`);
  }
}

/**
 * wrangler dev gives every request one client address, so the API's per-client limits,
 * which outlive a run, would soon refuse the whole suite. In the local database only.
 */
export function clearLimits() {
  execFileSync(
    "pnpm",
    ["--filter", "@learning-routes/api", "db:seed-storefront", "--clear-limits"],
    {
      stdio: "ignore",
    },
  );
}

/** Makes an address the platform's operator, in the local database only. */
export function makeOperator(email: string) {
  execFileSync(
    "pnpm",
    ["--filter", "@learning-routes/api", "db:seed-storefront", "--operator", email],
    { stdio: "ignore" },
  );
}

const seed = (...args: string[]) =>
  execFileSync("pnpm", ["--filter", "@learning-routes/api", "db:seed-storefront", ...args], {
    stdio: "ignore",
  });

/** Sells a seeded route from its fifth module on, or makes it free again; local database only. */
export const sellRoute = (slug: string, paid: boolean) =>
  seed(paid ? "--sell-route" : "--free-route", slug);

/** Gives an address Plus, as Polar's webhook would; local database only. */
export const grantPlus = (email: string) => seed("--grant-plus", email);

/** Brings an address's answered questions back to now, in the local database only. */
export function makeDueNow(email: string) {
  execFileSync(
    "pnpm",
    ["--filter", "@learning-routes/api", "db:seed-storefront", "--due-now", email],
    { stdio: "ignore" },
  );
}

export const OAUTH_CLIENT_ID = "cliente-de-prueba";
export const OAUTH_REDIRECT = "http://127.0.0.1:43219/callback";

const PKCE_CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";
export const PKCE_VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";

/** Where the seeded client sends its person to connect. */
export const authorizeUrl = (scope = "routes:read routes:write offline_access") =>
  `${APP}/api/auth/oauth2/authorize?${new URLSearchParams({
    response_type: "code",
    client_id: OAUTH_CLIENT_ID,
    redirect_uri: OAUTH_REDIRECT,
    scope,
    state: "estado",
    code_challenge: PKCE_CHALLENGE,
    code_challenge_method: "S256",
    resource: `${APP}/mcp`,
  })}`;

/** A registered client, in the local database only: a metadata document needs the network. */
export function seedOAuthClient() {
  execFileSync(
    "pnpm",
    [
      "--filter",
      "@learning-routes/api",
      "db:seed-storefront",
      "--oauth-client",
      OAUTH_CLIENT_ID,
      "--oauth-redirect",
      OAUTH_REDIRECT,
    ],
    { stdio: "ignore" },
  );
}

/** Makes an address a coeditor of a seeded space, in the local database only. */
export function makeTeacher(email: string) {
  execFileSync(
    "pnpm",
    ["--filter", "@learning-routes/api", "db:seed-storefront", "--teacher", email],
    { stdio: "ignore" },
  );
}

/** Stands in for Turnstile's script, which is Cloudflare's to test: it earns the test token. */
export async function stubTurnstile(page: Page) {
  await page.route("https://challenges.cloudflare.com/turnstile/**", (route) => {
    const onload = new URL(route.request().url()).searchParams.get("onload");
    return route.fulfill({
      contentType: "text/javascript",
      body: `window.turnstile = {
        render(_box, options) { options.callback("XXXX.DUMMY.TOKEN.XXXX"); return "stub"; },
        reset() {},
      };
      window[${JSON.stringify(onload)}]();`,
    });
  });
}
