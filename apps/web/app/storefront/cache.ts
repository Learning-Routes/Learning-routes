// How long the edge may keep a storefront page (Platform STEP 4 §1.4), and the tags
// that purge it. `catalog` is on any page that lists routes it cannot name in advance:
// a newly approved route has no tag on the page it is about to appear in.
// max-age=0: a browser asks again on every visit, so a change shows at once; the edge still
// answers from its own copy. Left unsaid, the zone gave browsers four hours of the old page.

const EDGE_CACHE = "public, max-age=0, s-maxage=300, stale-while-revalidate=60";

export function storefrontHeaders(tags: string[]) {
  return { "Cache-Control": EDGE_CACHE, "Cache-Tag": tags.join(",") };
}
