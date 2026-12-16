import type { Products } from "./webhook";

// Polar's API (Platform STEP 26), with fetch: no SDK in the Worker. The sandbox until the owner
// says otherwise; a missing setting never moves real money.

const SERVERS = {
  sandbox: "https://sandbox-api.polar.sh/v1",
  production: "https://api.polar.sh/v1",
} as const;

export interface BillingEnv {
  POLAR_SERVER?: string;
  POLAR_ACCESS_TOKEN?: string;
  POLAR_WEBHOOK_SECRET?: string;
  /** JSON: Polar product id → { spaceId, routeId } it opens for good. */
  POLAR_ROUTE_PRODUCTS?: string;
  /** Polar's product ids for Plus, billed monthly and yearly. */
  POLAR_PLUS_MONTH?: string;
  POLAR_PLUS_YEAR?: string;
}

export function productsOf(env: BillingEnv): Products {
  let routes: Products["routes"] = {};
  try {
    routes = JSON.parse(env.POLAR_ROUTE_PRODUCTS ?? "{}") as Products["routes"];
  } catch {
    routes = {};
  }
  const plus = [env.POLAR_PLUS_MONTH, env.POLAR_PLUS_YEAR].filter(
    (id): id is string => typeof id === "string" && id !== "",
  );
  return { routes, plus };
}

const base = (env: BillingEnv) =>
  env.POLAR_SERVER === "production" ? SERVERS.production : SERVERS.sandbox;

async function post(
  env: BillingEnv,
  path: string,
  body: unknown,
): Promise<Record<string, unknown>> {
  if (!env.POLAR_ACCESS_TOKEN) {
    throw new Error("payments are not switched on");
  }
  const answer = await fetch(`${base(env)}${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.POLAR_ACCESS_TOKEN}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!answer.ok) {
    // The status only: Polar's error may echo what was sent.
    throw new Error(`payments answered ${answer.status} for ${path}`);
  }
  return (await answer.json()) as Record<string, unknown>;
}

export interface Buyer {
  userId: string;
  email: string;
}

/** A checkout for one product, paid as this user, returning to successUrl. */
export async function checkoutUrl(
  env: BillingEnv,
  buyer: Buyer,
  productId: string,
  successUrl: string,
): Promise<string> {
  const checkout = await post(env, "/checkouts/", {
    products: [productId],
    external_customer_id: buyer.userId,
    customer_email: buyer.email,
    success_url: successUrl,
  });
  if (typeof checkout.url !== "string") {
    throw new Error("payments gave no checkout address");
  }
  return checkout.url;
}

/** Where this user manages what they pay for: Polar's customer portal. */
export async function portalUrl(env: BillingEnv, userId: string): Promise<string> {
  const session = await post(env, "/customer-sessions/", { external_customer_id: userId });
  if (typeof session.customer_portal_url !== "string") {
    throw new Error("payments gave no portal address");
  }
  return session.customer_portal_url;
}
