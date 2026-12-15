// The storefront's edge cache (Platform STEP 4 §1.4): the Cache API, keyed by the bare
// URL, so no cookie or header can split or poison a page. A route opts in by sending
// s-maxage. Workers Cache, the wrangler setting, is not used: its key leaves out the
// host, creators' hosts share this Worker, and no zone purge reaches it.
//
// The key carries the deployed version too: a page kept before a deploy names the old
// build's CSS and scripts, which the new deploy no longer serves, so each deploy starts
// with an empty cache instead of serving pages whose files are gone for five minutes.

const IS_EDGE_CACHEABLE = /\bs-maxage=/;

interface EdgeCache {
  match(key: Request): Promise<Response | undefined>;
  put(key: Request, response: Response): Promise<void>;
}

function isCacheable(response: Response): boolean {
  return (
    response.status === 200 &&
    IS_EDGE_CACHEABLE.test(response.headers.get("cache-control") ?? "") &&
    !response.headers.has("set-cookie")
  );
}

/** The page's address with the deployed version beside it; the bare address with none. */
function keyOf(url: string, version: string): Request {
  const key = new URL(url);
  if (version !== "") {
    key.searchParams.set("_deploy", version);
  }
  return new Request(key);
}

export async function servedFromEdge(
  request: Request,
  ctx: { waitUntil(promise: Promise<unknown>): void },
  cache: EdgeCache,
  render: (request: Request) => Promise<Response>,
  version = "",
): Promise<Response> {
  if (request.method !== "GET") {
    return render(request);
  }
  const key = keyOf(request.url, version);
  const hit = await cache.match(key).catch(() => undefined);
  if (hit) {
    return hit;
  }
  const response = await render(request);
  if (isCacheable(response)) {
    ctx.waitUntil(cache.put(key, response.clone()).catch(() => undefined));
  }
  return response;
}
