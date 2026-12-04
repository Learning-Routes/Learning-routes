import type { ServerTiming } from "@learning-routes/core/server-timing";
import { createContext } from "react-router";

/**
 * Set by the Worker for every request: this response's CSP nonce, the host the app
 * lives on, and whether this is a development run. Anything but "development" is
 * treated as production, so a missing setting closes dev-only pages.
 */
export const pageContext = createContext<{
  nonce: string;
  appOrigin: string;
  isDevelopment: boolean;
  /** Where the landing and the catalog live. */
  platformOrigin: string;
  /** The domain creators' hosts sit under, with its port in a local run. */
  creatorDomain: string;
  /** Where creators' creations run (Platform STEP 9 §1); a lesson may frame it. */
  contentOrigin: string;
  /** The country the request comes from, as the network names it (two letters), or null. */
  country: string | null;
  /** Public: Turnstile's widget shows it to everyone. */
  turnstileSiteKey: string;
  /** This request's phases, sent back as Server-Timing (Platform STEP 15). */
  timing: ServerTiming;
  /** For loaders: what the storefront's reads need from this request. */
  runtime: {
    env: Pick<Env, "DB_PUBLIC">;
    ctx: Pick<ExecutionContext, "waitUntil">;
    api: (request: Request) => Promise<Response>;
    /** The MCP Worker, which holds the OAuth provider (Platform STEP 5 §2). */
    mcp: (request: Request) => Promise<Response>;
  };
}>();
