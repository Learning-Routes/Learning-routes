import { createApp } from "../../src/app";
import type { InvitationMessage, MagicLinkMessage } from "../../src/auth/email";
import { TEST_SECRET, URLS } from "../db/connect";

export { TEST_SECRET };

// The API as a browser on the app origin reaches it, against the local database:
// requests go through the Worker's Hono app, with env and ctx as Workers give them.
// Sent sign-in links are kept instead of mailed.

export const APP = "https://app.example.test";
/** Standard Webhooks form: whsec_ and a base64 key. Test-only. */
export const POLAR_TEST_SECRET = `whsec_${btoa("test-only-polar-signing-key-0123456789")}`;

export function harness() {
  const sent: MagicLinkMessage[] = [];
  const invitations: InvitationMessage[] = [];
  const pending: Promise<unknown>[] = [];
  const purges: { tags: string[] }[] = [];
  const app = createApp({
    emailSender: () => ({
      sendMagicLink: async (message) => void sent.push(message),
      sendInvitation: async (message) => void invitations.push(message),
    }),
    // Turnstile's answer, by token.
    siteverifyFetch: async (_url, init) => {
      const token = new URLSearchParams(String(init?.body)).get("response");
      return new Response(
        JSON.stringify({
          success: token === "good-token",
          action: "apply",
          hostname: "app.example.test",
        }),
      );
    },
  });
  const env = {
    DB: { connectionString: URLS.app } as Hyperdrive,
    APP_ORIGIN: APP,
    ENVIRONMENT: "test",
    BETTER_AUTH_SECRET: TEST_SECRET,
    TURNSTILE_SECRET: "test-turnstile-secret",
    TURNSTILE_HOSTNAMES: "app.example.test",
    // Payments (Platform STEP 26): a test-only signing secret and product ids; no token, so no
    // test ever reaches Polar.
    POLAR_WEBHOOK_SECRET: POLAR_TEST_SECRET,
    POLAR_PLUS_MONTH: "prod-plus-month",
    POLAR_PLUS_YEAR: "prod-plus-year",
    POLAR_ROUTE_PRODUCTS: "{}",
    PURGE_QUEUE: { send: async (message: { tags: string[] }) => void purges.push(message) },
  } as unknown as Env;
  const ctx = {
    waitUntil: (promise: Promise<unknown>) => void pending.push(promise),
    passThroughOnException: () => undefined,
    props: {},
  } as unknown as ExecutionContext;
  /** One request, from a browser on the app origin unless headers say otherwise. */
  /** origin: null sends none; by default a non-GET carries the app's. */
  const call = async (
    path: string,
    init: RequestInit & { ip?: string; origin?: string | null } = {},
  ) => {
    const headers = new Headers(init.headers);
    const origin =
      init.origin === undefined && init.method && init.method !== "GET" ? APP : init.origin;
    if (origin) {
      headers.set("origin", origin);
    }
    headers.set("cf-connecting-ip", init.ip ?? randomIp());
    const url = path.startsWith("http") ? path : `${APP}${path}`;
    return app.request(url, { ...init, headers }, env, ctx);
  };
  const settle = () => Promise.allSettled(pending.splice(0));
  return { invitations, sent, purges, call, settle };
}

export const json = (body: unknown, extra: Record<string, string> = {}) => ({
  method: "POST",
  headers: { "content-type": "application/json", ...extra },
  body: JSON.stringify(body),
});

export const randomEmail = () => `learner-${crypto.randomUUID()}@example.com`;

/**
 * A documentation-range IPv6 address no earlier test run used: rate-limit rows
 * outlive a run, and Better Auth counts an IPv6 client by its /64, so the random
 * part goes in the prefix.
 */
export const randomIp = () => {
  const [a, b] = crypto.randomUUID().split("-");
  return `2001:db8:${a?.slice(0, 4)}:${b}::1`;
};
