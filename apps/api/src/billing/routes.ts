import { sql } from "drizzle-orm";
import type { Context, Hono } from "hono";
import * as z from "zod";
import { createAuth } from "../auth/auth";
import type { EmailSender } from "../auth/email";
import { withClient, withDb } from "../db/with-db";
import { logEvent } from "../log";
import { checkoutUrl, portalUrl, productsOf } from "./polar";
import { type GrantChange, grantOf, isGenuine } from "./webhook";

// Paying (Platform STEP 26). /api/billing/* acts for the session's user only; /webhooks/polar is
// Polar's, outside /api/* since it carries no Origin, and trusted only once its signature checks.

const Checkout = z.strictObject({
  offer: z.enum(["route", "plus-month", "plus-year"]),
  routeId: z.uuid().optional(),
  /** Where to come back, on this host: a path, never another origin. */
  back: z
    .string()
    .max(300)
    .regex(/^\/(?!\/)[^\s\\]*$/),
});

type Ctx = Context<{ Bindings: Env }>;
type Sender = (env: Env) => EmailSender;

export function billingRoutes(app: Hono<{ Bindings: Env }>, emailSender: Sender) {
  app.post("/api/billing/checkout", (c) => checkout(c, emailSender));
  app.post("/api/billing/portal", (c) => portal(c, emailSender));
  app.post("/webhooks/polar", webhook);
}

const signedIn = (c: Ctx, emailSender: Sender) =>
  withClient(c.env, c.executionCtx, (db) =>
    createAuth(c.env, db, emailSender(c.env)).api.getSession({ headers: c.req.raw.headers }),
  );

/** The product an offer names, or undefined when this app does not sell it. */
function productFor(env: Env, offer: z.infer<typeof Checkout>["offer"], routeId?: string) {
  if (offer === "plus-month") {
    return env.POLAR_PLUS_MONTH;
  }
  if (offer === "plus-year") {
    return env.POLAR_PLUS_YEAR;
  }
  return Object.entries(productsOf(env).routes).find(([, opens]) => opens.routeId === routeId)?.[0];
}

async function checkout(c: Ctx, emailSender: Sender) {
  c.header("Cache-Control", "no-store");
  const session = await signedIn(c, emailSender);
  if (session === null) {
    return c.json({ ok: false, code: "unauthenticated" }, 401);
  }
  const input = Checkout.safeParse(await c.req.json().catch(() => null));
  if (!input.success) {
    return c.json({ ok: false, code: "invalid_input" }, 400);
  }
  const productId = productFor(c.env, input.data.offer, input.data.routeId);
  if (!productId) {
    return c.json({ ok: false, code: "not_found" }, 404);
  }
  const success = new URL(input.data.back, c.env.APP_ORIGIN);
  success.searchParams.set("pagado", "1");
  try {
    const buyer = { userId: session.user.id, email: session.user.email };
    return c.json({ ok: true, url: await checkoutUrl(c.env, buyer, productId, success.href) });
  } catch (error) {
    logEvent({ message: "billing.checkout failed", error: (error as Error).message });
    return c.json({ ok: false, code: "unavailable" }, 503);
  }
}

async function portal(c: Ctx, emailSender: Sender) {
  c.header("Cache-Control", "no-store");
  const session = await signedIn(c, emailSender);
  if (session === null) {
    return c.json({ ok: false, code: "unauthenticated" }, 401);
  }
  try {
    return c.json({ ok: true, url: await portalUrl(c.env, session.user.id) });
  } catch (error) {
    logEvent({ message: "billing.portal failed", error: (error as Error).message });
    return c.json({ ok: false, code: "unavailable" }, 503);
  }
}

async function webhook(c: Ctx) {
  const secret = c.env.POLAR_WEBHOOK_SECRET;
  const body = await c.req.text();
  const delivery = {
    id: c.req.header("webhook-id") ?? "",
    timestamp: c.req.header("webhook-timestamp") ?? "",
    signature: c.req.header("webhook-signature") ?? "",
    body,
  };
  if (!secret || delivery.id === "" || !(await isGenuine(delivery, secret, Date.now()))) {
    return c.body(null, 401);
  }
  const event = JSON.parse(body) as { type?: unknown; data?: Record<string, unknown> };
  const type = typeof event.type === "string" ? event.type : "unknown";
  try {
    const change = grantOf(type, event.data ?? {}, productsOf(c.env));
    await withDb(c.env, c.executionCtx, null, (tx) =>
      tx.execute(recordEvent(delivery.id, type, change)),
    );
  } catch (error) {
    // Polar retries a refused delivery and shows it in its dashboard.
    logEvent({ message: `billing.webhook ${type} refused`, error: (error as Error).message });
    return c.body(null, 422);
  }
  return c.body(null, 202);
}

/** The one write a verified event makes; drizzle binds every value. */
function recordEvent(eventId: string, type: string, change: GrantChange | null) {
  return sql`select app.record_polar_event(${eventId}, ${type}, ${change?.buyer ?? null}::uuid,
    ${change?.kind ?? null}, ${change?.spaceId ?? null}::uuid, ${change?.routeId ?? null}::uuid,
    ${change?.status ?? null}, ${change?.ref ?? null},
    ${change?.endsAt?.toISOString() ?? null}::timestamptz)`;
}
