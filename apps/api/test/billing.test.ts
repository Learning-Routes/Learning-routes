import { afterEach, describe, expect, it } from "vitest";
import { grantOf, isGenuine } from "../src/billing/webhook";
import { harness, json, POLAR_TEST_SECRET, randomEmail } from "./auth/harness";
import { query, URLS } from "./db/connect";

// Payments with Polar (Platform STEP 26): a webhook counts only once its signature checks, and
// changes only the grant it names.

const api = harness();
afterEach(() => api.settle());

async function signed(secretKey: Uint8Array, id: string, timestamp: number, body: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    secretKey,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${id}.${timestamp}.${body}`),
  );
  return `v1,${btoa(String.fromCharCode(...new Uint8Array(mac)))}`;
}
const standardKey = () =>
  Uint8Array.from(atob(POLAR_TEST_SECRET.slice("whsec_".length)), (c) => c.charCodeAt(0));

async function deliver(
  body: unknown,
  { id = crypto.randomUUID(), signature }: { id?: string; signature?: string } = {},
) {
  const text = JSON.stringify(body);
  const timestamp = Math.floor(Date.now() / 1000);
  return api.call("/webhooks/polar", {
    method: "POST",
    origin: null,
    headers: {
      "content-type": "application/json",
      "webhook-id": id,
      "webhook-timestamp": String(timestamp),
      "webhook-signature": signature ?? (await signed(standardKey(), id, timestamp, text)),
    },
    body: text,
  });
}

async function newBuyer() {
  const [row] = await query(
    URLS.migrator,
    `insert into "user" (id, name, email, email_verified, created_at, updated_at)
     values (uuidv7(), 'Learner', $1, true, now(), now()) returning id`,
    [randomEmail()],
  );
  return row.id as string;
}

const subscription = (buyer: string, ref: string, extra: Record<string, unknown> = {}) => ({
  id: ref,
  status: "active",
  product_id: "prod-plus-month",
  customer: { external_id: buyer },
  cancel_at_period_end: false,
  current_period_end: "2027-01-16T00:00:00Z",
  ...extra,
});

const grantsOf = (buyer: string) =>
  query(URLS.migrator, "select kind, status, ends_at from access_grants where user_id = $1", [
    buyer,
  ]);

describe("the Polar webhook", () => {
  it("opens Plus on a signed subscription event, once, and keeps it until the period ends after a cancel", async () => {
    const buyer = await newBuyer();
    const ref = `sub_${crypto.randomUUID()}`;
    const id = crypto.randomUUID();
    const active = { type: "subscription.active", data: subscription(buyer, ref) };
    expect((await deliver(active, { id })).status).toBe(202);
    expect((await deliver(active, { id })).status).toBe(202);
    expect(await grantsOf(buyer)).toEqual([{ kind: "plus", status: "active", ends_at: null }]);
    const canceled = {
      type: "subscription.canceled",
      data: subscription(buyer, ref, { status: "active", cancel_at_period_end: true }),
    };
    expect((await deliver(canceled)).status).toBe(202);
    expect(await grantsOf(buyer)).toEqual([
      { kind: "plus", status: "canceled", ends_at: new Date("2027-01-16T00:00:00Z") },
    ]);
    expect(
      (
        await deliver({
          type: "subscription.revoked",
          data: subscription(buyer, ref, { status: "canceled" }),
        })
      ).status,
    ).toBe(202);
    expect(await grantsOf(buyer)).toMatchObject([{ status: "revoked" }]);
  });

  it("refuses a delivery whose signature does not check, and changes nothing", async () => {
    const buyer = await newBuyer();
    const body = {
      type: "subscription.active",
      data: subscription(buyer, `sub_${crypto.randomUUID()}`),
    };
    const forged = await signed(
      new TextEncoder().encode("someone-else"),
      "x",
      Math.floor(Date.now() / 1000),
      "{}",
    );
    expect((await deliver(body, { signature: forged })).status).toBe(401);
    expect((await deliver(body, { signature: "" })).status).toBe(401);
    expect(await grantsOf(buyer)).toEqual([]);
  });

  it("answers 422 for an event that should open something but names no buyer", async () => {
    const body = {
      type: "subscription.active",
      data: { ...subscription("", "sub_x"), customer: {} },
    };
    expect((await deliver(body)).status).toBe(422);
  });
});

describe("a checkout", () => {
  it("needs a session", async () => {
    expect(
      (await api.call("/api/billing/checkout", json({ offer: "plus-month", back: "/es" }))).status,
    ).toBe(401);
  });
});

describe("the profile's plan", () => {
  it("needs a session, and is never kept", async () => {
    const answer = await api.call("/api/billing/plan");
    expect(answer.status).toBe(401);
    expect(answer.headers.get("cache-control")).toBe("no-store");
  });
});

describe("a signature", () => {
  it("checks with a secret made before September 2026 too, keyed by the whole string", async () => {
    const old = "whsec_old-style-secret";
    const now = Date.now();
    const timestamp = Math.floor(now / 1000);
    const signature = await signed(new TextEncoder().encode(old), "e1", timestamp, "{}");
    const delivery = { id: "e1", timestamp: String(timestamp), signature, body: "{}" };
    expect(await isGenuine(delivery, old, now)).toBe(true);
    expect(await isGenuine(delivery, old, now + 6 * 60 * 1000)).toBe(false);
  });
});

describe("what an event opens", () => {
  const products = {
    routes: { "prod-route": { spaceId: "s1", routeId: "r1" } },
    plus: ["prod-plus-month"],
  };
  it("is the route for a paid one-time order, and closes it on a refund", () => {
    const order = {
      id: "ord_1",
      product_id: "prod-route",
      subscription_id: null,
      customer: { external_id: "u1" },
    };
    expect(grantOf("order.paid", order, products)).toMatchObject({
      kind: "route",
      routeId: "r1",
      status: "active",
      ref: "ord_1",
    });
    expect(grantOf("order.refunded", order, products)).toMatchObject({ status: "revoked" });
    expect(grantOf("order.created", order, products)).toBeNull();
  });
  it("is nothing for a renewal's order or a product this app does not sell", () => {
    const renewal = {
      id: "ord_2",
      product_id: "prod-plus-month",
      subscription_id: "sub_1",
      customer: { external_id: "u1" },
    };
    expect(grantOf("order.paid", renewal, products)).toBeNull();
    expect(
      grantOf("subscription.active", { ...renewal, product_id: "prod-other" }, products),
    ).toBeNull();
  });
});
