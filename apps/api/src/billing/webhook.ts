// Polar's webhooks (Platform STEP 26): verified with Web Crypto, then read into the one grant
// they change. Standard Webhooks: v1 is base64 HMAC-SHA256 over "id.timestamp.body". Secrets made
// since 8 September 2026 are keyed by the base64 after "whsec_"; older ones by the whole string's
// UTF-8 bytes. Both are tried, as Polar's own SDKs do.

const TOLERANCE_SECONDS = 5 * 60;
const PREFIX = "whsec_";

export interface Delivery {
  id: string;
  timestamp: string;
  signature: string;
  body: string;
}

function keysOf(secret: string): Uint8Array[] {
  const keys = [new TextEncoder().encode(secret)];
  if (secret.startsWith(PREFIX)) {
    try {
      keys.unshift(Uint8Array.from(atob(secret.slice(PREFIX.length)), (c) => c.charCodeAt(0)));
    } catch {
      // Not base64: only the older key applies.
    }
  }
  return keys;
}

async function sign(key: Uint8Array, content: string): Promise<string> {
  const hmac = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const mac = new Uint8Array(
    await crypto.subtle.sign("HMAC", hmac, new TextEncoder().encode(content)),
  );
  return btoa(String.fromCharCode(...mac));
}

/** Compares in time that does not depend on where two strings first differ. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Whether Polar sent this delivery, within five minutes of now. */
export async function isGenuine(
  delivery: Delivery,
  secret: string,
  nowMs: number,
): Promise<boolean> {
  const sent = Number(delivery.timestamp);
  if (!Number.isInteger(sent) || Math.abs(nowMs / 1000 - sent) > TOLERANCE_SECONDS) {
    return false;
  }
  const given = delivery.signature
    .split(" ")
    .filter((part) => part.startsWith("v1,"))
    .map((part) => part.slice(3));
  const content = `${delivery.id}.${delivery.timestamp}.${delivery.body}`;
  for (const key of keysOf(secret)) {
    const expected = await sign(key, content);
    if (given.some((signature) => same(signature, expected))) {
      return true;
    }
  }
  return false;
}

export interface Products {
  /** Polar's product id → the route it opens, for a one-time purchase. */
  routes: Record<string, { spaceId: string; routeId: string }>;
  /** Polar's product ids for Plus, monthly and yearly. */
  plus: string[];
}

export interface GrantChange {
  buyer: string;
  kind: "route" | "plus";
  spaceId: string | null;
  routeId: string | null;
  status: "active" | "canceled" | "revoked";
  ref: string;
  endsAt: Date | null;
}

interface PolarObject {
  id?: unknown;
  status?: unknown;
  product_id?: unknown;
  subscription_id?: unknown;
  customer?: { external_id?: unknown } | null;
  cancel_at_period_end?: unknown;
  current_period_end?: unknown;
  ends_at?: unknown;
}

const text = (value: unknown) => (typeof value === "string" && value !== "" ? value : null);
const when = (value: unknown) => {
  const date = typeof value === "string" ? new Date(value) : null;
  return date !== null && !Number.isNaN(date.getTime()) ? date : null;
};

function buyerOf(type: string, data: PolarObject): string {
  const id = text(data.customer?.external_id);
  if (id === null) {
    throw new Error(`a ${type} event names no buyer`);
  }
  return id;
}

function routeGrant(
  type: string,
  data: PolarObject,
  ref: string,
  route: { spaceId: string; routeId: string },
): GrantChange | null {
  const status = { "order.paid": "active", "order.refunded": "revoked" }[type] as
    | GrantChange["status"]
    | undefined;
  return status === undefined
    ? null
    : { buyer: buyerOf(type, data), kind: "route", ...route, status, ref, endsAt: null };
}

function plusGrant(type: string, data: PolarObject, ref: string): GrantChange | null {
  const plus = {
    buyer: buyerOf(type, data),
    kind: "plus" as const,
    spaceId: null,
    routeId: null,
    ref,
  };
  if (
    type === "subscription.revoked" ||
    data.status === "unpaid" ||
    data.status === "incomplete_expired"
  ) {
    return { ...plus, status: "revoked", endsAt: null };
  }
  if (type === "subscription.canceled" || data.cancel_at_period_end === true) {
    return {
      ...plus,
      status: "canceled",
      endsAt: when(data.ends_at) ?? when(data.current_period_end),
    };
  }
  return data.status === "active" || data.status === "trialing"
    ? { ...plus, status: "active", endsAt: null }
    : null;
}

/**
 * The grant an event changes, or null when it changes none (a renewal's order, a checkout, an event
 * for a product this app does not sell). Throws when it should change one but names no buyer.
 */
export function grantOf(type: string, data: PolarObject, products: Products): GrantChange | null {
  const ref = text(data.id);
  const productId = text(data.product_id);
  if (ref === null || productId === null) {
    return null;
  }
  const route = products.routes[productId];
  if (route && text(data.subscription_id) === null) {
    return routeGrant(type, data, ref, route);
  }
  return products.plus.includes(productId) && type.startsWith("subscription.")
    ? plusGrant(type, data, ref)
    : null;
}
