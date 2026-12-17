import { ServerTiming } from "@learning-routes/core/server-timing";
import { IMAGES_PATH, TUTOR_PATH } from "@learning-routes/core/studio/entries";
import { STUDIO_PATH } from "@learning-routes/core/studio/session";
import { createRequestHandler, RouterContextProvider } from "react-router";
import { pageContext } from "../app/context";
import { withAccount } from "./account";
import { withoutPlatformSpace } from "./addresses";
import { agentClient, apiClient, mcpClient } from "./api-client";
import { servedFromEdge } from "./edge-cache";
import {
  apexOf,
  creatorSlugOf,
  internalRequest,
  isApiPath,
  isAppPathElsewhere,
  isMcpPath,
  movedFromCreatorHost,
} from "./hosts";
import { fromOldHost } from "./old-host";
import { withSecurityHeaders } from "./security-headers";
import { themePost, withTheme } from "./theme";
import { voiceFile } from "./voice";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

/** Only the app's host reads cookies: anywhere else the page is the same for everyone. */
function withoutForeignCookies(request: Request, appOrigin: string): Request {
  if (new URL(request.url).host === new URL(appOrigin).host || !request.headers.has("cookie")) {
    return request;
  }
  const stripped = new Request(request);
  stripped.headers.delete("cookie");
  return stripped;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // The assistant's WebSocket: passed on as it is, since a 101 answer cannot be rebuilt with headers.
    // The tutor and route images too (Platform STEP 20): the agent Worker answers them, streaming.
    const toAgent = [STUDIO_PATH, TUTOR_PATH, IMAGES_PATH].includes(url.pathname);
    if (url.origin === env.APP_ORIGIN && toAgent) {
      return agentClient(env)(request);
    }
    const voice = await voiceFile(request, env.VOICE);
    if (voice) {
      return withSecurityHeaders(voice);
    }
    const moved = await fromOldHost(
      request,
      { appOrigin: env.APP_ORIGIN, oldAppOrigin: env.OLD_APP_ORIGIN },
      apiClient(env),
    );
    if (moved) {
      return withSecurityHeaders(moved);
    }
    const hosts = { appOrigin: env.APP_ORIGIN, creatorDomain: env.CREATOR_DOMAIN };
    const page = (await themePost(request, hosts)) ?? (await answer(request, env, ctx));
    // After the edge cache: the cached page stays the same for everyone (Platform STEPs 16, 19).
    const cookie = request.headers.get("cookie");
    return withSecurityHeaders(withAccount(withTheme(page, cookie), cookie));
  },
} satisfies ExportedHandler<Env>;

function answer(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> | Response {
  const url = new URL(request.url);
  const hosts = {
    appOrigin: env.APP_ORIGIN,
    creatorDomain: env.CREATOR_DOMAIN,
  };
  const apex = apexOf(url, hosts);
  if (apex) {
    return Response.redirect(apex, 301);
  }
  const moved = movedFromCreatorHost(request, hosts);
  if (moved) {
    return Response.redirect(moved, 301);
  }
  const unspaced = withoutPlatformSpace(url.pathname);
  if (unspaced) {
    return Response.redirect(new URL(`${unspaced}${url.search}`, url).href, 301);
  }
  if (isAppPathElsewhere(url, hosts) && creatorSlugOf(url.host, hosts) === null) {
    return new Response(null, { status: 404 });
  }
  if (isMcpPath(url, hosts)) {
    return mcpClient(env)(request);
  }
  if (isApiPath(url)) {
    return apiClient(env)(request);
  }
  return servedFromEdge(
    withoutForeignCookies(request, env.APP_ORIGIN),
    ctx,
    // The zone's cache; the DOM's CacheStorage type does not know of it.
    (caches as CacheStorage & { default: Cache }).default,
    (publicRequest) => {
      const rendered = internalRequest(publicRequest, hosts);
      if (rendered === null) {
        return Promise.resolve(new Response(null, { status: 404 }));
      }
      const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
      const timing = new ServerTiming(() => performance.now());
      const context = new RouterContextProvider();
      context.set(pageContext, {
        nonce,
        appOrigin: env.APP_ORIGIN,
        isDevelopment: String(env.ENVIRONMENT) === "development",
        platformOrigin: env.PLATFORM_ORIGIN,
        creatorDomain: env.CREATOR_DOMAIN,
        contentOrigin: env.CONTENT_ORIGIN,
        country: typeof request.cf?.country === "string" ? request.cf.country : null,
        turnstileSiteKey: env.TURNSTILE_SITE_KEY,
        timing,
        runtime: { env, ctx, api: apiClient(env), mcp: mcpClient(env) },
      });
      return timed(timing, () => requestHandler(rendered, context));
    },
    env.CF_VERSION_METADATA.id,
  );
}

/**
 * The page's phases (Platform STEP 15): each API call, then "page", the loaders and the render
 * until the response starts. Never on a page the edge keeps, whose timings would be stale.
 */
async function timed(timing: ServerTiming, render: () => Promise<Response>): Promise<Response> {
  const response = await timing.measure("page", render);
  if (response.headers.get("cache-control")?.includes("s-maxage")) {
    return response;
  }
  const headers = new Headers(response.headers);
  headers.set("Server-Timing", timing.header);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
